import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Database,
  Download,
  Dumbbell,
  Fingerprint,
  HelpCircle,
  LockKeyhole,
  LayoutTemplate,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Search,
  Star,
  Swords,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONTENT,
  type SiteContentConfig,
} from '../data/cmsTypes';
import {
  deleteServerLead,
  deleteServerReview,
  clearAdminSession,
  fetchAdminAuthStatus,
  fetchAdminBootstrap,
  fetchTodayVisitCount,
  loginAdminWithPassword,
  loginWithFingerprintPasskey,
  saveAdminSiteContent,
  updateServerLead,
  updateServerReviewStatus,
  type AdminAuthStatus,
} from '../lib/adminApi';
import {
  deleteAdminLead,
  deleteAdminReview,
  fetchAdminLeads,
  fetchAdminReviews,
  signInWithGoogleForAdmin,
  signOutAdmin,
  updateAdminLead,
  updateAdminReviewStatus,
  type LeadRecord,
  type LeadStatus,
  type ReviewRecord,
  type User,
} from '../lib/firebase';
import {
  BackupAndToolsPanel,
  ContactsProfileEditor,
  FaqsEditor,
  HeroSectionsEditor,
  ProgramsEditor,
  ReviewsAndStoriesEditor,
  StylesEditor,
} from './AdminCmsEditors';

type StudioTab =
  | 'leads'
  | 'contacts'
  | 'hero'
  | 'programs'
  | 'styles'
  | 'stories'
  | 'faqs'
  | 'backup';

const CMS_TABS = new Set<StudioTab>(['contacts', 'hero', 'programs', 'styles', 'stories', 'faqs']);

const TAB_META: {
  id: StudioTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'leads', label: 'Leads Inbox', icon: Users },
  { id: 'contacts', label: 'Contacts & Club', icon: UserCog },
  { id: 'hero', label: 'Hero & Sections', icon: LayoutTemplate },
  { id: 'programs', label: 'Training Programs', icon: Dumbbell },
  { id: 'styles', label: 'Fighting Styles', icon: Swords },
  { id: 'stories', label: 'Reviews & Stories', icon: Star },
  { id: 'faqs', label: 'FAQs', icon: HelpCircle },
  { id: 'backup', label: 'Backup & Sync', icon: Database },
];

const SOURCE_LABELS: Record<string, string> = {
  entry_gate: 'Entry Phone Gate',
  ai_coach: 'AI Coach Qualified',
  contact_form: 'Contact Form',
  timetable_slot: 'Timetable Slot',
  program_card: 'Program Card',
};

export function CoachAdminModal({
  open,
  onClose,
  liveContent,
  cloudUser,
  isCloudAdmin,
  onContentSaved,
  onPublicDataUpdated,
}: {
  open: boolean;
  onClose: () => void;
  liveContent: SiteContentConfig;
  cloudUser: User | null;
  isCloudAdmin: boolean;
  onContentSaved: (updated: SiteContentConfig) => void;
  onPublicDataUpdated: () => void;
}) {
  const [activeTab, setActiveTab] = useState<StudioTab>('leads');
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [saveToast, setSaveToast] = useState('');
  const [savingCms, setSavingCms] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [confirmUnsavedClose, setConfirmUnsavedClose] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [todayVisitCount, setTodayVisitCount] = useState<number | null>(null);

  const [cmsBaseline, setCmsBaseline] = useState<SiteContentConfig>(liveContent);
  const [cmsDraft, setCmsDraft] = useState<SiteContentConfig>(liveContent);

  const [leadFilter, setLeadFilter] = useState<'all' | LeadStatus>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const isDirty = useMemo(
    () => JSON.stringify(cmsDraft) !== JSON.stringify(cmsBaseline),
    [cmsDraft, cmsBaseline]
  );

  const loadStudioData = useCallback(async () => {
    setLoading(true);
    setActionError('');
    try {
      const [boot, visits] = await Promise.all([
        fetchAdminBootstrap(),
        fetchTodayVisitCount().catch(() => null),
      ]);
      setTodayVisitCount(visits);
      let mergedLeads = boot.leads;
      let mergedReviews = boot.reviews;

      if (isCloudAdmin) {
        const [cloudLeads, cloudReviews] = await Promise.all([
          fetchAdminLeads().catch(() => []),
          fetchAdminReviews().catch(() => []),
        ]);
        const seenLeads = new Set(mergedLeads.map((l) => l.id));
        for (const cl of cloudLeads) {
          if (!seenLeads.has(cl.id)) mergedLeads = [...mergedLeads, cl];
        }
        const seenRev = new Set(mergedReviews.map((r) => r.id));
        for (const cr of cloudReviews) {
          if (!seenRev.has(cr.id)) mergedReviews = [...mergedReviews, cr];
        }
      }

      mergedLeads.sort((a, b) => b.createdAtMs - a.createdAtMs);
      mergedReviews.sort((a, b) => b.createdAtMs - a.createdAtMs);

      setLeads(mergedLeads);
      setReviews(mergedReviews);
      setCmsBaseline(boot.content);
      setCmsDraft(boot.content);

      const initialNotes: Record<string, string> = {};
      mergedLeads.forEach((item) => {
        initialNotes[item.id] = item.coachNotes || '';
      });
      setNotesDraft(initialNotes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load Admin Studio.';
      setActionError(msg);
    } finally {
      setLoading(false);
    }
  }, [isCloudAdmin]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setAuthChecking(true);
    setAuthError('');
    void fetchAdminAuthStatus()
      .then((status) => {
        if (cancelled) return;
        setAuthStatus(status);
        setAdminAuthenticated(status.authenticated);
      })
      .catch((err) => {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : 'Could not check admin sign-in.');
        }
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (open && adminAuthenticated) {
      setConfirmUnsavedClose(false);
      setSaveToast('');
      setActionError('');
      void loadStudioData();
    }
  }, [open, adminAuthenticated, loadStudioData]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter((l) => {
      if (leadFilter !== 'all' && l.status !== leadFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        (l.programInterest || '').toLowerCase().includes(q) ||
        (l.goal || '').toLowerCase().includes(q)
      );
    });
  }, [leads, leadFilter, leadSearch]);

  const newLeadsCount = useMemo(
    () => leads.filter((l) => l.status === 'new').length,
    [leads]
  );
  const pendingReviewsCount = useMemo(
    () => reviews.filter((r) => r.status === 'pending').length,
    [reviews]
  );

  if (!open) return null;

  const handlePasswordLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthSubmitting(true);
    setAuthError('');
    try {
      await loginAdminWithPassword(loginUsername.trim(), loginPassword);
      setLoginPassword('');
      setAdminAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setAuthSubmitting(true);
    setAuthError('');
    try {
      await loginWithFingerprintPasskey();
      setAdminAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Passkey sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  if (authChecking || !adminAuthenticated) {
    return (
      <div className="fixed inset-0 z-[105] flex items-center justify-center bg-[var(--bg-page)] px-4 text-[var(--text-main)]" role="dialog" aria-modal="true" aria-label="Admin sign in">
        <div className="gloss-panel w-full max-w-md rounded-2xl border-[var(--border-gold)] p-6 sm:p-8">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <div className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--accent)]">FINISHER PANDEY</div>
              <h2 className="mt-2 font-display text-2xl font-bold">Admin sign in</h2>
              <p className="mt-2 text-sm text-[var(--text-sub)]">Sign in to open the private coach control panel.</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close admin sign in" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-gold)]"><X className="h-4 w-4" /></button>
          </div>

          {authChecking ? (
            <div role="status" className="py-6 text-center text-sm text-[var(--text-sub)]">Checking sign-in…</div>
          ) : authStatus?.needsSetup ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-[var(--text-sub)]">
              Admin sign-in is not configured yet. The site owner needs to set the admin username and password in the hosting service’s private environment settings.
            </div>
          ) : (
            <form onSubmit={(event) => void handlePasswordLogin(event)} className="space-y-4">
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Username
                <input autoComplete="username" required value={loginUsername} onChange={(event) => setLoginUsername(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-sm text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none" />
              </label>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Password
                <input autoComplete="current-password" type="password" required value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-sm text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none" />
              </label>
              {authError && <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs text-red-300">{authError}</p>}
              <button type="submit" disabled={authSubmitting} className="gloss-gold-btn flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold disabled:opacity-60">
                <LockKeyhole className="h-4 w-4" />
                {authSubmitting ? 'Signing in…' : 'Sign in securely'}
              </button>
              {authStatus?.hasPasskeys && (
                <button type="button" disabled={authSubmitting} onClick={() => void handlePasskeyLogin()} className="gloss-panel flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[var(--text-main)] disabled:opacity-60">
                  <Fingerprint className="h-4 w-4" /> Sign in with passkey
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  const publishContent = async (target: SiteContentConfig): Promise<SiteContentConfig | null> => {
    setSavingCms(true);
    setActionError('');
    setSaveToast('');
    try {
      const saved = await saveAdminSiteContent(target);
      setCmsBaseline(saved);
      setCmsDraft(saved);
      onContentSaved(saved);
      onPublicDataUpdated();
      setConfirmUnsavedClose(false);
      setSaveToast('Live website updated! All changes are now published.');
      setTimeout(() => setSaveToast(''), 4500);
      return saved;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not publish website edits.');
      return null;
    } finally {
      setSavingCms(false);
    }
  };

  const handleSaveCms = async () => {
    await publishContent(cmsDraft);
  };

  const handleRequestClose = () => {
    if (isDirty) {
      setConfirmUnsavedClose(true);
      return;
    }
    onClose();
  };

  const handleLeadStatusChange = async (leadId: string, nextStatus: LeadStatus) => {
    setSavingId(leadId);
    setActionError('');
    try {
      const notes = notesDraft[leadId] ?? '';
      const results = await Promise.allSettled([
        updateServerLead(leadId, { status: nextStatus, coachNotes: notes }),
        isCloudAdmin
          ? updateAdminLead(leadId, { status: nextStatus, coachNotes: notes })
          : Promise.resolve(),
      ]);
      const srvRejected = results[0].status === 'rejected';
      const cloudRejected = isCloudAdmin && results[1].status === 'rejected';
      if (srvRejected && (!isCloudAdmin || cloudRejected)) {
        throw new Error('Could not update lead status.');
      }
      setLeads((prev) =>
        prev.map((l) =>
          l.id === leadId ? { ...l, status: nextStatus, coachNotes: notes } : l
        )
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update lead.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (lead: LeadRecord) => {
    setSavingId(lead.id);
    setActionError('');
    try {
      const nextNote = notesDraft[lead.id] ?? '';
      const results = await Promise.allSettled([
        updateServerLead(lead.id, { status: lead.status, coachNotes: nextNote }),
        isCloudAdmin
          ? updateAdminLead(lead.id, { status: lead.status, coachNotes: nextNote })
          : Promise.resolve(),
      ]);
      const srvRejected = results[0].status === 'rejected';
      const cloudRejected = isCloudAdmin && results[1].status === 'rejected';
      if (srvRejected && (!isCloudAdmin || cloudRejected)) {
        throw new Error('Could not save coach notes.');
      }
      setLeads((prev) =>
        prev.map((l) => (l.id === lead.id ? { ...l, coachNotes: nextNote } : l))
      );
      setSaveToast(`Saved coach note for ${lead.name}.`);
      setTimeout(() => setSaveToast(''), 2500);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save coach notes.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    setSavingId(leadId);
    setActionError('');
    try {
      const results = await Promise.allSettled([
        deleteServerLead(leadId),
        isCloudAdmin ? deleteAdminLead(leadId) : Promise.resolve(),
      ]);
      const srvRejected = results[0].status === 'rejected';
      const cloudRejected = isCloudAdmin && results[1].status === 'rejected';
      if (srvRejected && (!isCloudAdmin || cloudRejected)) {
        throw new Error('Could not delete lead.');
      }
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete lead.');
    } finally {
      setSavingId(null);
    }
  };

  const handleExportLeadsCsv = () => {
    const header = ['Name', 'Phone', 'Source', 'Status', 'Goal', 'Program', 'Batch', 'Notes', 'Created'];
    const escapeCell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = leads.map((l) => [
      l.name,
      l.phone,
      SOURCE_LABELS[l.source] || l.source,
      l.status,
      l.goal || '',
      l.programInterest || '',
      l.preferredBatch || '',
      l.coachNotes || l.aiSummary || l.message || '',
      new Date(l.createdAtMs).toLocaleString('en-IN'),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((c) => escapeCell(String(c))).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finisher-pandey-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReviewStatus = async (reviewId: string, status: 'published' | 'rejected') => {
    setSavingId(reviewId);
    setActionError('');
    try {
      const results = await Promise.allSettled([
        updateServerReviewStatus(reviewId, status),
        isCloudAdmin ? updateAdminReviewStatus(reviewId, status) : Promise.resolve(),
      ]);
      const srvRejected = results[0].status === 'rejected';
      const cloudRejected = isCloudAdmin && results[1].status === 'rejected';
      if (srvRejected && (!isCloudAdmin || cloudRejected)) {
        throw new Error('Could not update review.');
      }
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, status } : r)));
      onPublicDataUpdated();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update review.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setSavingId(reviewId);
    setActionError('');
    try {
      const results = await Promise.allSettled([
        deleteServerReview(reviewId),
        isCloudAdmin ? deleteAdminReview(reviewId) : Promise.resolve(),
      ]);
      const srvRejected = results[0].status === 'rejected';
      const cloudRejected = isCloudAdmin && results[1].status === 'rejected';
      if (srvRejected && (!isCloudAdmin || cloudRejected)) {
        throw new Error('Could not delete review.');
      }
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      onPublicDataUpdated();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete review.');
    } finally {
      setSavingId(null);
    }
  };

  const currentTabMeta = TAB_META.find((t) => t.id === activeTab) || TAB_META[0];
  const activeProfile = cmsDraft.profile || DEFAULT_SITE_CONTENT.profile;
  const showPublishFooter = CMS_TABS.has(activeTab);

  return (
    <div
      className="fixed inset-0 z-[105] flex flex-col bg-[var(--bg-page)] text-[var(--text-main)]"
      role="dialog"
      aria-modal="true"
      aria-label="Finisher Pandey Admin Studio"
    >
      {/* ====================================================================
          TOP BREADCRUMB BAR
         ==================================================================== */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-strong)] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Back to website"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--text-sub)] hover:border-[var(--border-gold)] hover:text-[var(--text-main)] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Site</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--accent)] truncate">
              <span>Admin Studio</span>
              <span aria-hidden="true">/</span>
              <span>{currentTabMeta.label}</span>
            </div>
            <div className="truncate font-display text-sm font-extrabold text-[var(--text-main)] sm:text-base">
              {activeProfile.academy} · Control Panel
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              clearAdminSession();
              setAdminAuthenticated(false);
              setAuthError('');
            }}
            className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-sub)] hover:border-[var(--border-gold)] hover:text-[var(--text-main)] whitespace-nowrap"
          >
            Sign out
          </button>
          {isDirty ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setCmsDraft(cmsBaseline);
                  setConfirmUnsavedClose(false);
                }}
                className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-sub)] hover:text-[var(--text-main)] whitespace-nowrap"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => void handleSaveCms()}
                disabled={savingCms}
                className="gloss-gold-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingCms ? 'Publishing...' : 'Publish Live Changes'}</span>
              </button>
            </>
          ) : (
            activeTab !== 'leads' && (
              <button
                type="button"
                onClick={() => void handleSaveCms()}
                disabled={savingCms}
                className="gloss-panel inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--border-gold)] whitespace-nowrap"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{savingCms ? 'Saving...' : 'Saved Live'}</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close Admin Studio"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--border-gold)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {confirmUnsavedClose && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-xs sm:px-6">
          <span className="font-semibold text-[var(--text-main)]">
            You have unsaved website changes. Publish them before closing?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingCms}
              onClick={async () => {
                const ok = await publishContent(cmsDraft);
                if (ok) onClose();
              }}
              className="gloss-gold-btn min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold"
            >
              {savingCms ? 'Publishing...' : 'Save & Close'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCmsDraft(cmsBaseline);
                setConfirmUnsavedClose(false);
                onClose();
              }}
              className="min-h-[34px] rounded-lg border border-red-500/40 px-3 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/10"
            >
              Discard &amp; Close
            </button>
            <button
              type="button"
              onClick={() => setConfirmUnsavedClose(false)}
              className="min-h-[34px] rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-sub)]"
            >
              Keep Editing
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          FULL-SCREEN ADMIN STUDIO (LEFT SIDEBAR ON DESKTOP + MOBILE TABS)
         ==================================================================== */}
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Desktop Left Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 lg:flex">
          <nav className="space-y-1" aria-label="Admin Studio sections">
            {TAB_META.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              let badge: string | number | null = null;
              if (item.id === 'leads') badge = newLeadsCount || leads.length;
              if (item.id === 'programs') badge = cmsDraft.programs.length;
              if (item.id === 'styles') badge = cmsDraft.fightingStyles.length;
              if (item.id === 'stories') badge = pendingReviewsCount || cmsDraft.stories.length;
              if (item.id === 'faqs') badge = cmsDraft.faqs.length;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'gloss-gold-btn !justify-between'
                      : 'text-[var(--text-sub)] hover:bg-black/5 hover:text-[var(--text-main)] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {badge !== null && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-[#0B0C10]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 text-xs space-y-1">
            <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase">
              Live Phone
            </div>
            <div className="font-mono font-semibold text-[var(--text-main)] tabular-nums">
              {activeProfile.phoneDisplay}
            </div>
            <div className="pt-1 text-[11px] text-[var(--text-muted)]">
              Schedule Section:{' '}
              <strong className="text-[var(--accent)]">
                {cmsDraft.sections.showSchedule ? 'Visible' : 'Hidden'}
              </strong>
            </div>
          </div>
        </aside>

        {/* Mobile Horizontal Tab Strip */}
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 lg:hidden">
          {TAB_META.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  active
                    ? 'gloss-gold-btn !min-h-[40px]'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-sub)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Workspace Viewport + Bottom Sticky Publish Bar */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-5xl space-y-6">
              {saveToast && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
                  <span>{saveToast}</span>
                  <button
                    type="button"
                    onClick={() => setSaveToast('')}
                    className="ml-3 underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {actionError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                  {actionError}
                </div>
              )}

              {/* TAB: LEADS INBOX */}
              {activeTab === 'leads' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                      <div className="text-[11px] text-[var(--text-muted)]">Total Leads</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
                        {leads.length}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                      <div className="text-[11px] text-[var(--text-muted)]">New Follow-Ups</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                        {newLeadsCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                      <div className="text-[11px] text-[var(--text-muted)]">Pending Reviews</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
                        {pendingReviewsCount}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                      <div className="text-[11px] text-[var(--text-muted)]">Batch Schedule</div>
                      <div className="mt-1 font-display text-lg font-bold text-[var(--accent)]">
                        {cmsDraft.sections.showSchedule ? 'Visible' : 'Hidden'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                      <div className="text-[11px] text-[var(--text-muted)]">Visitors Today</div>
                      <div className="mt-1 font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                        {todayVisitCount ?? '—'}
                      </div>
                    </div>
                  </div>

                  {/* Search + Filter Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          type="search"
                          value={leadSearch}
                          onChange={(e) => setLeadSearch(e.target.value)}
                          placeholder="Search name, phone or goal..."
                          className="min-h-[40px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] pr-3 pl-9 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1">
                        {(['all', 'new', 'contacted', 'enrolled', 'archived'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setLeadFilter(st)}
                              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                                leadFilter === st
                                  ? 'gloss-gold-btn !min-h-[34px]'
                                  : 'text-[var(--text-sub)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {leads.length > 0 && (
                        <button
                          type="button"
                          onClick={handleExportLeadsCsv}
                          className="gloss-panel inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--border-gold)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Export CSV</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void loadStudioData()}
                        disabled={loading}
                        className="gloss-panel inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--border-gold)] disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  {loading && leads.length === 0 ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="h-24 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]"
                        />
                      ))}
                    </div>
                  ) : filteredLeads.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-8 text-center text-sm text-[var(--text-muted)]">
                      No leads matching this filter yet. Visitors submitting the welcome phone box, AI
                      Coach summary, or Contact form appear here automatically.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredLeads.map((lead) => {
                        const cleanDigits = lead.phone.replace(/\D/g, '');
                        const waTarget =
                          cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                        return (
                          <div
                            key={lead.id}
                            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-base font-bold text-[var(--text-main)]">
                                    {lead.name}
                                  </span>
                                  <span className="font-mono text-xs text-[var(--accent)] tabular-nums">
                                    {lead.phone}
                                  </span>
                                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                                    · {SOURCE_LABELS[lead.source] || lead.source}
                                  </span>
                                </div>
                                <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                  {new Date(lead.createdAtMs).toLocaleString('en-IN')}
                                  {lead.programInterest ? ` · ${lead.programInterest}` : ''}
                                  {lead.preferredBatch ? ` · ${lead.preferredBatch}` : ''}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={`tel:${lead.phone}`}
                                  className="gloss-panel inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--text-main)]"
                                >
                                  <Phone className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  Call
                                </a>
                                {waTarget && (
                                  <a
                                    href={`https://wa.me/${waTarget}?text=${encodeURIComponent(
                                      `Hi ${lead.name}, this is Coach ${activeProfile.fullName} (${activeProfile.academy}) following up on your coaching inquiry.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="gloss-gold-btn inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    WhatsApp
                                  </a>
                                )}
                                <select
                                  aria-label={`Lead status for ${lead.name}`}
                                  value={lead.status}
                                  disabled={savingId === lead.id}
                                  onChange={(e) =>
                                    void handleLeadStatusChange(
                                      lead.id,
                                      e.target.value as LeadStatus
                                    )
                                  }
                                  className="min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 py-1 text-xs font-semibold text-[var(--text-main)]"
                                >
                                  <option value="new">New</option>
                                  <option value="contacted">Contacted</option>
                                  <option value="enrolled">Enrolled</option>
                                  <option value="archived">Archived</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteLead(lead.id)}
                                  disabled={savingId === lead.id}
                                  aria-label={`Delete lead ${lead.name}`}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-red-500/50 hover:text-red-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {(lead.goal ||
                              lead.experienceLevel ||
                              lead.message ||
                              lead.aiSummary) && (
                              <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-xs leading-relaxed text-[var(--text-sub)]">
                                {lead.goal && (
                                  <div>
                                    <strong className="text-[var(--text-main)]">Goal:</strong>{' '}
                                    {lead.goal}{' '}
                                    {lead.experienceLevel ? `(${lead.experienceLevel})` : ''}
                                  </div>
                                )}
                                {lead.aiSummary && <div className="mt-1">{lead.aiSummary}</div>}
                                {lead.message && !lead.aiSummary && <div>{lead.message}</div>}
                              </div>
                            )}

                            <div className="mt-3 flex gap-2">
                              <input
                                type="text"
                                maxLength={500}
                                value={notesDraft[lead.id] ?? ''}
                                onChange={(e) =>
                                  setNotesDraft((p) => ({ ...p, [lead.id]: e.target.value }))
                                }
                                placeholder="Add private follow-up note (pricing quoted, slot promised)..."
                                className="min-h-[40px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
                              />
                              <button
                                type="button"
                                onClick={() => void handleSaveNotes(lead)}
                                disabled={savingId === lead.id}
                                className="gloss-panel inline-flex min-h-[40px] items-center gap-1 rounded-lg px-3 text-xs font-semibold text-[var(--accent)] hover:border-[var(--border-gold)]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Save Note
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: CONTACTS & CLUB */}
              {activeTab === 'contacts' && (
                <ContactsProfileEditor draft={cmsDraft} onChange={setCmsDraft} />
              )}

              {/* TAB: HERO & SECTIONS */}
              {activeTab === 'hero' && (
                <HeroSectionsEditor draft={cmsDraft} onChange={setCmsDraft} />
              )}

              {/* TAB: TRAINING PROGRAMS */}
              {activeTab === 'programs' && (
                <ProgramsEditor draft={cmsDraft} onChange={setCmsDraft} />
              )}

              {/* TAB: FIGHTING STYLES */}
              {activeTab === 'styles' && (
                <StylesEditor draft={cmsDraft} onChange={setCmsDraft} />
              )}

              {/* TAB: REVIEWS & STORIES */}
              {activeTab === 'stories' && (
                <ReviewsAndStoriesEditor
                  draft={cmsDraft}
                  onChange={setCmsDraft}
                  reviews={reviews}
                  savingId={savingId}
                  onReviewStatus={(id, st) => void handleReviewStatus(id, st)}
                  onDeleteReview={(id) => void handleDeleteReview(id)}
                />
              )}

              {/* TAB: FAQs */}
              {activeTab === 'faqs' && <FaqsEditor draft={cmsDraft} onChange={setCmsDraft} />}

              {/* TAB: BACKUP & CLOUD SYNC */}
              {activeTab === 'backup' && (
                <BackupAndToolsPanel
                  draft={cmsDraft}
                  onImportDraft={async (imported) => {
                    const saved = await publishContent(imported);
                    if (!saved) {
                      throw new Error('Could not publish imported website backup.');
                    }
                  }}
                  onResetDefaults={async () => {
                    const saved = await publishContent(DEFAULT_SITE_CONTENT);
                    if (!saved) {
                      throw new Error('Could not reset to default content.');
                    }
                  }}
                  cloudUser={cloudUser}
                  onCloudSignIn={async () => {
                    await signInWithGoogleForAdmin();
                  }}
                  onCloudSignOut={async () => {
                    await signOutAdmin();
                  }}
                />
              )}
            </div>
          </main>

          {/* Sticky Bottom Save & Publish Bar for All CMS Tabs */}
          {showPublishFooter && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-strong)] px-4 py-3 sm:px-6">
              <div className="text-xs text-[var(--text-sub)]">
                {isDirty ? (
                  <span className="font-semibold text-[var(--accent)]">
                    Unsaved changes ready — click Save &amp; Publish Live to update the website.
                  </span>
                ) : (
                  <span>All changes are saved and live on your website.</span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isDirty && (
                  <button
                    type="button"
                    onClick={() => setCmsDraft(cmsBaseline)}
                    className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-sub)] hover:text-[var(--text-main)]"
                  >
                    Discard
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleSaveCms()}
                  disabled={savingCms}
                  className="gloss-gold-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {savingCms
                      ? 'Publishing Live...'
                      : isDirty
                      ? 'Save & Publish Live'
                      : 'Publish Live Again'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
