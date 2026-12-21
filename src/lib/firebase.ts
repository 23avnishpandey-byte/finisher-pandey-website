import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'vilasahi@gmail.com',
  '23avnishpandey@gmail.com',
] as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export { onAuthStateChanged, type User };

export async function signInWithGoogleForAdmin(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function verifyCoachAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const email = (user.email || '').toLowerCase();
  if (BOOTSTRAPPED_ADMIN_EMAILS.some((e) => e.toLowerCase() === email)) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ============================================================================
// DATA TYPES & VALIDATION HELPERS (SYNCHRONIZED WITH firebase-blueprint.json)
// ============================================================================

export type LeadSource =
  | 'entry_gate'
  | 'ai_coach'
  | 'contact_form'
  | 'timetable_slot'
  | 'program_card';

export type LeadStatus = 'new' | 'contacted' | 'enrolled' | 'archived';

export interface LeadRecord {
  id: string;
  name: string;
  phone: string;
  source: LeadSource;
  goal?: string;
  programInterest?: string;
  experienceLevel?: string;
  preferredBatch?: string;
  message?: string;
  aiSummary?: string;
  status: LeadStatus;
  coachNotes?: string;
  createdAtMs: number;
}

export type ReviewCategory =
  | 'Fat Loss'
  | 'MMA & BJJ'
  | 'Self-Defense'
  | 'Kids Batch'
  | 'Strength & Conditioning';

export type ReviewStatus = 'pending' | 'published' | 'rejected';

export interface ReviewRecord {
  id: string;
  name: string;
  role: string;
  category: ReviewCategory;
  duration: string;
  beforeStat: string;
  outcomeStat: string;
  quote: string;
  rating: number;
  status: ReviewStatus;
  createdAtMs: number;
}

export type DayGroup = 'Mon–Sat' | 'Mon/Wed/Fri' | 'Tue/Thu/Sat' | 'Weekend';
export type BatchAvailability = 'Open' | 'Limited Spots' | 'Waitlist';

export interface BatchSlotRecord {
  id: string;
  dayGroup: DayGroup;
  timeSlot: string;
  title: string;
  styleTag: string;
  level: string;
  availability: BatchAvailability;
  coachNote?: string;
  sortOrder: number;
  isActive: boolean;
}

const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

function clampText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds: unknown }).seconds === 'number') {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

export function normalizePhoneForBlueprint(raw: string): string {
  const cleaned = raw.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, 20);
  return PHONE_REGEX.test(cleaned) ? cleaned : '';
}

export async function submitLeadToFirestore(input: {
  name: string;
  phone: string;
  source: LeadSource;
  goal?: string;
  programInterest?: string;
  experienceLevel?: string;
  preferredBatch?: string;
  message?: string;
  aiSummary?: string;
}): Promise<string | null> {
  const safeName = clampText(input.name, 80) || 'Visitor';
  const safePhone = normalizePhoneForBlueprint(input.phone);
  if (!safePhone) {
    throw new Error('Please enter a valid 7-20 digit phone or WhatsApp number.');
  }

  const docId = generateDocId('lead');
  const path = 'leads';

  const payload: Record<string, unknown> = {
    name: safeName,
    phone: safePhone,
    source: input.source,
    status: 'new',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const goal = clampText(input.goal, 120);
  const programInterest = clampText(input.programInterest, 100);
  const experienceLevel = clampText(input.experienceLevel, 60);
  const preferredBatch = clampText(input.preferredBatch, 80);
  const message = clampText(input.message, 600);
  const aiSummary = clampText(input.aiSummary, 900);

  if (goal) payload.goal = goal;
  if (programInterest) payload.programInterest = programInterest;
  if (experienceLevel) payload.experienceLevel = experienceLevel;
  if (preferredBatch) payload.preferredBatch = preferredBatch;
  if (message) payload.message = message;
  if (aiSummary) payload.aiSummary = aiSummary;

  try {
    await setDoc(doc(db, path, docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/${docId}`);
  }
}

export async function fetchPublishedReviews(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          role: String(data.role || ''),
          category: data.category as ReviewCategory,
          duration: String(data.duration || ''),
          beforeStat: String(data.beforeStat || ''),
          outcomeStat: String(data.outcomeStat || ''),
          quote: String(data.quote || ''),
          rating: Number(data.rating || 5),
          status: (data.status as ReviewStatus) || 'published',
          createdAtMs: toMs(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    console.warn('Could not load published Firestore reviews:', error);
    return [];
  }
}

export async function submitReviewToFirestore(input: {
  name: string;
  role: string;
  category: ReviewCategory;
  duration: string;
  beforeStat: string;
  outcomeStat: string;
  quote: string;
  rating: number;
  publishImmediately?: boolean;
}): Promise<ReviewRecord> {
  const name = clampText(input.name, 60);
  const role = clampText(input.role, 80);
  const duration = clampText(input.duration, 40);
  const beforeStat = clampText(input.beforeStat, 80);
  const outcomeStat = clampText(input.outcomeStat, 80);
  const quote = clampText(input.quote, 360);
  const rating = Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5)));

  if (name.length < 2 || role.length < 2 || quote.length < 10) {
    throw new Error('Please fill in your name, role/locality, and a short review quote.');
  }

  const docId = generateDocId('rev');
  const status: ReviewStatus = input.publishImmediately ? 'published' : 'pending';
  const payload = {
    name,
    role,
    category: input.category,
    duration: duration || 'Active Member',
    beforeStat: beforeStat || 'Joined Paradise Fight Club',
    outcomeStat: outcomeStat || 'Consistent Progress',
    quote,
    rating,
    status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', docId), payload);
    return {
      id: docId,
      name,
      role,
      category: input.category,
      duration: payload.duration,
      beforeStat: payload.beforeStat,
      outcomeStat: payload.outcomeStat,
      quote,
      rating,
      status,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${docId}`);
  }
}

export async function fetchActiveBatches(): Promise<BatchSlotRecord[]> {
  const path = 'batches';
  try {
    const q = query(
      collection(db, path),
      where('isActive', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          dayGroup: data.dayGroup as DayGroup,
          timeSlot: String(data.timeSlot || ''),
          title: String(data.title || ''),
          styleTag: String(data.styleTag || ''),
          level: String(data.level || ''),
          availability: (data.availability as BatchAvailability) || 'Open',
          coachNote: data.coachNote ? String(data.coachNote) : '',
          sortOrder: Number(data.sortOrder ?? 0),
          isActive: Boolean(data.isActive),
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.warn('Could not load live timetable batches:', error);
    return [];
  }
}

// ============================================================================
// COACH ADMIN QUERIES & MUTATIONS
// ============================================================================

export async function fetchAdminLeads(): Promise<LeadRecord[]> {
  const path = 'leads';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        source: (data.source as LeadSource) || 'contact_form',
        goal: data.goal ? String(data.goal) : '',
        programInterest: data.programInterest ? String(data.programInterest) : '',
        experienceLevel: data.experienceLevel ? String(data.experienceLevel) : '',
        preferredBatch: data.preferredBatch ? String(data.preferredBatch) : '',
        message: data.message ? String(data.message) : '',
        aiSummary: data.aiSummary ? String(data.aiSummary) : '',
        status: (data.status as LeadStatus) || 'new',
        coachNotes: data.coachNotes ? String(data.coachNotes) : '',
        createdAtMs: toMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateAdminLead(
  leadId: string,
  updates: { status: LeadStatus; coachNotes?: string }
): Promise<void> {
  const path = `leads/${leadId}`;
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.coachNotes === 'string') {
      payload.coachNotes = clampText(updates.coachNotes, 500);
    }
    await updateDoc(doc(db, 'leads', leadId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminLead(leadId: string): Promise<void> {
  const path = `leads/${leadId}`;
  try {
    await deleteDoc(doc(db, 'leads', leadId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminReviews(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        role: String(data.role || ''),
        category: data.category as ReviewCategory,
        duration: String(data.duration || ''),
        beforeStat: String(data.beforeStat || ''),
        outcomeStat: String(data.outcomeStat || ''),
        quote: String(data.quote || ''),
        rating: Number(data.rating || 5),
        status: (data.status as ReviewStatus) || 'pending',
        createdAtMs: toMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateAdminReviewStatus(
  reviewId: string,
  status: ReviewStatus
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAdminBatch(slot: BatchSlotRecord): Promise<void> {
  const safeId = (slot.id || generateDocId('batch')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const path = `batches/${safeId}`;
  const payload = {
    dayGroup: slot.dayGroup,
    timeSlot: clampText(slot.timeSlot, 40),
    title: clampText(slot.title, 80),
    styleTag: clampText(slot.styleTag, 40),
    level: clampText(slot.level, 50),
    availability: slot.availability,
    coachNote: clampText(slot.coachNote || '', 140),
    sortOrder: Math.max(0, Math.min(100, Math.round(slot.sortOrder))),
    isActive: Boolean(slot.isActive),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'batches', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAdminBatch(batchId: string): Promise<void> {
  const path = `batches/${batchId}`;
  try {
    await deleteDoc(doc(db, 'batches', batchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
