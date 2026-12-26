import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import type { SiteContentConfig } from '../data/cmsTypes';
import type { LeadRecord, LeadSource, LeadStatus, ReviewCategory, ReviewRecord, ReviewStatus } from './firebase';

// Strict in-memory session token (never persisted to localStorage or sessionStorage)
let adminBearerToken: string | null = null;
let adminSessionUsername: string | null = null;

export function getAdminToken(): string | null {
  return adminBearerToken;
}

export function getAdminUsername(): string | null {
  return adminSessionUsername;
}

export function setAdminSession(token: string | null, username: string | null): void {
  adminBearerToken = token;
  adminSessionUsername = username;
}

export function clearAdminSession(): void {
  adminBearerToken = null;
  adminSessionUsername = null;
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  authMode: 'env' | 'local' | 'unclaimed';
  hasPasskeys: boolean;
  passkeysCount: number;
  authenticated: boolean;
  username: string | null;
}

export interface PasskeySummary {
  id: string;
  label: string;
  createdAtMs: number;
}

export interface AdminBootstrapPayload {
  username: string;
  authMode: 'env' | 'local';
  content: SiteContentConfig;
  leads: LeadRecord[];
  reviews: ReviewRecord[];
  passkeys: PasskeySummary[];
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  withAdminAuth = false
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (withAdminAuth && adminBearerToken) {
    headers.set('Authorization', `Bearer ${adminBearerToken}`);
  }

  const res = await fetch(url, { cache: 'no-store', ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401 && withAdminAuth) {
      clearAdminSession();
    }
    throw new Error(data?.error || `Request failed (${res.status}).`);
  }
  return data;
}

// ============================================================================
// PUBLIC CMS + LEAD & REVIEW CAPTURE
// ============================================================================

export async function fetchPublicSiteContent(): Promise<SiteContentConfig | null> {
  try {
    const res = await apiRequest<{ content: SiteContentConfig }>('/api/public/site-content');
    return res.content;
  } catch {
    return null;
  }
}

export async function fetchServerPublishedReviews(): Promise<ReviewRecord[]> {
  try {
    const res = await apiRequest<{ reviews: ReviewRecord[] }>('/api/public/reviews');
    return Array.isArray(res.reviews) ? res.reviews : [];
  } catch {
    return [];
  }
}

export async function recordPublicVisit(): Promise<void> {
  try {
    let visitorId = localStorage.getItem('fp_analytics_visitor');
    if (!visitorId) {
      visitorId = `v_${crypto.randomUUID()}`;
      localStorage.setItem('fp_analytics_visitor', visitorId);
    }
    await apiRequest('/api/public/visit', {
      method: 'POST',
      body: JSON.stringify({ visitorId }),
    });
  } catch {
    // Analytics is best-effort and must never delay the website.
  }
}

export async function fetchTodayVisitCount(): Promise<number> {
  const res = await apiRequest<{ visits: number }>('/api/admin/visits/today', {}, true);
  return Number.isFinite(res.visits) ? res.visits : 0;
}

export async function submitLeadToServer(input: {
  id?: string;
  name: string;
  phone: string;
  source: LeadSource;
  goal?: string;
  programInterest?: string;
  experienceLevel?: string;
  preferredBatch?: string;
  message?: string;
  aiSummary?: string;
}): Promise<LeadRecord | null> {
  try {
    const res = await apiRequest<{ lead: LeadRecord }>('/api/public/leads', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.lead;
  } catch {
    return null;
  }
}

export async function submitReviewToServer(input: {
  id?: string;
  name: string;
  role: string;
  category: ReviewCategory;
  duration: string;
  beforeStat: string;
  outcomeStat: string;
  quote: string;
  rating: number;
}): Promise<ReviewRecord | null> {
  try {
    const res = await apiRequest<{ review: ReviewRecord }>(
      '/api/public/reviews',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      Boolean(adminBearerToken)
    );
    return res.review;
  } catch {
    return null;
  }
}

// ============================================================================
// ADMIN AUTHENTICATION (SETUP + PASSWORD + BIOMETRIC FINGERPRINT PASSKEY)
// ============================================================================

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  return apiRequest<AdminAuthStatus>('/api/admin/auth/status', {}, Boolean(adminBearerToken));
}

export async function setupFirstAdminAccount(
  username: string,
  password: string
): Promise<{ token: string; username: string }> {
  const res = await apiRequest<{ token: string; username: string }>('/api/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAdminSession(res.token, res.username);
  return res;
}

export async function loginAdminWithPassword(
  username: string,
  password: string
): Promise<{ token: string; username: string }> {
  const res = await apiRequest<{ token: string; username: string }>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAdminSession(res.token, res.username);
  return res;
}

export async function loginAdminWithGoogle(idToken: string): Promise<{ token: string; username: string }> {
  const res = await apiRequest<{ token: string; username: string }>('/api/admin/auth/google-login', {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });
  setAdminSession(res.token, res.username);
  return res;
}

export async function updateAdminCredentials(input: {
  currentPassword: string;
  newUsername?: string;
  newPassword?: string;
}): Promise<{ token: string; username: string }> {
  const res = await apiRequest<{ token: string; username: string }>(
    '/api/admin/auth/change-password',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true
  );
  setAdminSession(res.token, res.username);
  return res;
}

export async function checkBiometricAvailability(): Promise<{
  supported: boolean;
  platformAvailable: boolean;
}> {
  const supported = browserSupportsWebAuthn();
  if (!supported) return { supported: false, platformAvailable: false };
  try {
    const platformAvailable = await platformAuthenticatorIsAvailable();
    return { supported: true, platformAvailable };
  } catch {
    return { supported: true, platformAvailable: false };
  }
}

export async function registerFingerprintPasskey(label: string): Promise<PasskeySummary> {
  const { challengeId, options } = await apiRequest<{
    challengeId: string;
    options: PublicKeyCredentialCreationOptionsJSON;
  }>('/api/admin/auth/webauthn/register-options', { method: 'POST' }, true);

  const response = await startRegistration({ optionsJSON: options });

  const verified = await apiRequest<{ passkey: PasskeySummary }>(
    '/api/admin/auth/webauthn/register-verify',
    {
      method: 'POST',
      body: JSON.stringify({ challengeId, label, response }),
    },
    true
  );
  return verified.passkey;
}

export async function loginWithFingerprintPasskey(): Promise<{ token: string; username: string }> {
  const { challengeId, options } = await apiRequest<{
    challengeId: string;
    options: PublicKeyCredentialRequestOptionsJSON;
  }>('/api/admin/auth/webauthn/login-options', { method: 'POST' });

  const response = await startAuthentication({ optionsJSON: options });

  const verified = await apiRequest<{ token: string; username: string }>(
    '/api/admin/auth/webauthn/login-verify',
    {
      method: 'POST',
      body: JSON.stringify({ challengeId, response }),
    }
  );
  setAdminSession(verified.token, verified.username);
  return verified;
}

export async function deleteFingerprintPasskey(credId: string): Promise<PasskeySummary[]> {
  const res = await apiRequest<{ passkeys: PasskeySummary[] }>(
    `/api/admin/auth/webauthn/passkeys/${encodeURIComponent(credId)}`,
    { method: 'DELETE' },
    true
  );
  return res.passkeys;
}

// ============================================================================
// ADMIN STUDIO DATA & CMS MUTATIONS
// ============================================================================

export async function fetchAdminBootstrap(): Promise<AdminBootstrapPayload> {
  return apiRequest<AdminBootstrapPayload>('/api/admin/bootstrap', {}, true);
}

export async function saveAdminSiteContent(content: SiteContentConfig): Promise<SiteContentConfig> {
  const res = await apiRequest<{ content: SiteContentConfig }>(
    '/api/admin/content',
    {
      method: 'PUT',
      body: JSON.stringify(content),
    },
    true
  );
  return res.content;
}

export async function updateServerLead(
  leadId: string,
  updates: { status?: LeadStatus; coachNotes?: string }
): Promise<LeadRecord> {
  const res = await apiRequest<{ lead: LeadRecord }>(
    `/api/admin/leads/${encodeURIComponent(leadId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    },
    true
  );
  return res.lead;
}

export async function deleteServerLead(leadId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/leads/${encodeURIComponent(leadId)}`,
    { method: 'DELETE' },
    true
  );
}

export async function updateServerReviewStatus(
  reviewId: string,
  status: ReviewStatus
): Promise<ReviewRecord> {
  const res = await apiRequest<{ review: ReviewRecord }>(
    `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    true
  );
  return res.review;
}

export async function deleteServerReview(reviewId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(
    `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
    { method: 'DELETE' },
    true
  );
}
