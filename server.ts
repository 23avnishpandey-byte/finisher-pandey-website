import dotenv from 'dotenv';
dotenv.config();
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import {
  DEFAULT_SITE_CONTENT,
  type AcademyProgram,
  type BatchSlotRecord,
  type CredentialCardItem,
  type FaqItem,
  type FightingStyleItem,
  type KpiStatItem,
  type MemberStory,
  type SiteContentConfig,
} from './src/data/cmsTypes.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const configuredSessionSecret = process.env.ADMIN_SESSION_SECRET?.trim() || '';
if (IS_PROD && configuredSessionSecret.length < 32) {
  throw new Error('ADMIN_SESSION_SECRET must be set to at least 32 characters in production.');
}
const SESSION_SECRET = configuredSessionSecret || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const CMS_FILE = path.resolve(DATA_DIR, 'site-cms.json');
const LEADS_FILE = path.resolve(DATA_DIR, 'leads.json');
const REVIEWS_FILE = path.resolve(DATA_DIR, 'reviews.json');
const VISITS_FILE = path.resolve(DATA_DIR, 'visits.json');

type AdminRoleSession = {
  sub: string;
  iat: number;
  exp: number;
  authMethod?: 'google' | 'password' | 'passkey';
};

type StoredPasskey = {
  id: string;
  publicKeyB64: string;
  counter: number;
  transports?: AuthenticatorTransport[];
  label: string;
  createdAtMs: number;
};

type StoredAdminAuth = {
  username: string;
  salt: string;
  passwordHash: string;
  passkeys: StoredPasskey[];
  updatedAtMs: number;
};

export type ServerLeadRecord = {
  id: string;
  name: string;
  phone: string;
  source: 'entry_gate' | 'ai_coach' | 'contact_form' | 'timetable_slot' | 'program_card';
  goal?: string;
  programInterest?: string;
  experienceLevel?: string;
  preferredBatch?: string;
  message?: string;
  aiSummary?: string;
  status: 'new' | 'contacted' | 'enrolled' | 'archived';
  coachNotes?: string;
  createdAtMs: number;
};

export type ServerReviewRecord = {
  id: string;
  name: string;
  role: string;
  category: 'Fat Loss' | 'MMA & BJJ' | 'Self-Defense' | 'Kids Batch' | 'Strength & Conditioning';
  duration: string;
  beforeStat: string;
  outcomeStat: string;
  quote: string;
  rating: number;
  status: 'pending' | 'published' | 'rejected';
  createdAtMs: number;
};

// ============================================================================
// SAFE FILE STORAGE HELPERS (STRICT CONFINEMENT WITHIN .data/)
// ============================================================================

function assertInsideDataDir(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path boundary.');
  }
  return resolved;
}

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const safePath = assertInsideDataDir(filePath);
    const raw = await fs.readFile(safePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(filePath: string, data: unknown): Promise<void> {
  await ensureDataDir();
  const safePath = assertInsideDataDir(filePath);
  const tmpPath = assertInsideDataDir(`${safePath}.${crypto.randomUUID()}.tmp`);
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, safePath);
}

// ============================================================================
// INPUT SANITIZATION & CMS VALIDATION
// ============================================================================

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanPhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, 20);
  return /^[0-9+\-\s()]{7,20}$/.test(cleaned) ? cleaned : '';
}

function cleanHttpUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 300);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return fallback;
}

function cleanImageSrc(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 260);
  if (trimmed.startsWith('/assets/')) return trimmed;
  return fallback;
}

function normalizeWhatsappDigits(rawWhatsapp: unknown, rawDisplay: unknown, fallback: string): string {
  const fromWa = typeof rawWhatsapp === 'string' ? rawWhatsapp.replace(/\D/g, '') : '';
  const fromDisplay = typeof rawDisplay === 'string' ? rawDisplay.replace(/\D/g, '') : '';
  let digits = fromWa.length >= 8 ? fromWa : fromDisplay;
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }
  if (/^[0-9]{8,15}$/.test(digits)) {
    return digits.slice(0, 15);
  }
  return fallback;
}

function normalizeSiteContent(input: unknown): SiteContentConfig {
  const base = structuredClone(DEFAULT_SITE_CONTENT);
  if (!input || typeof input !== 'object') return base;
  const raw = input as Partial<SiteContentConfig>;

  if (raw.profile && typeof raw.profile === 'object') {
    const p = raw.profile;
    const normalizedWhatsapp = normalizeWhatsappDigits(
      p.whatsappRaw,
      p.phoneDisplay,
      base.profile.whatsappRaw
    );
    const normalizedPhoneDisplay =
      cleanPhone(p.phoneDisplay) ||
      (normalizedWhatsapp.startsWith('91') && normalizedWhatsapp.length === 12
        ? `+91 ${normalizedWhatsapp.slice(2)}`
        : `+${normalizedWhatsapp}`);

    base.profile = {
      brandName: cleanText(p.brandName, 50) || base.profile.brandName,
      fullName: cleanText(p.fullName, 60) || base.profile.fullName,
      nickname: cleanText(p.nickname, 50) || base.profile.nickname,
      academy: cleanText(p.academy, 70) || base.profile.academy,
      city: cleanText(p.city, 70) || base.profile.city,
      address: cleanText(p.address, 160) || base.profile.address,
      whatsappRaw: normalizedWhatsapp,
      phoneDisplay: normalizedPhoneDisplay,
      instagramHandle: cleanText(p.instagramHandle, 50) || base.profile.instagramHandle,
      instagramUrl: cleanHttpUrl(p.instagramUrl, base.profile.instagramUrl),
      email: cleanText(p.email, 100) || base.profile.email,
      mmaRecord: cleanText(p.mmaRecord, 20) || base.profile.mmaRecord,
      experience: cleanText(p.experience, 30) || base.profile.experience,
      studentsTrained: cleanText(p.studentsTrained, 30) || base.profile.studentsTrained,
      bjjRank: cleanText(p.bjjRank, 60) || base.profile.bjjRank,
      nutritionCert: cleanText(p.nutritionCert, 70) || base.profile.nutritionCert,
      gymCert: cleanText(p.gymCert, 70) || base.profile.gymCert,
      titles: cleanText(p.titles, 100) || base.profile.titles,
    };
  }

  if (raw.hero && typeof raw.hero === 'object') {
    const h = raw.hero;
    base.hero = {
      kickerBrand: cleanText(h.kickerBrand, 50) || base.hero.kickerBrand,
      kickerAcademy: cleanText(h.kickerAcademy, 70) || base.hero.kickerAcademy,
      kickerMeta: cleanText(h.kickerMeta, 70) || base.hero.kickerMeta,
      headlineName: cleanText(h.headlineName, 60) || base.hero.headlineName,
      headlineAccent: cleanText(h.headlineAccent, 60) || base.hero.headlineAccent,
      subheadline: cleanText(h.subheadline, 360) || base.hero.subheadline,
      primaryCtaLabel: cleanText(h.primaryCtaLabel, 36) || base.hero.primaryCtaLabel,
      secondaryCtaLabel: cleanText(h.secondaryCtaLabel, 36) || base.hero.secondaryCtaLabel,
      photoOverlayTag: cleanText(h.photoOverlayTag, 70) || base.hero.photoOverlayTag,
      photoOverlaySubtitle:
        cleanText(h.photoOverlaySubtitle, 90) || base.hero.photoOverlaySubtitle,
    };
  }

  if (Array.isArray(raw.kpis) && raw.kpis.length > 0) {
    base.kpis = raw.kpis.slice(0, 4).map((item, idx): KpiStatItem => {
      const def = base.kpis[idx] ?? { id: `kpi-${idx + 1}`, value: '—', label: 'Metric' };
      const parsedNum =
        typeof item?.numericEnd === 'number' && Number.isFinite(item.numericEnd)
          ? Math.max(0, Math.min(99999, Math.round(item.numericEnd)))
          : undefined;
      return {
        id: cleanText(item?.id, 40) || def.id,
        value: cleanText(item?.value, 32) || def.value,
        numericEnd: parsedNum,
        suffix: item?.suffix ? cleanText(item.suffix, 16) : undefined,
        label: cleanText(item?.label, 60) || def.label,
      };
    });
  }

  if (raw.about && typeof raw.about === 'object') {
    const a = raw.about;
    const creds: CredentialCardItem[] =
      Array.isArray(a.credentials) && a.credentials.length > 0
        ? a.credentials.slice(0, 6).map((c, idx) => ({
            id: cleanText(c?.id, 40) || `cred-${idx + 1}`,
            label: cleanText(c?.label, 50) || 'Credential',
            value: cleanText(c?.value, 90) || 'Certified Coach',
          }))
        : base.about.credentials;
    base.about = {
      sectionLabel: cleanText(a.sectionLabel, 70) || base.about.sectionLabel,
      heading: cleanText(a.heading, 100) || base.about.heading,
      quote: cleanText(a.quote, 220) || base.about.quote,
      bio: cleanText(a.bio, 500) || base.about.bio,
      photoTag: cleanText(a.photoTag, 80) || base.about.photoTag,
      credentials: creds,
    };
  }

  if (raw.sections && typeof raw.sections === 'object') {
    base.sections = {
      showSchedule: Boolean(raw.sections.showSchedule),
      showHighlights:
        raw.sections.showHighlights === undefined ? true : Boolean(raw.sections.showHighlights),
      showNutritionTools:
        raw.sections.showNutritionTools === undefined
          ? true
          : Boolean(raw.sections.showNutritionTools),
      showGallery: raw.sections.showGallery === undefined ? true : Boolean(raw.sections.showGallery),
      showStories: raw.sections.showStories === undefined ? true : Boolean(raw.sections.showStories),
    };
  }

  if (Array.isArray(raw.fightingStyles) && raw.fightingStyles.length > 0) {
    base.fightingStyles = raw.fightingStyles.slice(0, 16).map((st, idx): FightingStyleItem => ({
      id: cleanText(st?.id, 40) || `style-${idx + 1}`,
      num: cleanText(st?.num, 6) || String(idx + 1).padStart(2, '0'),
      name: cleanText(st?.name, 60) || `Style ${idx + 1}`,
      focus: cleanText(st?.focus, 90) || 'Combat Discipline',
      overview: cleanText(st?.overview, 360) || '',
      keySkills: Array.isArray(st?.keySkills)
        ? st.keySkills
            .map((k) => cleanText(k, 80))
            .filter(Boolean)
            .slice(0, 6)
        : [],
    }));
  }

  if (Array.isArray(raw.programs) && raw.programs.length > 0) {
    const validGroups = new Set(['Personal & Diet', 'MMA & Grappling', 'Self-Defense & Kids']);
    base.programs = raw.programs.slice(0, 12).map((pr, idx): AcademyProgram => {
      const def = base.programs[idx] ?? base.programs[0];
      return {
        id: cleanText(pr?.id, 40) || `prog-${idx + 1}`,
        index: cleanText(pr?.index, 6) || String(idx + 1).padStart(2, '0'),
        filterGroup: validGroups.has(String(pr?.filterGroup))
          ? (pr.filterGroup as AcademyProgram['filterGroup'])
          : 'MMA & Grappling',
        title: cleanText(pr?.title, 70) || 'Training Program',
        subtitle: cleanText(pr?.subtitle, 90) || 'Paradise Fight Club Nashik',
        feeLabel: cleanText(pr?.feeLabel, 40) || 'Message for Pricing',
        image: cleanImageSrc(pr?.image, def.image || '/assets/optimized/hero-elite-gym.webp'),
        imageAlt: cleanText(pr?.imageAlt, 140) || cleanText(pr?.title, 70) || def.imageAlt,
        imageZoom: Boolean(pr?.imageZoom),
        imageObjectPos:
          typeof pr?.imageObjectPos === 'string' && /^object-[\w[\]_%-]+$/.test(pr.imageObjectPos)
            ? pr.imageObjectPos
            : def.imageObjectPos || 'object-center',
        description: cleanText(pr?.description, 360) || '',
        highlights: Array.isArray(pr?.highlights)
          ? pr.highlights
              .map((h) => cleanText(h, 110))
              .filter(Boolean)
              .slice(0, 6)
          : [],
      };
    });
  }

  if (Array.isArray(raw.faqs)) {
    base.faqs = raw.faqs
      .slice(0, 16)
      .map((f, idx): FaqItem => ({
        id: cleanText(f?.id, 40) || `faq-${idx + 1}`,
        q: cleanText(f?.q, 160),
        a: cleanText(f?.a, 500),
      }))
      .filter((f) => f.q.length >= 3 && f.a.length >= 3);
  }

  if (Array.isArray(raw.stories)) {
    const validCats = new Set(['Fat Loss & Nutrition', 'MMA & BJJ', '1-on-1 & Kids']);
    base.stories = raw.stories
      .slice(0, 20)
      .map((s, idx): MemberStory => ({
        id: cleanText(s?.id, 40) || `story-${idx + 1}`,
        name: cleanText(s?.name, 60) || 'Academy Member',
        role: cleanText(s?.role, 80) || 'Nashik',
        category: validCats.has(String(s?.category))
          ? (s.category as MemberStory['category'])
          : 'MMA & BJJ',
        program: cleanText(s?.program, 70) || 'Group MMA & BJJ Classes',
        duration: cleanText(s?.duration, 40) || '12 Weeks',
        rating: Math.max(1, Math.min(5, Math.round(Number(s?.rating) || 5))),
        beforeState: cleanText(s?.beforeState, 100) || 'Joined Paradise Fight Club',
        outcome: cleanText(s?.outcome, 120) || 'Consistent progress',
        quote: cleanText(s?.quote, 380) || '',
        statusTag: cleanText(s?.statusTag, 50) || 'Verified Member Story',
      }))
      .filter((s) => s.name && s.quote);
  }

  if (Array.isArray(raw.batches)) {
    const validDays = new Set(['Mon–Sat', 'Mon/Wed/Fri', 'Tue/Thu/Sat', 'Weekend']);
    const validAvail = new Set(['Open', 'Limited Spots', 'Waitlist']);
    base.batches = raw.batches.slice(0, 20).map((b, idx): BatchSlotRecord => ({
      id: cleanText(b?.id, 40) || `batch-${idx + 1}`,
      dayGroup: validDays.has(String(b?.dayGroup))
        ? (b.dayGroup as BatchSlotRecord['dayGroup'])
        : 'Mon–Sat',
      timeSlot: cleanText(b?.timeSlot, 40) || '6:30 PM – 8:00 PM',
      title: cleanText(b?.title, 80) || 'Training Batch',
      styleTag: cleanText(b?.styleTag, 40) || 'MMA & BJJ',
      level: cleanText(b?.level, 50) || 'All Levels',
      availability: validAvail.has(String(b?.availability))
        ? (b.availability as BatchSlotRecord['availability'])
        : 'Open',
      coachNote: cleanText(b?.coachNote, 140),
      sortOrder: idx + 1,
      isActive: b?.isActive === undefined ? true : Boolean(b.isActive),
    }));
  }

  base.updatedAtMs = Date.now();
  return base;
}

// ============================================================================
// AUTHENTICATION, SCRYPT HASHING, BEARER TOKENS & RATE LIMITING
// ============================================================================

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function timingSafeCompareHex(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const aDigest = crypto.createHash('sha256').update(a).digest();
  const bDigest = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
}

function signSessionToken(
  username: string,
  authMethod: AdminRoleSession['authMethod'] = 'password'
): { token: string; expiresAtMs: number } {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + 12 * 60 * 60; // 12h session
  const payload: AdminRoleSession = {
    sub: username,
    iat: nowSec,
    exp: expSec,
    authMethod,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  return {
    token: `${payloadB64}.${sig}`,
    expiresAtMs: expSec * 1000,
  };
}

function verifySessionToken(token: string): AdminRoleSession | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AdminRoleSession;
    if (!parsed.sub || typeof parsed.exp !== 'number') return null;
    if (Math.floor(Date.now() / 1000) >= parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getEnvAdminCredentials(): { username: string; passcode: string } | null {
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();
  if (!passcode) return null;
  const username = (process.env.ADMIN_USERNAME || 'finisherpandey').trim();
  return { username, passcode };
}

async function getStoredAdminAuth(): Promise<StoredAdminAuth | null> {
  const auth = await readJsonFile<StoredAdminAuth | null>(AUTH_FILE, null);
  if (!auth || !auth.username || !auth.passwordHash || !auth.salt) return null;
  return {
    ...auth,
    passkeys: Array.isArray(auth.passkeys) ? auth.passkeys : [],
  };
}

// Short-lived per-IP login rate limit
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  rec.count += 1;
  return rec.count <= 15;
}

const requestRateLimits = new Map<string, { count: number; resetAt: number }>();
function allowRateLimitedRequest(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (requestRateLimits.size > 5000) {
    for (const [storedKey, stored] of requestRateLimits.entries()) {
      if (now > stored.resetAt) requestRateLimits.delete(storedKey);
    }
  }
  const rec = requestRateLimits.get(key);
  if (!rec || now > rec.resetAt) {
    requestRateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  rec.count += 1;
  return rec.count <= max;
}

// Single-use short-lived WebAuthn challenge map
const webauthnChallenges = new Map<
  string,
  { challenge: string; type: 'reg' | 'auth'; rpID: string; expiresAt: number }
>();

function pruneChallenges(): void {
  const now = Date.now();
  for (const [k, v] of webauthnChallenges.entries()) {
    if (now > v.expiresAt) webauthnChallenges.delete(k);
  }
}

function resolveRpAndOrigins(req: Request): {
  rpID: string;
  expectedOrigins: string[];
  expectedTopOrigins: string[];
} {
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || 'localhost:3000')
    .split(',')[0]
    .trim();
  const hostname = forwardedHost.split(':')[0] || 'localhost';
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  const reqOrigin = req.get('origin');
  const computedOrigin = `${proto}://${forwardedHost}`;

  const origins = new Set<string>([computedOrigin]);
  if (reqOrigin && (reqOrigin === computedOrigin || reqOrigin.endsWith('.run.app'))) {
    origins.add(reqOrigin);
  }
  if (process.env.APP_URL) {
    try {
      origins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }

  const topOrigins = new Set<string>([...origins, 'https://aistudio.google.com']);
  return {
    rpID: hostname,
    expectedOrigins: Array.from(origins),
    expectedTopOrigins: Array.from(topOrigins),
  };
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication is required.' });
    return;
  }

  const session = verifySessionToken(authHeader.slice(7).trim());
  if (!session) {
    res.status(401).json({ error: 'Administrator session is invalid or expired.' });
    return;
  }
  if (IS_PROD && session.authMethod !== 'google') {
    res.status(401).json({ error: 'Sign in with Avinash Pandey’s verified Google account to use the admin panel.' });
    return;
  }

  (req as Request & { adminUser?: string }).adminUser = session.sub;
  next();
}

// ============================================================================
// DYNAMIC AI COACH PROMPT FROM LIVE CMS CONFIG
// ============================================================================

function buildCoachSystemInstruction(cms: SiteContentConfig): string {
  const stylesList = cms.fightingStyles.map((s) => s.name).join(', ');
  const programsList = cms.programs
    .map((p, idx) => `  ${idx + 1}. ${p.title} (${p.subtitle})`)
    .join('\n');

  const scheduleBlock = cms.sections.showSchedule
    ? `- Typical Weekly Batches (Confirm exact slots with ${cms.profile.fullName}):\n` +
      cms.batches
        .filter((b) => b.isActive)
        .map((b) => `  - ${b.title} (${b.dayGroup}, ${b.timeSlot})`)
        .join('\n')
    : `- Batch Timings: Personal & group batch timings are shared privately upon inquiry—ask them whether they prefer morning or evening sessions so ${cms.profile.fullName} can suggest the closest slot.`;

  return `You are the official AI Coaching & Qualification Assistant for **${cms.profile.brandName} (${cms.profile.fullName})** at **${cms.profile.academy}, ${cms.profile.city}**.

Verified facts you must strictly follow:
- Coach Name: ${cms.profile.fullName} (Fight Nickname: "${cms.profile.nickname}" / ${cms.profile.brandName})
- Academy: ${cms.profile.academy}, ${cms.profile.address}
- Contact: WhatsApp & Phone: ${cms.profile.phoneDisplay} | Email: ${cms.profile.email} | Instagram: ${cms.profile.instagramHandle}
- Verified Credentials: Pro MMA Record ${cms.profile.mmaRecord}, ${cms.profile.experience} Experience, ${cms.profile.studentsTrained} Students Trained, ${cms.profile.bjjRank}, ${cms.profile.nutritionCert}, ${cms.profile.gymCert}, ${cms.profile.titles}.
- Fighting Styles Taught (${cms.fightingStyles.length}): ${stylesList}.
${scheduleBlock}
- Training Programs (${cms.programs.length}):
${programsList}
- Motto / Philosophy: "${cms.about.quote}"

Strict Rules:
1. For any fee, pricing, or exact seat confirmation question, ALWAYS state **"Message for Pricing"** and guide them to send their qualification summary to ${cms.profile.fullName} on WhatsApp (${cms.profile.phoneDisplay}). Never invent prices or discounts.
2. NEVER mention or promise "free trials" or "book a trial"—use direct Contact / WhatsApp inquiry.
3. NEVER invent opponents, bout dates, or specific win details beyond the verified record.
4. Auto-Qualification Mission:
   - Help the visitor clearly, then naturally gather up to 3 details over the chat: (a) primary goal, (b) current fitness/combat experience, and (c) preferred morning/evening timing.
   - Ask at most ONE concise qualifying question per reply so the conversation feels effortless on mobile.
   - Whenever any goal or training interest is clear, populate qualification.readyToSend = true and write a crisp, structured qualification.whatsappSummary starting with "Hi Coach ${cms.profile.fullName.split(' ')[0]}, I just qualified on FinisherPandey.com:" covering Name/Phone (if provided), Goal, Program, Experience Level, and Preferred Timing.
   - Return valid JSON strictly matching the schema.`;
}

type ChatMessageInput = {
  role: 'user' | 'assistant';
  text: string;
};

const CHAT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description:
        'Concise, helpful 2-4 sentence coaching response with at most one natural follow-up question.',
    },
    qualification: {
      type: 'object',
      properties: {
        goal: { type: 'string', description: 'Identified visitor goal or empty string if unknown.' },
        recommendedProgram: {
          type: 'string',
          description: 'Best matching training program from the academy list, or empty string.',
        },
        experienceLevel: {
          type: 'string',
          description: 'Beginner, Intermediate, Competitive Fighter, Kids/Parent, or empty string.',
        },
        preferredTiming: {
          type: 'string',
          description: 'Morning, Evening, Flexible, Weekend, or empty string.',
        },
        readyToSend: {
          type: 'boolean',
          description: 'True once enough context exists to send a clean WhatsApp inquiry summary.',
        },
        whatsappSummary: {
          type: 'string',
          description: 'Prefilled WhatsApp message summary for Coach Avinash Pandey.',
        },
      },
      required: [
        'goal',
        'recommendedProgram',
        'experienceLevel',
        'preferredTiming',
        'readyToSend',
        'whatsappSummary',
      ],
    },
    suggestedNextChips: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 3 short tap-ready quick replies (max 6 words each) for mobile users.',
    },
  },
  required: ['reply', 'qualification', 'suggestedNextChips'],
};

// Keeps the coach useful on deployments where an optional Gemini key has not
// been added yet. This is intentionally small, factual, and based on the live
// CMS profile rather than invented prices or promises.
function buildLocalCoachReply(message: string, cms: SiteContentConfig) {
  const text = message.toLowerCase();
  const profile = cms.profile;
  const whatsapp = profile.phoneDisplay;
  const programs = cms.programs.map((program) => program.title);
  const pick = (needle: string) => programs.find((program) => program.toLowerCase().includes(needle)) || '';
  let goal = '';
  let recommendedProgram = '';
  let reply = `Namaste! I can help you choose the right training at ${profile.academy}. We offer MMA, BJJ, striking, fitness and personal coaching in ${profile.city}. What is your main goal?`;

  if (/price|fee|cost|料金|rupee|₹/.test(text)) {
    reply = `Fees are shared by the academy after understanding your goal and preferred batch. Send your goal and timing here, or message Coach ${profile.fullName} on WhatsApp at ${whatsapp} for current pricing.`;
  } else if (/where|address|location|nashik|near/.test(text)) {
    reply = `${profile.academy} is in ${profile.city}: ${profile.address}. Tell me whether you prefer a group batch or 1-to-1 coaching and I’ll guide you to the right next step.`;
  } else if (/one.?to.?one|personal|private|individual/.test(text)) {
    goal = 'Personal coaching';
    recommendedProgram = pick('1-on-1') || pick('personal');
    reply = `1-to-1 coaching is available for focused MMA, BJJ, fitness, and fight preparation. What would you like to improve first—skills, fitness, or competition preparation?`;
  } else if (/kids|child|children/.test(text)) {
    goal = 'Kids martial arts';
    recommendedProgram = pick('kids');
    reply = `Kids’ martial arts is available with age-appropriate coaching and fundamentals. How old is the student, and do you prefer a weekday or weekend session?`;
  } else if (/fat loss|weight loss|fitness|diet|nutrition/.test(text)) {
    goal = 'Fitness and fat loss';
    recommendedProgram = pick('fat loss') || pick('fitness');
    reply = `For fat loss and fitness, Coach Avinash can combine structured training with practical nutrition guidance. Are you starting as a beginner, or do you already train regularly?`;
  } else if (/bjj|jiu.?jitsu|grappl/.test(text)) {
    goal = 'Brazilian Jiu-Jitsu';
    recommendedProgram = pick('bjj');
    reply = `BJJ training covers technique, positional control, and Gi or No-Gi practice. What is your experience level—beginner, some experience, or competition-focused?`;
  } else if (/mma|fight|fighter|combat|boxing|kickbox|muay|wrestl|self.?defen/.test(text)) {
    goal = 'Combat-sports training';
    recommendedProgram = pick('mma') || pick('fight') || 'MMA & combat-sports coaching';
    reply = `Great—${profile.academy} coaches MMA and the supporting disciplines needed for real progress. Are you training for fitness, self-defence, or an upcoming fight?`;
  }

  const readyToSend = Boolean(goal);
  return {
    reply,
    qualification: {
      goal,
      recommendedProgram,
      experienceLevel: '',
      preferredTiming: '',
      readyToSend,
      whatsappSummary: readyToSend
        ? `Hi Coach ${profile.fullName.split(' ')[0]}, I just qualified on FinisherPandey.com: Goal: ${goal}; Program: ${recommendedProgram || 'coaching'}; Experience: to be confirmed; Preferred timing: to be confirmed.`
        : '',
    },
    suggestedNextChips: ['MMA training', 'BJJ classes', '1-to-1 coaching'],
  };
}

async function startServer() {
  await ensureDataDir();
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (IS_PROD) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });
  app.use(express.json({ limit: '512kb' }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Lightweight liveness endpoint for the hosting platform's health monitor.
  app.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ status: 'ok' });
  });

  const publicWriteRateLimit = (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    if (!allowRateLimitedRequest(key, 30, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }
    next();
  };

  const aiRateLimit = (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:ai-chat`;
    if (!allowRateLimitedRequest(key, 20, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many AI requests. Please try again later.' });
      return;
    }
    next();
  };

  const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
          timeout: 15000,
        },
      })
    : null;

  // --------------------------------------------------------------------------
  // PUBLIC SITE CMS, LEADS & REVIEWS ENDPOINTS
  // --------------------------------------------------------------------------

  app.get('/api/public/site-content', async (_req, res) => {
    const saved = await readJsonFile<SiteContentConfig | null>(CMS_FILE, null);
    res.json({ content: saved ? normalizeSiteContent(saved) : DEFAULT_SITE_CONTENT });
  });

  app.get('/api/public/reviews', async (_req, res) => {
    const all = await readJsonFile<ServerReviewRecord[]>(REVIEWS_FILE, []);
    const published = all
      .filter((r) => r.status === 'published')
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, 30);
    res.json({ reviews: published });
  });

  app.post('/api/public/visit', publicWriteRateLimit, async (req, res) => {
    const visitorId = cleanText((req.body as Record<string, unknown>)?.visitorId, 80);
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(visitorId)) {
      res.status(400).json({ error: 'Invalid visit token.' });
      return;
    }
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const visits = await readJsonFile<{ date: string; visitorId: string }[]>(VISITS_FILE, []);
    if (!visits.some((visit) => visit.date === today && visit.visitorId === visitorId)) {
      visits.push({ date: today, visitorId });
      await writeJsonAtomic(VISITS_FILE, visits.slice(-10000));
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/visits/today', requireAdmin, async (_req, res) => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const visits = await readJsonFile<{ date: string; visitorId: string }[]>(VISITS_FILE, []);
    res.json({ date: today, visits: new Set(visits.filter((visit) => visit.date === today).map((visit) => visit.visitorId)).size });
  });

  app.post('/api/public/leads', publicWriteRateLimit, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const phone = cleanPhone(body?.phone);
      if (!phone) {
        res.status(400).json({ error: 'Please provide a valid 7-20 digit phone number.' });
        return;
      }
      const allowedSources = new Set([
        'entry_gate',
        'ai_coach',
        'contact_form',
        'timetable_slot',
        'program_card',
      ]);
      const source = allowedSources.has(String(body?.source))
        ? (String(body.source) as ServerLeadRecord['source'])
        : 'contact_form';

      const newLead: ServerLeadRecord = {
        id: cleanText(body?.id, 64) || `lead_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        name: cleanText(body?.name, 80) || 'Visitor',
        phone,
        source,
        goal: cleanText(body?.goal, 120) || undefined,
        programInterest: cleanText(body?.programInterest, 100) || undefined,
        experienceLevel: cleanText(body?.experienceLevel, 60) || undefined,
        preferredBatch: cleanText(body?.preferredBatch, 80) || undefined,
        message: cleanText(body?.message, 600) || undefined,
        aiSummary: cleanText(body?.aiSummary, 900) || undefined,
        status: 'new',
        createdAtMs: Date.now(),
      };

      const existing = await readJsonFile<ServerLeadRecord[]>(LEADS_FILE, []);
      const updated = [newLead, ...existing.filter((l) => l.id !== newLead.id)].slice(0, 400);
      await writeJsonAtomic(LEADS_FILE, updated);
      res.status(201).json({ lead: newLead });
    } catch {
      res.status(500).json({ error: 'Could not save inquiry.' });
    }
  });

  app.post('/api/public/reviews', publicWriteRateLimit, async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const name = cleanText(body?.name, 60);
      const role = cleanText(body?.role, 80) || 'Member · Nashik';
      const quote = cleanText(body?.quote, 360);
      if (name.length < 2 || quote.length < 10) {
        res.status(400).json({ error: 'Please include your name and review quote.' });
        return;
      }

      const allowedCats = new Set([
        'Fat Loss',
        'MMA & BJJ',
        'Self-Defense',
        'Kids Batch',
        'Strength & Conditioning',
      ]);
      const category = allowedCats.has(String(body?.category))
        ? (String(body.category) as ServerReviewRecord['category'])
        : 'MMA & BJJ';

      const authHeader = req.get('authorization') || '';
      const isAuthorizedAdmin =
        authHeader.startsWith('Bearer ') && verifySessionToken(authHeader.slice(7).trim()) !== null;

      const record: ServerReviewRecord = {
        id: cleanText(body?.id, 64) || `rev_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        name,
        role,
        category,
        duration: cleanText(body?.duration, 40) || 'Active Member',
        beforeStat: cleanText(body?.beforeStat, 80) || 'Joined Paradise Fight Club',
        outcomeStat: cleanText(body?.outcomeStat, 80) || 'Consistent Progress',
        quote,
        rating: Math.max(1, Math.min(5, Math.round(Number(body?.rating) || 5))),
        status: isAuthorizedAdmin ? 'published' : 'pending',
        createdAtMs: Date.now(),
      };

      const existing = await readJsonFile<ServerReviewRecord[]>(REVIEWS_FILE, []);
      const updated = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, 200);
      await writeJsonAtomic(REVIEWS_FILE, updated);
      res.status(201).json({ review: record });
    } catch {
      res.status(500).json({ error: 'Could not submit review.' });
    }
  });

  // --------------------------------------------------------------------------
  // ADMIN AUTHENTICATION (FIRST-RUN SETUP + USERNAME/PASS + WEBAUTHN FINGERPRINT)
  // --------------------------------------------------------------------------

  app.get('/api/admin/auth/status', async (req, res) => {
    const envCreds = getEnvAdminCredentials();
    const stored = await getStoredAdminAuth();
    const authHeader = req.get('authorization') || '';
    const session = authHeader.startsWith('Bearer ')
      ? verifySessionToken(authHeader.slice(7).trim())
      : null;

    const needsSetup = !envCreds && !stored;
    const passkeysCount = stored?.passkeys.length ?? 0;

    res.json({
      needsSetup,
      authMode: envCreds ? 'env' : stored ? 'local' : 'unclaimed',
      hasPasskeys: passkeysCount > 0,
      passkeysCount,
      authenticated: Boolean(session && (!IS_PROD || session.authMethod === 'google')),
      username: session && (!IS_PROD || session.authMethod === 'google') ? session.sub : null,
    });
  });

  app.post('/api/admin/auth/setup', async (req, res) => {
    const envCreds = getEnvAdminCredentials();
    if (IS_PROD && !envCreds) {
      res.status(503).json({
        error: 'Production setup is locked. Configure ADMIN_USERNAME and ADMIN_PASSCODE as hosting secrets first.',
      });
      return;
    }
    if (envCreds) {
      res.status(409).json({
        error: 'Admin credentials are already configured via environment secrets.',
      });
      return;
    }

    const existing = await getStoredAdminAuth();
    if (existing) {
      res.status(409).json({
        error: 'Admin account is already set up. Please sign in with your username and password.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown };
    const username = cleanText(body?.username, 40);
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
      res.status(400).json({
        error: 'Username must be 3–40 characters (letters, numbers, dots, underscores, or hyphens).',
      });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const authRecord: StoredAdminAuth = {
      username,
      salt,
      passwordHash: hash,
      passkeys: [],
      updatedAtMs: Date.now(),
    };
    await writeJsonAtomic(AUTH_FILE, authRecord);

    const session = signSessionToken(username);
    res.status(201).json({
      token: session.token,
      expiresAtMs: session.expiresAtMs,
      username,
    });
  });

  app.post('/api/admin/auth/login', async (req, res) => {
    if (IS_PROD) {
      res.status(403).json({ error: 'Production admin access uses Avinash Pandey’s verified Google account.' });
      return;
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown };
    const username = cleanText(body?.username, 40);
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Please enter both username and password.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const userOk = timingSafeCompareStrings(username.toLowerCase(), envCreds.username.toLowerCase());
      const passOk = timingSafeCompareStrings(password, envCreds.passcode);
      if (!userOk || !passOk) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }
      const session = signSessionToken(envCreds.username);
      res.json({
        token: session.token,
        expiresAtMs: session.expiresAtMs,
        username: envCreds.username,
      });
      return;
    }

    const stored = await getStoredAdminAuth();
    if (!stored) {
      res.status(400).json({ error: 'Admin account not set up yet.' });
      return;
    }

    const userOk = timingSafeCompareStrings(username.toLowerCase(), stored.username.toLowerCase());
    const attemptedHash = hashPassword(password, stored.salt).hash;
    const passOk = timingSafeCompareHex(attemptedHash, stored.passwordHash);

    if (!userOk || !passOk) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const session = signSessionToken(stored.username);
    res.json({
      token: session.token,
      expiresAtMs: session.expiresAtMs,
      username: stored.username,
    });
  });

  app.post('/api/admin/auth/google-login', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }

    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : '';
    if (idToken.length < 100 || idToken.length > 10_000) {
      res.status(400).json({ error: 'A valid Google sign-in token is required.' });
      return;
    }

    try {
      const verifyResponse = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
          signal: AbortSignal.timeout(8_000),
        }
      );
      const verifyData = (await verifyResponse.json().catch(() => ({}))) as {
        users?: Array<{
          email?: string;
          emailVerified?: boolean;
          providerUserInfo?: Array<{ providerId?: string }>;
        }>;
      };
      const googleUser = verifyData.users?.[0];
      const verifiedEmail = (googleUser?.email || '').trim().toLowerCase();
      const hasGoogleProvider = googleUser?.providerUserInfo?.some(
        (provider) => provider.providerId === 'google.com'
      );

      if (
        !verifyResponse.ok ||
        !googleUser?.emailVerified ||
        !hasGoogleProvider ||
        verifiedEmail !== '23avnishpandey@gmail.com'
      ) {
        res.status(401).json({ error: 'Use Avinash Pandey’s verified Google account to open the admin panel.' });
        return;
      }

      const session = signSessionToken(verifiedEmail, 'google');
      res.json({ token: session.token, expiresAtMs: session.expiresAtMs, username: verifiedEmail });
    } catch {
      res.status(503).json({ error: 'Google sign-in verification is temporarily unavailable. Please try again.' });
    }
  });

  app.post('/api/admin/auth/change-password', requireAdmin, async (req, res) => {
    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      res.status(400).json({
        error:
          'Credentials are managed via ADMIN_USERNAME / ADMIN_PASSCODE environment secrets. Update them in Secrets settings.',
      });
      return;
    }

    const stored = await getStoredAdminAuth();
    if (!stored) {
      res.status(404).json({ error: 'Admin account record missing.' });
      return;
    }

    const body = req.body as {
      currentPassword?: unknown;
      newUsername?: unknown;
      newPassword?: unknown;
    };
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const attemptedHash = hashPassword(currentPassword, stored.salt).hash;
    if (!timingSafeCompareHex(attemptedHash, stored.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const nextUsername = cleanText(body?.newUsername, 40) || stored.username;
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(nextUsername)) {
      res.status(400).json({
        error: 'Username must be 3–40 characters (letters, numbers, dots, underscores, or hyphens).',
      });
      return;
    }

    const nextPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
    if (nextPassword && (nextPassword.length < 8 || nextPassword.length > 128)) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = nextPassword
      ? hashPassword(nextPassword)
      : { salt: stored.salt, hash: stored.passwordHash };

    const updated: StoredAdminAuth = {
      ...stored,
      username: nextUsername,
      salt,
      passwordHash: hash,
      updatedAtMs: Date.now(),
    };
    await writeJsonAtomic(AUTH_FILE, updated);

    const session = signSessionToken(nextUsername);
    res.json({
      token: session.token,
      expiresAtMs: session.expiresAtMs,
      username: nextUsername,
    });
  });

  // WebAuthn Fingerprint / Biometric Registration (Requires Active Admin Session)
  app.post('/api/admin/auth/webauthn/register-options', requireAdmin, async (req, res) => {
    try {
      pruneChallenges();
      const { rpID } = resolveRpAndOrigins(req);
      let stored = await getStoredAdminAuth();
      const envCreds = getEnvAdminCredentials();

      // If env mode is active and no local passkey container exists yet, initialize passkey store linked to env username
      if (!stored && envCreds) {
        const placeholder = hashPassword(crypto.randomBytes(16).toString('hex'));
        stored = {
          username: envCreds.username,
          salt: placeholder.salt,
          passwordHash: placeholder.hash,
          passkeys: [],
          updatedAtMs: Date.now(),
        };
        await writeJsonAtomic(AUTH_FILE, stored);
      }

      if (!stored) {
        res.status(400).json({ error: 'Admin account must be set up before enrolling a fingerprint.' });
        return;
      }

      const options = await generateRegistrationOptions({
        rpName: 'Finisher Pandey Admin Studio',
        rpID,
        userName: stored.username,
        userDisplayName: `Coach ${stored.username}`,
        attestationType: 'none',
        excludeCredentials: stored.passkeys.map((pk) => ({
          id: pk.id,
          transports: pk.transports,
        })),
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'preferred',
        },
      });

      const challengeId = crypto.randomUUID();
      webauthnChallenges.set(challengeId, {
        challenge: options.challenge,
        type: 'reg',
        rpID,
        expiresAt: Date.now() + 2 * 60 * 1000,
      });

      res.json({ challengeId, options });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to start fingerprint registration.',
      });
    }
  });

  app.post('/api/admin/auth/webauthn/register-verify', requireAdmin, async (req, res) => {
    try {
      pruneChallenges();
      const body = req.body as {
        challengeId?: unknown;
        label?: unknown;
        response?: RegistrationResponseJSON;
      };
      const challengeId = typeof body?.challengeId === 'string' ? body.challengeId : '';
      const ch = webauthnChallenges.get(challengeId);
      webauthnChallenges.delete(challengeId);

      if (!ch || ch.type !== 'reg' || Date.now() > ch.expiresAt) {
        res.status(400).json({ error: 'Fingerprint registration session expired. Please try again.' });
        return;
      }

      const stored = await getStoredAdminAuth();
      if (!stored) {
        res.status(400).json({ error: 'Admin account not found.' });
        return;
      }

      const { expectedOrigins, expectedTopOrigins } = resolveRpAndOrigins(req);
      const verification = await verifyRegistrationResponse({
        response: body.response as RegistrationResponseJSON,
        expectedChallenge: ch.challenge,
        expectedOrigin: expectedOrigins,
        expectedRPID: ch.rpID,
        expectedTopOrigin: expectedTopOrigins,
        requireUserVerification: true,
      });

      if (!verification.verified || !verification.registrationInfo) {
        res.status(400).json({ error: 'Device fingerprint verification failed.' });
        return;
      }

      const { credential } = verification.registrationInfo;
      const validTransports = new Set<AuthenticatorTransport>([
        'ble',
        'hybrid',
        'internal',
        'nfc',
        'usb',
      ]);
      const filteredTransports = Array.isArray(credential.transports)
        ? credential.transports.filter((t): t is AuthenticatorTransport =>
            validTransports.has(t as AuthenticatorTransport)
          )
        : undefined;
      const newKey: StoredPasskey = {
        id: credential.id,
        publicKeyB64: Buffer.from(credential.publicKey).toString('base64url'),
        counter: credential.counter,
        transports: filteredTransports,
        label: cleanText(body?.label, 48) || 'Coach Device Passkey',
        createdAtMs: Date.now(),
      };

      const deduped = stored.passkeys.filter((p) => p.id !== newKey.id);
      const updated: StoredAdminAuth = {
        ...stored,
        passkeys: [newKey, ...deduped].slice(0, 8),
        updatedAtMs: Date.now(),
      };
      await writeJsonAtomic(AUTH_FILE, updated);

      res.status(201).json({
        passkey: {
          id: newKey.id,
          label: newKey.label,
          createdAtMs: newKey.createdAtMs,
        },
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Fingerprint registration could not be verified.',
      });
    }
  });

  app.delete('/api/admin/auth/webauthn/passkeys/:credId', requireAdmin, async (req, res) => {
    const stored = await getStoredAdminAuth();
    if (!stored) {
      res.status(404).json({ error: 'No admin auth record found.' });
      return;
    }
    const targetId = String(req.params.credId || '');
    const updated: StoredAdminAuth = {
      ...stored,
      passkeys: stored.passkeys.filter((p) => p.id !== targetId),
      updatedAtMs: Date.now(),
    };
    await writeJsonAtomic(AUTH_FILE, updated);
    res.json({
      passkeys: updated.passkeys.map((p) => ({
        id: p.id,
        label: p.label,
        createdAtMs: p.createdAtMs,
      })),
    });
  });

  // WebAuthn Fingerprint / Biometric Login (Public Challenge -> Signed Bearer Session)
  app.post('/api/admin/auth/webauthn/login-options', async (req, res) => {
    if (IS_PROD) {
      res.status(403).json({ error: 'Production admin access uses Avinash Pandey’s verified Google account.' });
      return;
    }
    try {
      pruneChallenges();
      const stored = await getStoredAdminAuth();
      if (!stored || stored.passkeys.length === 0) {
        res.status(400).json({
          error: 'No fingerprint passkey enrolled yet. Sign in with password first to enroll one.',
        });
        return;
      }

      const { rpID } = resolveRpAndOrigins(req);
      const options = await generateAuthenticationOptions({
        rpID,
        allowCredentials: stored.passkeys.map((pk) => ({
          id: pk.id,
          transports: pk.transports,
        })),
        userVerification: 'preferred',
      });

      const challengeId = crypto.randomUUID();
      webauthnChallenges.set(challengeId, {
        challenge: options.challenge,
        type: 'auth',
        rpID,
        expiresAt: Date.now() + 2 * 60 * 1000,
      });

      res.json({ challengeId, options });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to start fingerprint login.',
      });
    }
  });

  app.post('/api/admin/auth/webauthn/login-verify', async (req, res) => {
    if (IS_PROD) {
      res.status(403).json({ error: 'Production admin access uses Avinash Pandey’s verified Google account.' });
      return;
    }
    try {
      pruneChallenges();
      const body = req.body as {
        challengeId?: unknown;
        response?: AuthenticationResponseJSON;
      };
      const challengeId = typeof body?.challengeId === 'string' ? body.challengeId : '';
      const ch = webauthnChallenges.get(challengeId);
      webauthnChallenges.delete(challengeId);

      if (!ch || ch.type !== 'auth' || Date.now() > ch.expiresAt) {
        res.status(400).json({ error: 'Biometric login prompt expired. Please try again.' });
        return;
      }

      const stored = await getStoredAdminAuth();
      if (!stored) {
        res.status(400).json({ error: 'Admin account not found.' });
        return;
      }

      const response = body.response as AuthenticationResponseJSON;
      const matched = stored.passkeys.find((pk) => pk.id === response?.id);
      if (!matched) {
        res.status(401).json({ error: 'Unrecognized passkey on this device.' });
        return;
      }

      const { expectedOrigins, expectedTopOrigins } = resolveRpAndOrigins(req);
      const verification = await verifyAuthenticationResponse({
        response,
        expectedChallenge: ch.challenge,
        expectedOrigin: expectedOrigins,
        expectedRPID: ch.rpID,
        expectedTopOrigin: expectedTopOrigins,
        credential: {
          id: matched.id,
          publicKey: new Uint8Array(Buffer.from(matched.publicKeyB64, 'base64url')),
          counter: matched.counter,
          transports: matched.transports,
        },
        requireUserVerification: true,
      });

      if (!verification.verified) {
        res.status(401).json({ error: 'Biometric signature verification failed.' });
        return;
      }

      const updated: StoredAdminAuth = {
        ...stored,
        passkeys: stored.passkeys.map((p) =>
          p.id === matched.id
            ? { ...p, counter: verification.authenticationInfo.newCounter }
            : p
        ),
        updatedAtMs: Date.now(),
      };
      await writeJsonAtomic(AUTH_FILE, updated);

      const envCreds = getEnvAdminCredentials();
      const activeUser = envCreds ? envCreds.username : stored.username;
      const session = signSessionToken(activeUser);
      res.json({
        token: session.token,
        expiresAtMs: session.expiresAtMs,
        username: activeUser,
      });
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Biometric authentication failed.',
      });
    }
  });

  // --------------------------------------------------------------------------
  // PROTECTED ADMIN STUDIO CMS & CRM ENDPOINTS
  // --------------------------------------------------------------------------

  app.get('/api/admin/bootstrap', requireAdmin, async (req, res) => {
    const savedCms = await readJsonFile<SiteContentConfig | null>(CMS_FILE, null);
    const leads = await readJsonFile<ServerLeadRecord[]>(LEADS_FILE, []);
    const reviews = await readJsonFile<ServerReviewRecord[]>(REVIEWS_FILE, []);
    const storedAuth = await getStoredAdminAuth();
    const envCreds = getEnvAdminCredentials();
    const adminUser = (req as Request & { adminUser?: string }).adminUser || 'coach';

    res.json({
      username: adminUser,
      authMode: envCreds ? 'env' : 'local',
      content: savedCms ? normalizeSiteContent(savedCms) : DEFAULT_SITE_CONTENT,
      leads: leads.sort((a, b) => b.createdAtMs - a.createdAtMs),
      reviews: reviews.sort((a, b) => b.createdAtMs - a.createdAtMs),
      passkeys: (storedAuth?.passkeys || []).map((p) => ({
        id: p.id,
        label: p.label,
        createdAtMs: p.createdAtMs,
      })),
    });
  });

  app.put('/api/admin/content', requireAdmin, async (req, res) => {
    try {
      const normalized = normalizeSiteContent(req.body);
      await writeJsonAtomic(CMS_FILE, normalized);
      res.json({ content: normalized });
    } catch {
      res.status(500).json({ error: 'Failed to save website content.' });
    }
  });

  app.patch('/api/admin/leads/:id', requireAdmin, async (req, res) => {
    const leadId = String(req.params.id || '');
    const body = req.body as { status?: unknown; coachNotes?: unknown };
    const allowed = new Set(['new', 'contacted', 'enrolled', 'archived']);
    const leads = await readJsonFile<ServerLeadRecord[]>(LEADS_FILE, []);
    const idx = leads.findIndex((l) => l.id === leadId);
    if (idx === -1) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }

    const current = leads[idx];
    const nextStatus = allowed.has(String(body?.status))
      ? (String(body.status) as ServerLeadRecord['status'])
      : current.status;
    const nextNotes =
      typeof body?.coachNotes === 'string'
        ? cleanText(body.coachNotes, 500)
        : current.coachNotes;

    const updatedLead: ServerLeadRecord = {
      ...current,
      status: nextStatus,
      coachNotes: nextNotes,
    };
    const nextList = leads.map((l) => (l.id === leadId ? updatedLead : l));
    await writeJsonAtomic(LEADS_FILE, nextList);
    res.json({ lead: updatedLead });
  });

  app.delete('/api/admin/leads/:id', requireAdmin, async (req, res) => {
    const leadId = String(req.params.id || '');
    const leads = await readJsonFile<ServerLeadRecord[]>(LEADS_FILE, []);
    const nextList = leads.filter((l) => l.id !== leadId);
    await writeJsonAtomic(LEADS_FILE, nextList);
    res.json({ ok: true });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
    const reviewId = String(req.params.id || '');
    const body = req.body as { status?: unknown };
    const allowed = new Set(['pending', 'published', 'rejected']);
    if (!allowed.has(String(body?.status))) {
      res.status(400).json({ error: 'Invalid review status.' });
      return;
    }
    const reviews = await readJsonFile<ServerReviewRecord[]>(REVIEWS_FILE, []);
    const idx = reviews.findIndex((r) => r.id === reviewId);
    if (idx === -1) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    const updatedReview: ServerReviewRecord = {
      ...reviews[idx],
      status: String(body.status) as ServerReviewRecord['status'],
    };
    const nextList = reviews.map((r) => (r.id === reviewId ? updatedReview : r));
    await writeJsonAtomic(REVIEWS_FILE, nextList);
    res.json({ review: updatedReview });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
    const reviewId = String(req.params.id || '');
    const reviews = await readJsonFile<ServerReviewRecord[]>(REVIEWS_FILE, []);
    const nextList = reviews.filter((r) => r.id !== reviewId);
    await writeJsonAtomic(REVIEWS_FILE, nextList);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // GEMINI AI COACH & LEAD QUALIFIER (READS LIVE CMS DATA)
  // --------------------------------------------------------------------------

  app.post('/api/chat', aiRateLimit, async (req, res) => {
    try {
      const savedCms = await readJsonFile<SiteContentConfig | null>(CMS_FILE, null);
      const activeCms = savedCms ? normalizeSiteContent(savedCms) : DEFAULT_SITE_CONTENT;

      const body = req.body as {
        message?: unknown;
        history?: unknown;
        visitorPhone?: unknown;
        visitorName?: unknown;
      };
      const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!rawMessage) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }

      const safeMessage = rawMessage.slice(0, 800);
      const visitorPhone = cleanPhone(body?.visitorPhone);
      const visitorName = cleanText(body?.visitorName, 60);

      const historyRaw = Array.isArray(body?.history) ? (body.history as ChatMessageInput[]) : [];
      const recentHistory = historyRaw
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .slice(-8);

      const historyContext =
        recentHistory.length > 0
          ? `Recent conversation:\n${recentHistory
              .map((m) => `${m.role === 'user' ? 'Visitor' : 'Coach AI'}: ${m.text.slice(0, 400)}`)
              .join('\n')}\n\n`
          : '';

      const metaParts = [
        visitorName ? `Name: ${visitorName}` : '',
        visitorPhone ? `Phone: ${visitorPhone}` : '',
      ].filter(Boolean);
      const visitorMeta = metaParts.length > 0 ? `[Visitor Profile: ${metaParts.join(' | ')}]\n` : '';
      const promptInput = `${visitorMeta}${historyContext}Visitor: ${safeMessage}`;

      if (!ai) {
        res.json(buildLocalCoachReply(safeMessage, activeCms));
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: promptInput,
        system_instruction: buildCoachSystemInstruction(activeCms),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CHAT_RESPONSE_SCHEMA,
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({ error: 'Empty response from AI Coach. Please try again.' });
        return;
      }

      try {
        const parsed = JSON.parse(rawOutput) as {
          reply?: string;
          qualification?: {
            goal?: string;
            recommendedProgram?: string;
            experienceLevel?: string;
            preferredTiming?: string;
            readyToSend?: boolean;
            whatsappSummary?: string;
          };
          suggestedNextChips?: unknown[];
        };

        const reply =
          typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : rawOutput;
        const qual = parsed.qualification ?? {};
        const chips = Array.isArray(parsed.suggestedNextChips)
          ? parsed.suggestedNextChips
              .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
              .map((c) => c.trim().slice(0, 48))
              .slice(0, 3)
          : [];

        res.json({
          reply,
          qualification: {
            goal: typeof qual.goal === 'string' ? qual.goal.slice(0, 120) : '',
            recommendedProgram:
              typeof qual.recommendedProgram === 'string' ? qual.recommendedProgram.slice(0, 100) : '',
            experienceLevel:
              typeof qual.experienceLevel === 'string' ? qual.experienceLevel.slice(0, 60) : '',
            preferredTiming:
              typeof qual.preferredTiming === 'string' ? qual.preferredTiming.slice(0, 80) : '',
            readyToSend: Boolean(qual.readyToSend),
            whatsappSummary:
              typeof qual.whatsappSummary === 'string' ? qual.whatsappSummary.slice(0, 900) : '',
          },
          suggestedNextChips: chips,
        });
      } catch {
        res.json({
          reply: rawOutput,
          qualification: null,
          suggestedNextChips: [],
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Coach.';
      console.error('AI Coach request failed:', msg);
      res.status(500).json({
        error: IS_PROD ? 'Unable to reach the AI Coach right now.' : msg,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    // Cache fingerprinted JS/CSS and images aggressively. This removes repeat
    // loading delays while keeping the HTML shell fresh after each deploy.
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (/\/[a-f0-9]{8,}\.(js|css)$/i.test(filePath.replaceAll('\\', '/'))) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Finisher Pandey server listening on http://localhost:${PORT}`);
  });
}

startServer();
