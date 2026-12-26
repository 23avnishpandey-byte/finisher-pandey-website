import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  Calendar,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Gauge,
  HeartPulse,
  HelpCircle,
  Instagram,
  Mail,
  MapPin,
  Maximize2,
  Menu,
  MessageCircle,
  Mic,
  Monitor,
  Moon,
  Pause,
  Phone,
  Play,
  Plus,
  Quote,
  Send,
  Shield,
  Sparkles,
  Star,
  Sun,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  COACH_PHOTOS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_WEEKLY_BATCHES,
  GALLERY_ITEMS,
  QUICK_AI_PROMPTS,
  TRAINING_CLIPS,
  type AthleteToolTab,
  type BatchFilter,
  type LegalDocType,
  type MemberStory,
  type NutritionGoal,
  type ProgramFilter,
  type QuizFormat,
  type QuizGoal,
  type QuizLevel,
  type SiteContentConfig,
  type StoryCategory,
  type ThemeMode,
} from './data/academyData';
import {
  auth,
  fetchActiveBatches,
  fetchPublishedReviews,
  onAuthStateChanged,
  submitLeadToFirestore,
  submitReviewToFirestore,
  signInWithGoogleForAdmin,
  verifyCoachAdminAccess,
  type BatchSlotRecord,
  type ReviewCategory,
  type ReviewRecord,
  type User,
} from './lib/firebase';
import {
  loginAdminWithGoogle,
  recordPublicVisit,
  fetchPublicSiteContent,
  fetchServerPublishedReviews,
  submitLeadToServer,
  submitReviewToServer,
} from './lib/adminApi';
const CoachAdminModal = lazy(() =>
  import('./components/CoachAdminModal').then((module) => ({ default: module.CoachAdminModal }))
);

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface AiQualification {
  goal: string;
  recommendedProgram: string;
  experienceLevel: string;
  preferredTiming: string;
  readyToSend: boolean;
  whatsappSummary: string;
}

function sanitizeInput(raw: string, maxLength: number): string {
  return raw
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .slice(0, maxLength);
}

// ============================================================================
// BESPOKE MONOGRAM LOGO & GLOSSY UI PRIMITIVES
// ============================================================================

function FinisherLogo({ size = 36 }: { size?: number }) {
  const [imgErr, setImgErr] = useState(false);

  if (imgErr) {
    return (
      <span
        style={{ width: size, height: size }}
        className="inline-flex shrink-0 items-center justify-center rounded-xl border border-[#E5BE7D]/50 bg-[#090A0F] font-display text-xs font-extrabold tracking-tight text-[#E5BE7D]"
        aria-hidden="true"
      >
        FP
      </span>
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5BE7D]/55 bg-[#FDF3E3] shadow-[0_4px_18px_rgba(220,38,38,0.28),inset_0_1px_0_rgba(255,255,255,0.4)]"
      aria-hidden="true"
    >
      <img
        src="/assets/optimized/finisher-danger-logo.webp"
        alt=""
        width={512}
        height={512}
        loading="eager"
        decoding="async"
        draggable={false}
        onError={() => setImgErr(true)}
        className="h-full w-full object-contain select-none"
      />
    </span>
  );
}

function PunchPreloader({ exiting }: { exiting: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Finisher Pandey"
      className={`fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-[#040507] transition-all duration-300 ${
        exiting ? 'pointer-events-none scale-[1.06] opacity-0' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(220,38,38,0.22) 0%, rgba(229,190,125,0.1) 28%, rgba(4,5,7,0.98) 70%)',
        }}
      />

      <div className="anim-punch-shake relative flex h-full w-full max-w-4xl flex-col items-center justify-center px-6 text-center">
        <div
          aria-hidden="true"
          className="anim-punch-flash pointer-events-none absolute h-80 w-80 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,242,208,0.68) 0%, rgba(239,68,68,0.42) 38%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="anim-punch-ring pointer-events-none absolute h-52 w-52 rounded-full border-2 border-[#E5BE7D] shadow-[0_0_48px_rgba(239,68,68,0.75)]"
        />

        <div
          aria-hidden="true"
          className="anim-punch-fist pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
        >
          <img
            src="/assets/optimized/punch-impact.webp"
            alt=""
            width={960}
            height={540}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="w-[min(92vw,760px)] max-w-none object-contain mix-blend-screen brightness-110 contrast-110 select-none"
          />
        </div>

        <div className="anim-punch-slam relative z-10 flex flex-col items-center">
          <FinisherLogo size={108} />
          <h2 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-[#F6F4EF] drop-shadow-[0_10px_30px_rgba(0,0,0,0.95)] sm:text-7xl">
            FINISHER <span className="gloss-text-gradient">PANDEY</span>
          </h2>
        </div>

        <div className="anim-punch-sub relative z-10 mt-3 flex flex-col items-center">
          <div className="font-mono text-[11px] font-semibold tracking-[0.26em] text-[#E5BE7D] uppercase sm:text-xs">
            Paradise Fight Club · Nashik
          </div>
          <div className="mt-1.5 text-xs font-medium text-[#D4D6DE]">
            12+ Yrs · Pro MMA (3–1) · BJJ Brown Belt
          </div>
          <div className="mt-6 h-[3px] w-56 overflow-hidden rounded-full bg-white/10">
            <div className="anim-punch-bar h-full w-full rounded-full bg-gradient-to-r from-[#DC2626] via-[#E5BE7D] to-[#FFF4D9]" />
          </div>
        </div>
      </div>
    </div>
  );
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function renderChatText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={pIdx} className="font-semibold text-[var(--accent)]">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  className?: string;
}

function MagneticButton({
  children,
  variant = 'primary',
  className = '',
  onClick,
  type = 'button',
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const reducedMotion = usePrefersReducedMotion();

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: relX * 0.2, y: relY * 0.2 });
  };

  const handleMouseLeave = () => setOffset({ x: 0, y: 0 });

  const baseStyles =
    variant === 'primary'
      ? 'gloss-gold-btn font-semibold'
      : 'gloss-panel text-[var(--text-main)] hover:border-[var(--border-gold)] font-medium';

  return (
    <button
      ref={btnRef}
      type={type}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 ? 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
      }}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5BE7D] ${baseStyles} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

function TiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      data-cursor="card"
      className={`gloss-panel relative overflow-hidden rounded-2xl transition-[transform,border-color] duration-200 hover:-translate-y-1 hover:border-[var(--border-gold)] ${className}`}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          obs.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' }
    );
    obs.observe(el);

    const safety = setTimeout(() => setShown(true), 650);
    return () => {
      obs.disconnect();
      clearTimeout(safety);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionProperty: 'opacity, transform',
        transitionDuration: '440ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      className={`${
        shown || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      } ${className}`}
    >
      {children}
    </div>
  );
}

function AnimatedCounter({
  end,
  suffix = '',
  duration = 900,
}: {
  end: number;
  suffix?: string;
  duration?: number;
}) {
  const [val, setVal] = useState(end);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      setVal(end);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          setVal(0);
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(Math.round(eased * end));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [end, duration, reducedMotion]);

  return (
    <span ref={ref} className="font-mono tabular-nums">
      {val}
      {suffix}
    </span>
  );
}

function CoachPhoto({
  src,
  alt,
  className = '',
  fallbackTitle,
  nightEffect = true,
  loading = 'lazy',
  fetchPriority = 'auto',
  width = 720,
  height = 960,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
  nightEffect?: boolean;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  width?: number;
  height?: number;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#181B24] via-[#101218] to-[#211B13] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shield className="mb-3 h-8 w-8 text-[#E5BE7D]" />
        <span className="font-display text-lg font-bold text-[#F6F4EF]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`select-none ${className} ${
          nightEffect ? 'brightness-[0.9] contrast-[1.09] saturate-[0.88]' : ''
        }`}
      />
      {nightEffect && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/75 via-transparent to-[#E5BE7D]/[0.12]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_0_60px_rgba(7,8,12,0.72)]"
          />
        </>
      )}
    </div>
  );
}

function ThemeToggle({
  mode,
  onChange,
  compact = false,
}: {
  mode: ThemeMode;
  onChange: (m: ThemeMode) => void;
  compact?: boolean;
}) {
  const options: { id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'dark', label: 'Dark', icon: Moon },
      { id: 'light', label: 'Light', icon: Sun },
      { id: 'auto', label: 'Auto', icon: Monitor },
    ];

  return (
    <div
      role="group"
      aria-label="Theme appearance"
      className="gloss-panel inline-flex items-center rounded-xl p-1"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            title={`${opt.label} theme`}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
              active
                ? 'gloss-gold-btn !min-h-[34px] !shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {!compact && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

function mapReviewRecordToStory(rec: ReviewRecord): MemberStory {
  const categoryMap: Record<ReviewCategory, Exclude<StoryCategory, 'All'>> = {
    'Fat Loss': 'Fat Loss & Nutrition',
    'MMA & BJJ': 'MMA & BJJ',
    'Self-Defense': '1-on-1 & Kids',
    'Kids Batch': '1-on-1 & Kids',
    'Strength & Conditioning': '1-on-1 & Kids',
  };
  return {
    id: rec.id,
    name: rec.name,
    role: rec.role,
    category: categoryMap[rec.category] || '1-on-1 & Kids',
    program: rec.category,
    duration: rec.duration,
    rating: rec.rating,
    beforeState: rec.beforeStat,
    outcome: rec.outcomeStat,
    quote: rec.quote,
    statusTag:
      rec.status === 'published'
        ? 'Verified Member Review'
        : 'Submitted · Pending Coach Approval',
  };
}

// ============================================================================
// MAIN APPLICATION — FINISHER PANDEY (FIREBASE + ADMIN + TIMETABLE + AI QUALIFIER)
// ============================================================================

export default function App() {
  const reducedMotion = usePrefersReducedMotion();

  // Punch Preloader State (2.08s punch slam intro, zero Skip button)
  const [showPreloader, setShowPreloader] = useState<boolean>(() => {
    try {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return true;
    }
  });
  const [preloaderExiting, setPreloaderExiting] = useState(false);

  useEffect(() => {
    if (!showPreloader) return;
    if (reducedMotion) {
      setShowPreloader(false);
      return;
    }
    const exitTimer = setTimeout(() => setPreloaderExiting(true), 1780);
    const hideTimer = setTimeout(() => setShowPreloader(false), 2080);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(hideTimer);
    };
  }, [showPreloader, reducedMotion]);

  // Firebase Auth Gate for Coach Admin Portal
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isCoachAdmin, setIsCoachAdmin] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminEntryMessage, setAdminEntryMessage] = useState('');
  const [adminEntryBusy, setAdminEntryBusy] = useState(false);
  const [coachWelcomeVisible, setCoachWelcomeVisible] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const ok = await verifyCoachAdminAccess(user);
        setIsCoachAdmin(ok);
        setCoachWelcomeVisible(ok);
      } else {
        setIsCoachAdmin(false);
        setCoachWelcomeVisible(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!adminEntryMessage) return;
    const timer = window.setTimeout(() => setAdminEntryMessage(''), 5000);
    return () => window.clearTimeout(timer);
  }, [adminEntryMessage]);

  const openCoachAdmin = async () => {
    if (adminEntryBusy) return;
    setAdminEntryBusy(true);
    setAdminEntryMessage('');
    try {
      const user = authUser?.email?.toLowerCase() === '23avnishpandey@gmail.com'
        ? authUser
        : await signInWithGoogleForAdmin();
      if (!(await verifyCoachAdminAccess(user))) {
        setAdminEntryMessage('Admin access is only available to Avinash Pandey’s verified Google account.');
        return;
      }
      await loginAdminWithGoogle(await user.getIdToken());
      setIsCoachAdmin(true);
      setCoachWelcomeVisible(false);
      setAdminModalOpen(true);
    } catch (error) {
      setAdminEntryMessage(error instanceof Error ? error.message : 'Google sign-in could not be completed.');
    } finally {
      setAdminEntryBusy(false);
    }
  };

  // Theme State (Dark / Light / Auto)
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('fp_theme_mode');
      if (saved === 'dark' || saved === 'light' || saved === 'auto') return saved;
    } catch {
      // Ignore
    }
    return 'dark';
  });

  useEffect(() => {
    const applyTheme = (mode: ThemeMode) => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = mode === 'dark' || (mode === 'auto' && prefersDark);
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      root.classList.add(isDark ? 'dark' : 'light');
    };

    applyTheme(themeMode);
    try {
      localStorage.setItem('fp_theme_mode', themeMode);
    } catch {
      // Ignore
    }

    if (themeMode !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('auto');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themeMode]);

  useEffect(() => {
    try {
      const host = window.location.hostname;
      if (host.endsWith('.run.app') || host === 'localhost' || host === '127.0.0.1') {
        return;
      }
      const liveUrl = window.location.origin + window.location.pathname;
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical && liveUrl.startsWith('http')) canonical.setAttribute('href', liveUrl);
      const ogUrl = document.querySelector('meta[property="og:url"]');
      if (ogUrl && liveUrl.startsWith('http')) ogUrl.setAttribute('content', liveUrl);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    void recordPublicVisit();
  }, []);

  // Entry Phone Number Modal State
  const [savedVisitorPhone, setSavedVisitorPhone] = useState<string>(() => {
    try {
      return localStorage.getItem('fp_visitor_phone') || '';
    } catch {
      return '';
    }
  });
  const [savedVisitorName, setSavedVisitorName] = useState<string>(() => {
    try {
      return localStorage.getItem('fp_visitor_name') || '';
    } catch {
      return '';
    }
  });
  const [entryModalOpen, setEntryModalOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('fp_visitor_phone') && !sessionStorage.getItem('fp_entry_skipped');
    } catch {
      return true;
    }
  });
  const [entryName, setEntryName] = useState('');
  const [entryPhone, setEntryPhone] = useState('');
  const [entryError, setEntryError] = useState('');

  // Gemini AI Coach + Auto-Qualification State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [aiQualification, setAiQualification] = useState<AiQualification | null>(null);
  const [suggestedChips, setSuggestedChips] = useState<string[]>(QUICK_AI_PROMPTS);
  const [inlineQualPhone, setInlineQualPhone] = useState('');
  const [qualSavedMsg, setQualSavedMsg] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
        text: "Namaste! I’m here to help you choose the right training plan at Paradise Fight Club. Tell me your goal—MMA, BJJ, fitness, fat loss, self-defence, or 1-to-1 coaching—and I’ll ask a couple of quick questions.",
    },
  ]);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatLoading, chatOpen, aiQualification]);

  // Content & Copy Protection (allow form inputs)
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const onContextMenu = (e: MouseEvent) => {
      if (!isEditableTarget(e.target)) e.preventDefault();
    };
    const onCopyOrCut = (e: ClipboardEvent) => {
      if (!isEditableTarget(e.target)) e.preventDefault();
    };
    const onDragStart = (e: DragEvent) => {
      if (!isEditableTarget(e.target)) e.preventDefault();
    };
    const onProtectKeys = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 's', 'u', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('copy', onCopyOrCut);
    document.addEventListener('cut', onCopyOrCut);
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('keydown', onProtectKeys);

    return () => {
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('copy', onCopyOrCut);
      document.removeEventListener('cut', onCopyOrCut);
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('keydown', onProtectKeys);
    };
  }, []);

  // Live CMS Content State (Editable from Coach Admin Studio)
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const activeProfile = siteContent.profile;
  const activeHero = siteContent.hero;
  const activeKpis = siteContent.kpis;
  const activeAbout = siteContent.about;
  const activeSections = siteContent.sections;
  const activeStyles =
    siteContent.fightingStyles.length > 0
      ? siteContent.fightingStyles
      : DEFAULT_SITE_CONTENT.fightingStyles;
  const activePrograms =
    siteContent.programs.length > 0 ? siteContent.programs : DEFAULT_SITE_CONTENT.programs;
  const activeFaqs = siteContent.faqs;
  const activeStories = siteContent.stories;

  useEffect(() => {
    document.title = `${activeProfile.brandName} – ${activeProfile.academy} (${activeProfile.city}) | MMA, BJJ & Nutrition`;
  }, [activeProfile.brandName, activeProfile.academy, activeProfile.city]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedStyleId, setSelectedStyleId] = useState<string>(
    DEFAULT_SITE_CONTENT.fightingStyles[0].id
  );
  const [programFilter, setProgramFilter] = useState<ProgramFilter>('All');
  const [coachingStylePickerOpen, setCoachingStylePickerOpen] = useState(false);
  const [selectedCoachingStyles, setSelectedCoachingStyles] = useState<string[]>([]);
  const [batchFilter, setBatchFilter] = useState<BatchFilter>('All');
  const [lightboxImage, setLightboxImage] = useState<(typeof GALLERY_ITEMS)[number] | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType>(null);

  // Live Server CMS + Batches + Published Reviews
  const [liveBatches, setLiveBatches] = useState<BatchSlotRecord[]>(DEFAULT_WEEKLY_BATCHES);
  const [serverReviews, setServerReviews] = useState<MemberStory[]>([]);
  const [cloudReviews, setCloudReviews] = useState<MemberStory[]>([]);
  const [localPendingReviews, setLocalPendingReviews] = useState<MemberStory[]>(() => {
    try {
      const saved = localStorage.getItem('fp_custom_member_reviews');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const refreshPublicFirestoreData = useCallback(async () => {
    const [cmsData, srvReviews, batches, fsReviews] = await Promise.all([
      fetchPublicSiteContent(),
      fetchServerPublishedReviews(),
      fetchActiveBatches(),
      fetchPublishedReviews(),
    ]);
    if (cmsData) {
      setSiteContent(cmsData);
      if (batches.length === 0 && cmsData.batches.length > 0) {
        setLiveBatches(cmsData.batches);
      }
    }
    if (batches.length > 0) {
      setLiveBatches(batches);
    } else if (!cmsData || cmsData.batches.length === 0) {
      setLiveBatches(DEFAULT_WEEKLY_BATCHES);
    }
    setServerReviews(srvReviews.map(mapReviewRecordToStory));
    if (fsReviews.length > 0) {
      setCloudReviews(fsReviews.map(mapReviewRecordToStory));
    } else {
      setCloudReviews([]);
    }
  }, []);

  useEffect(() => {
    void refreshPublicFirestoreData();
  }, [refreshPublicFirestoreData]);

  // Testimonials & Success Stories Carousel State
  const [storyFilter, setStoryFilter] = useState<StoryCategory>('All');
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewToast, setReviewToast] = useState('');
  const [reviewForm, setReviewForm] = useState({
    name: '',
    role: 'Member · Nashik',
    category: 'Fat Loss' as ReviewCategory,
    duration: '12 Weeks',
    rating: 5,
    beforeState: '',
    outcome: '',
    quote: '',
  });
  const touchStartXRef = useRef<number | null>(null);
  const galleryTouchStartXRef = useRef<number | null>(null);

  const handlePrevGallery = () => {
    setActiveGalleryIdx((prev) => (prev - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
  };

  const handleNextGallery = () => {
    setActiveGalleryIdx((prev) => (prev + 1) % GALLERY_ITEMS.length);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImage(null);
        setActiveLegalDoc(null);
        setMobileMenuOpen(false);
        setChatOpen(false);
        setReviewModalOpen(false);
        setAdminModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allStories = useMemo(() => {
    const seenIds = new Set<string>();
    const seenSigs = new Set<string>();
    const combined: MemberStory[] = [];
    for (const st of [...serverReviews, ...cloudReviews, ...localPendingReviews, ...activeStories]) {
      const sig = `${st.name.trim().toLowerCase()}::${st.quote.trim().toLowerCase()}`;
      if (!seenIds.has(st.id) && !seenSigs.has(sig)) {
        seenIds.add(st.id);
        seenSigs.add(sig);
        combined.push(st);
      }
    }
    return combined;
  }, [serverReviews, cloudReviews, localPendingReviews, activeStories]);

  const visibleStories = useMemo(() => {
    if (storyFilter === 'All') return allStories;
    return allStories.filter((s) => s.category === storyFilter);
  }, [allStories, storyFilter]);

  useEffect(() => {
    setActiveStoryIdx(0);
  }, [storyFilter]);

  useEffect(() => {
    if (reducedMotion || carouselPaused || visibleStories.length <= 1) return;
    const timer = setInterval(() => {
      setActiveStoryIdx((prev) => (prev + 1) % visibleStories.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [reducedMotion, carouselPaused, visibleStories.length]);

  const safeStoryIdx =
    visibleStories.length > 0 ? Math.min(activeStoryIdx, visibleStories.length - 1) : 0;

  const handlePrevStory = () => {
    if (visibleStories.length <= 1) return;
    setActiveStoryIdx((prev) => (prev - 1 + visibleStories.length) % visibleStories.length);
  };

  const handleNextStory = () => {
    if (visibleStories.length <= 1) return;
    setActiveStoryIdx((prev) => (prev + 1) % visibleStories.length);
  };

  const handleAddMemberReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeInput(reviewForm.name, 60).trim();
    const cleanQuote = sanitizeInput(reviewForm.quote, 360).trim();
    const cleanOutcome = sanitizeInput(reviewForm.outcome, 80).trim();
    const cleanBefore = sanitizeInput(reviewForm.beforeState, 80).trim();
    const cleanRole = sanitizeInput(reviewForm.role, 80).trim() || 'Member · Nashik';
    const cleanDuration = sanitizeInput(reviewForm.duration, 40).trim() || 'Active Member';

    if (cleanName.length < 2) {
      setReviewError('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanQuote.length < 15) {
      setReviewError('Please share at least a short sentence about your training experience.');
      return;
    }

    setReviewSubmitting(true);
    setReviewError('');
    try {
      const sharedId = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const reviewPayload = {
        id: sharedId,
        name: cleanName,
        role: cleanRole,
        category: reviewForm.category,
        duration: cleanDuration,
        beforeStat: cleanBefore || 'Started training at Paradise Fight Club',
        outcomeStat: cleanOutcome || 'Consistent strength, skill & stamina progress',
        quote: cleanQuote,
        rating: reviewForm.rating,
      };

      const [serverSaved, cloudSaved] = await Promise.all([
        submitReviewToServer(reviewPayload),
        submitReviewToFirestore({
          ...reviewPayload,
          publishImmediately: isCoachAdmin,
        }).catch(() => null),
      ]);

      const saved = serverSaved || cloudSaved;
      if (!saved) {
        throw new Error('Could not save review right now.');
      }

      const mapped = mapReviewRecordToStory(saved);
      if (saved.status === 'published') {
        await refreshPublicFirestoreData();
        setReviewToast('Review published live to Paradise Fight Club!');
      } else {
        const nextLocal = [mapped, ...localPendingReviews];
        setLocalPendingReviews(nextLocal);
        try {
          localStorage.setItem('fp_custom_member_reviews', JSON.stringify(nextLocal));
        } catch {
          // Ignore
        }
        setReviewToast('Review submitted for Coach approval & previewing now.');
      }

      setStoryFilter('All');
      setActiveStoryIdx(0);
      setReviewModalOpen(false);
      setReviewForm({
        name: '',
        role: 'Member · Nashik',
        category: 'Fat Loss',
        duration: '12 Weeks',
        rating: 5,
        beforeState: '',
        outcome: '',
        quote: '',
      });
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Could not save review right now.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const selectedStyle = useMemo(
    () => activeStyles.find((s) => s.id === selectedStyleId) || activeStyles[0],
    [activeStyles, selectedStyleId]
  );

  const visiblePrograms = useMemo(() => {
    if (programFilter === 'All') return activePrograms;
    return activePrograms.filter((p) => p.filterGroup === programFilter);
  }, [activePrograms, programFilter]);

  const visibleBatches = useMemo(() => {
    if (batchFilter === 'All') return liveBatches;
    if (batchFilter === 'Morning') {
      return liveBatches.filter((b) => b.timeSlot.toUpperCase().includes('AM') && !b.styleTag.includes('Private'));
    }
    if (batchFilter === 'Evening') {
      return liveBatches.filter((b) => b.timeSlot.toUpperCase().includes('PM') && !b.styleTag.includes('Kids'));
    }
    return liveBatches.filter(
      (b) => b.styleTag.includes('Kids') || b.styleTag.includes('Private') || b.title.includes('Self-Defense')
    );
  }, [liveBatches, batchFilter]);

  const [nutGoal, setNutGoal] = useState<NutritionGoal>('weight-loss');
  const [bodyWeight, setBodyWeight] = useState<number>(78);
  const [workoutDays, setWorkoutDays] = useState<number>(4);

  // BJJ & Combat Video Highlights State
  const [activeClipId, setActiveClipId] = useState<string>(TRAINING_CLIPS[0].id);
  const [clipPlaying, setClipPlaying] = useState<boolean>(false);
  const [clipMuted, setClipMuted] = useState<boolean>(true);
  const [clipSlowMo, setClipSlowMo] = useState<boolean>(false);
  const highlightVideoRef = useRef<HTMLVideoElement>(null);
  const clipGalleryRef = useRef<HTMLDivElement>(null);

  const activeClip = useMemo(
    () => TRAINING_CLIPS.find((c) => c.id === activeClipId) || TRAINING_CLIPS[0],
    [activeClipId]
  );

  useEffect(() => {
    const vid = highlightVideoRef.current;
    if (!vid) return;
    vid.playbackRate = clipSlowMo ? 0.5 : 1;
  }, [clipSlowMo, activeClipId]);

  const handleSelectClip = (clipId: string) => {
    setActiveClipId(clipId);
    setClipPlaying(true);
    requestAnimationFrame(() => {
      const vid = highlightVideoRef.current;
      if (vid) {
        vid.currentTime = 0;
        vid.playbackRate = clipSlowMo ? 0.5 : 1;
        vid.play().catch(() => {
          setClipPlaying(false);
        });
      }
    });
  };

  const handleToggleClipPlay = () => {
    const vid = highlightVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.playbackRate = clipSlowMo ? 0.5 : 1;
      vid.play().then(() => setClipPlaying(true)).catch(() => setClipPlaying(false));
    } else {
      vid.pause();
      setClipPlaying(false);
    }
  };

  // Multi-Tab Smart Athlete Tools State
  const [athleteTab, setAthleteTab] = useState<AthleteToolTab>('macros');
  const [quizGoal, setQuizGoal] = useState<QuizGoal>('fat-loss');
  const [quizLevel, setQuizLevel] = useState<QuizLevel>('beginner');
  const [quizFormat, setQuizFormat] = useState<QuizFormat>('one-on-one');
  const [liftWeight, setLiftWeight] = useState<number>(60);
  const [liftReps, setLiftReps] = useState<number>(8);

  const oneRepMaxGuide = useMemo(() => {
    const est1RM = liftReps === 1 ? liftWeight : Math.round(liftWeight * (1 + liftReps / 30));
    return {
      oneRM: est1RM,
      strength85: Math.round(est1RM * 0.85),
      hypertrophy75: Math.round(est1RM * 0.75),
      endurance60: Math.round(est1RM * 0.6),
    };
  }, [liftWeight, liftReps]);

  const matchedProgram = useMemo(() => {
    if (quizGoal === 'kids') {
      return {
        program: 'Kids Martial Arts Batch',
        cadence: 'Tue/Thu/Sat · 5:00 PM – 6:00 PM',
        checklist: 'Comfortable athletic t-shirt, water bottle & trimmed nails for safe mat tumbling',
        why: 'Structured anti-bullying confidence, boxing coordination & safe BJJ tumbling for juniors.',
      };
    }
    if (quizFormat === 'diet-only' || quizGoal === 'fat-loss') {
      return {
        program:
          quizFormat === 'one-on-one' ? '1-on-1 Personal Coaching' : 'Fat Loss & Nutrition Plans',
        cadence: quizLevel === 'beginner' ? '3–4 Sessions / Week + Daily Steps' : '4–5 Sessions / Week',
        checklist: 'Clean gym shoes, water bottle & readiness for custom Indian home-meal tracking',
        why: 'Combines OPD Certified Nutritionist targets with metabolic weight training for steady waist loss.',
      };
    }
    if (quizGoal === 'self-defense') {
      return {
        program: 'Self-Defense Training',
        cadence: '3–4 Sessions / Week',
        checklist: 'Athletic wear, grip socks or barefoot on mats & mouthguard after week 2',
        why: 'Focuses on practical wrist-grab escapes, clinch control & distance awareness.',
      };
    }
    if (quizGoal === 'fight-prep') {
      return {
        program: 'Pro / Amateur Fight Prep',
        cadence: '5–6 Camp Sessions / Week',
        checklist: 'Hand wraps, 14–16oz gloves, shin guards, rashguard & mouthguard',
        why: `Built directly around ${activeProfile.fullName}’s 3–1 Pro MMA fight-camp methodology.`,
      };
    }
    return {
      program:
        quizFormat === 'one-on-one' ? '1-on-1 Personal Coaching' : 'Group MMA & BJJ Classes',
      cadence: quizLevel === 'athlete' ? '5 Sessions / Week' : 'Mon/Wed/Fri · 6:30 PM – 8:00 PM',
      checklist: 'Rashguard or fitted tee, shorts without pockets, towel & hydration bottle',
      why: 'Learn BJJ Brown Belt grappling (Gi & No-Gi), wrestling defense & crisp striking together.',
    };
  }, [quizGoal, quizLevel, quizFormat]);

  const nutritionGuide = useMemo(() => {
    const baseMaintenance = Math.round(bodyWeight * 30.5 + workoutDays * 85);
    const hydrationLiters = (bodyWeight * 0.04 + workoutDays * 0.08).toFixed(1);
    if (nutGoal === 'weight-loss') {
      return {
        title: 'Fat Loss & Waist Reduction Plan',
        calories: Math.max(1500, baseMaintenance - 450),
        protein: Math.round(bodyWeight * 2.0),
        hydration: hydrationLiters,
        summary: 'Clean calorie deficit paired with high protein so you lose fat, not strength.',
        workoutMix: `${workoutDays}× Weight Training + Conditioning · Daily Step Habit`,
        interestLabel: 'Fat Loss & Nutrition Plans',
      };
    }
    if (nutGoal === 'muscle-gain') {
      return {
        title: 'Lean Muscle & Strength Gain',
        calories: baseMaintenance + 300,
        protein: Math.round(bodyWeight * 2.1),
        hydration: hydrationLiters,
        summary: 'Controlled surplus supporting steady strength progression and muscle fullness.',
        workoutMix: `${workoutDays}× Progressive Weight Training · Recovery Focus`,
        interestLabel: '1-on-1 Personal Coaching',
      };
    }
    if (nutGoal === 'recomp') {
      return {
        title: 'Body Recomposition (Lose Fat + Build Muscle)',
        calories: baseMaintenance - 150,
        protein: Math.round(bodyWeight * 2.2),
        hydration: hydrationLiters,
        summary: 'Simultaneous fat reduction and lean muscle tone through precision protein timing.',
        workoutMix: `${workoutDays}× Hybrid Weights & Combat Conditioning`,
        interestLabel: 'Fat Loss & Nutrition Plans',
      };
    }
    return {
      title: 'MMA & BJJ Conditioning Fuel',
      calories: baseMaintenance + 100,
      protein: Math.round(bodyWeight * 2.0),
      hydration: hydrationLiters,
      summary: 'Sustained carbohydrate and electrolyte timing for high-output mat & cage sessions.',
      workoutMix: `${workoutDays}× MMA / BJJ Sessions + Mobility & Strength`,
      interestLabel: 'Group MMA & BJJ Classes',
    };
  }, [nutGoal, bodyWeight, workoutDays]);

  const [contactForm, setContactForm] = useState({
    name: savedVisitorName,
    phone: savedVisitorPhone,
    topic: '1-on-1 Personal Coaching',
    preferredBatch: '',
    message: '',
  });
  const [contactErrors, setContactErrors] = useState<{ name?: string; phone?: string }>({});
  const [contactSent, setContactSent] = useState(false);
  const [contactSaving, setContactSaving] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const buildWhatsAppLink = (customMessage?: string) => {
    const cleanName = sanitizeInput(contactForm.name || savedVisitorName, 80).trim();
    const cleanPhone = sanitizeInput(contactForm.phone || savedVisitorPhone, 20).trim();
    const cleanMsg = sanitizeInput(contactForm.message, 500).trim();
    const text =
      customMessage ||
      [
        `Hello ${activeProfile.fullName} (${activeProfile.brandName} · ${activeProfile.academy}, ${activeProfile.city}),`,
        `Name: ${cleanName || 'Visitor'}`,
        `Phone: ${cleanPhone || 'Not shared yet'}`,
        `Inquiry: ${contactForm.topic}`,
        contactForm.preferredBatch ? `Preferred Timing: ${contactForm.preferredBatch}` : '',
        `Message: ${cleanMsg || 'Please share pricing and coaching details.'}`,
      ]
        .filter(Boolean)
        .join('\n');
    return `https://wa.me/${activeProfile.whatsappRaw}?text=${encodeURIComponent(text)}`;
  };

  const handleEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = sanitizeInput(entryPhone, 20).trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      setEntryError('Please enter a valid 10–15 digit phone / WhatsApp number.');
      return;
    }
    const cleanName = sanitizeInput(entryName, 80).trim();
    setSavedVisitorPhone(cleanPhone);
    if (cleanName) setSavedVisitorName(cleanName);
    setContactForm((prev) => ({
      ...prev,
      phone: cleanPhone,
      name: cleanName || prev.name,
    }));
    try {
      localStorage.setItem('fp_visitor_phone', cleanPhone);
      if (cleanName) localStorage.setItem('fp_visitor_name', cleanName);
    } catch {
      // Ignore
    }
    const leadPayload = {
      id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName || 'Website Visitor',
      phone: cleanPhone,
      source: 'entry_gate' as const,
      message: 'Entered phone number via welcome gate for callback & fee details.',
    };
    void submitLeadToServer(leadPayload);
    void submitLeadToFirestore(leadPayload).catch((err) => {
      console.warn('Background entry lead sync warning:', err);
    });

    setEntryError('');
    setEntryModalOpen(false);
  };

  const handleSkipEntry = () => {
    try {
      sessionStorage.setItem('fp_entry_skipped', '1');
    } catch {
      // Ignore
    }
    setEntryModalOpen(false);
  };

  const handleSendChat = async (overrideText?: string) => {
    const textToSend = sanitizeInput(overrideText ?? chatInput, 800).trim();
    if (!textToSend || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: textToSend,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setChatInput('');
    setChatError(null);
    setQualSavedMsg('');
    setChatLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: textToSend,
          visitorName: savedVisitorName,
          visitorPhone: savedVisitorPhone,
          history: chatMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        qualification?: AiQualification | null;
        suggestedNextChips?: string[];
        error?: string;
      };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach AI Coach right now.');
      }

      setChatMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: data.reply as string },
      ]);
      if (data.qualification) {
        setAiQualification(data.qualification);
      }
      if (Array.isArray(data.suggestedNextChips) && data.suggestedNextChips.length > 0) {
        setSuggestedChips(data.suggestedNextChips);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setChatError(`Request timed out. Please retry or message Coach ${activeProfile.fullName} on WhatsApp.`);
      } else {
        setChatError(
          err instanceof Error
            ? err.message
            : 'AI Coach is temporarily unavailable. Please message on WhatsApp.'
        );
      }
    } finally {
      clearTimeout(timer);
      setChatLoading(false);
    }
  };

  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const handleToggleVoiceRecord = () => {
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      setChatError('Voice input is not supported in this browser. Please type your message below.');
      return;
    }
    if (isRecordingVoice) {
      setIsRecordingVoice(false);
      return;
    }
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsRecordingVoice(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setChatInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setIsRecordingVoice(false);
    };
    recognition.onerror = () => setIsRecordingVoice(false);
    recognition.onend = () => setIsRecordingVoice(false);
    recognition.start();
  };

  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [trialProgramTitle, setTrialProgramTitle] = useState('1-on-1 Personal Coaching');
  const [trialDate, setTrialDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [trialTime, setTrialTime] = useState('07:00 AM – 08:00 AM (Morning)');
  const [trialName, setTrialName] = useState(savedVisitorName);
  const [trialPhone, setTrialPhone] = useState(savedVisitorPhone);
  const [trialSubmitting, setTrialSubmitting] = useState(false);
  const [trialError, setTrialError] = useState('');
  const [trialSuccessMsg, setTrialSuccessMsg] = useState('');

  const handleOpenTrialModal = (progTitle?: string) => {
    if (progTitle) setTrialProgramTitle(progTitle);
    setTrialName(savedVisitorName);
    setTrialPhone(savedVisitorPhone);
    setTrialError('');
    setTrialSuccessMsg('');
    setTrialModalOpen(true);
  };

  const handleTrialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeInput(trialName, 80).trim();
    const cleanPhone = sanitizeInput(trialPhone, 20).trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (cleanName.length < 2 || digits.length < 10) {
      setTrialError('Please enter your name and a valid 10-digit WhatsApp number.');
      return;
    }
    setTrialError('');
    setTrialSubmitting(true);
    try {
      const payload = {
        id: `trial-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        phone: cleanPhone,
        source: 'program_card' as const,
        programInterest: trialProgramTitle,
        preferredBatch: `${trialDate} · ${trialTime}`,
        message: `Booked 1-on-1 trial slot for ${trialProgramTitle} on ${trialDate} at ${trialTime}.`,
      };
      await Promise.all([
        submitLeadToServer(payload),
        submitLeadToFirestore(payload).catch(() => null),
      ]);
      setSavedVisitorName(cleanName);
      setSavedVisitorPhone(cleanPhone);
      try {
        localStorage.setItem('fp_visitor_name', cleanName);
        localStorage.setItem('fp_visitor_phone', cleanPhone);
      } catch {
        // Ignore
      }
      setTrialSuccessMsg(
        `Trial slot successfully booked! Coach ${activeProfile.fullName} will message you on WhatsApp.`
      );
    } catch {
      setTrialSuccessMsg('Could not book trial slot right now. Please message on WhatsApp.');
    } finally {
      setTrialSubmitting(false);
    }
  };

  const handleSaveQualifiedLead = () => {
    if (!aiQualification) return;
    const activePhone = sanitizeInput(savedVisitorPhone || inlineQualPhone, 20).trim();
    const digits = activePhone.replace(/\D/g, '');
    if (digits.length >= 10) {
      if (!savedVisitorPhone) {
        setSavedVisitorPhone(activePhone);
        try {
          localStorage.setItem('fp_visitor_phone', activePhone);
        } catch {
          // Ignore
        }
      }
      const aiLeadPayload = {
        id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: savedVisitorName || 'AI Coach Prospect',
        phone: activePhone,
        source: 'ai_coach' as const,
        goal: aiQualification.goal,
        programInterest: aiQualification.recommendedProgram,
        experienceLevel: aiQualification.experienceLevel,
        preferredBatch: aiQualification.preferredTiming,
        aiSummary: aiQualification.whatsappSummary,
      };
      void submitLeadToServer(aiLeadPayload);
      void submitLeadToFirestore(aiLeadPayload).catch((err) =>
        console.warn('AI lead save notice:', err)
      );
      setQualSavedMsg(`Saved to Coach ${activeProfile.fullName} lead inbox!`);
    }
  };

  const handleSelectTopicToContact = (
    topic: string,
    prefillMsg?: string,
    preferredBatch?: string
  ) => {
    setContactForm((prev) => ({
      ...prev,
      topic,
      preferredBatch: preferredBatch ?? prev.preferredBatch,
      message: sanitizeInput(
        prefillMsg ?? `Hi ${activeProfile.fullName}, I'd like pricing and coaching details for ${topic}.`,
        500
      ),
    }));
    setContactSent(false);
    scrollToSection('contact');
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; phone?: string } = {};
    const cleanName = sanitizeInput(contactForm.name, 80).trim();
    const cleanPhone = sanitizeInput(contactForm.phone, 20).trim();
    const digits = cleanPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      errors.name = 'Please enter your name (minimum 2 characters).';
    }
    if (digits.length < 10 || digits.length > 15) {
      errors.phone = 'Please enter a valid 10–15 digit WhatsApp or mobile number.';
    }

    setContactErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setContactSaving(true);
    setSavedVisitorPhone(cleanPhone);
    setSavedVisitorName(cleanName);
    try {
      localStorage.setItem('fp_visitor_phone', cleanPhone);
      localStorage.setItem('fp_visitor_name', cleanName);
    } catch {
      // Ignore
    }

    try {
      const contactLeadPayload = {
        id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        phone: cleanPhone,
        source: (contactForm.preferredBatch ? 'timetable_slot' : 'contact_form') as
          | 'timetable_slot'
          | 'contact_form',
        programInterest: contactForm.topic,
        preferredBatch: contactForm.preferredBatch,
        message: contactForm.message,
      };
      await Promise.all([
        submitLeadToServer(contactLeadPayload),
        submitLeadToFirestore(contactLeadPayload).catch((err) => {
          console.warn('Contact Firestore sync warning:', err);
          return null;
        }),
      ]);
    } catch (err) {
      console.warn('Contact lead sync warning:', err);
    } finally {
      setContactSaving(false);
      setContactForm((prev) => ({
        ...prev,
        name: cleanName,
        phone: cleanPhone,
        message: sanitizeInput(prev.message, 500),
      }));
      setContactSent(true);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--bg-page)] text-[var(--text-main)] select-none transition-colors duration-200 pb-20 md:pb-0">
      {showPreloader && <PunchPreloader exiting={preloaderExiting} />}
      {adminEntryMessage && (
        <div role="status" aria-live="polite" className="fixed top-20 left-1/2 z-[120] w-[min(92vw,32rem)] -translate-x-1/2 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-surface-strong)] px-4 py-3 text-sm text-[var(--text-main)] shadow-2xl">
          {adminEntryMessage}
        </div>
      )}
      {coachWelcomeVisible && !adminModalOpen && (
        <div className="fixed right-4 bottom-24 z-[100] w-[min(92vw,22rem)] rounded-2xl border border-[var(--border-gold)] bg-[var(--bg-surface-strong)] p-4 text-[var(--text-main)] shadow-2xl md:bottom-6">
          <p className="text-sm font-semibold">Welcome, Avinash. This Google account has coach admin access.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void openCoachAdmin()} className="gloss-gold-btn min-h-10 rounded-xl px-3 text-xs font-bold">Open admin panel</button>
            <button type="button" onClick={() => setCoachWelcomeVisible(false)} className="min-h-10 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-semibold">Dismiss</button>
          </div>
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 62% 10%, rgba(229,190,125,0.12), transparent 72%)',
        }}
      />

      {/* =====================================================================
          1. STICKY GLOSSY TOP BAR (MAX 5 NAV LINKS)
         ===================================================================== */}
      <header className="sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-strong)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:gap-6 sm:px-8">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="flex min-h-[44px] items-center gap-3 font-display text-lg font-extrabold tracking-tight text-[var(--text-main)] whitespace-nowrap shrink-0 sm:text-xl"
          >
            <FinisherLogo size={40} />
            <span className="uppercase">
              {activeProfile.brandName.split(' ').length > 1 ? (
                <>
                  {activeProfile.brandName.split(' ').slice(0, -1).join(' ')}{' '}
                  <span className="gloss-text-gradient">
                    {activeProfile.brandName.split(' ').slice(-1)[0]}
                  </span>
                </>
              ) : (
                <span className="gloss-text-gradient">{activeProfile.brandName}</span>
              )}
            </span>
          </a>

          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
            {[
              { label: 'Credentials', id: 'about' },
              ...(activeSections.showHighlights ? [{ label: 'Highlights', id: 'highlights' }] : []),
              ...(activeSections.showSchedule ? [{ label: 'Schedule', id: 'schedule' }] : []),
              { label: 'Programs', id: 'programs' },
              ...(activeSections.showNutritionTools ? [{ label: 'Tools', id: 'nutrition' }] : []),
              ...(activeSections.showStories && !activeSections.showSchedule
                ? [{ label: 'Stories', id: 'stories' }]
                : []),
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="group relative min-h-[44px] px-1 py-2 text-sm font-medium text-[var(--text-sub)] transition-colors duration-150 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
              >
                {item.label}
                <span className="absolute right-0 bottom-2 left-0 h-[2px] origin-left scale-x-0 rounded-full bg-[var(--accent)] transition-transform duration-200 group-hover:scale-x-100" />
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <ThemeToggle mode={themeMode} onChange={setThemeMode} />
            </div>
            <div className="sm:hidden">
              <ThemeToggle mode={themeMode} onChange={setThemeMode} compact />
            </div>

            <button
              type="button"
              onClick={() => void openCoachAdmin()}
              aria-label="Open Coach Admin Studio"
              title={adminEntryBusy ? 'Checking Google account…' : 'Coach Admin Studio'}
              disabled={adminEntryBusy}
              className={`gloss-panel hidden h-10 w-10 items-center justify-center rounded-xl transition-colors md:inline-flex ${
                isCoachAdmin
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:border-[var(--border-gold)] hover:text-[var(--accent)]'
              }`}
            >
              <Shield className={`h-4 w-4 ${adminEntryBusy ? 'animate-pulse' : ''}`} />
            </button>

            <MagneticButton
              variant="primary"
              onClick={() => scrollToSection('contact')}
              className="hidden px-4 py-2 text-xs md:inline-flex"
            >
              {activeHero.primaryCtaLabel || 'Contact Us'}
              <ArrowRight className="h-3.5 w-3.5" />
            </MagneticButton>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="gloss-panel inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-main)] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-strong)] px-5 py-4 backdrop-blur-xl lg:hidden">
            <div className="flex flex-col gap-1">
              {[
                { label: 'Credentials & Philosophy', id: 'about' },
                { label: `${activeStyles.length} Fighting Styles`, id: 'styles' },
                ...(activeSections.showHighlights
                  ? [{ label: 'BJJ & Combat Clips', id: 'highlights' }]
                  : []),
                ...(activeSections.showSchedule
                  ? [{ label: 'Weekly Batch Timetable', id: 'schedule' }]
                  : []),
                { label: `${activePrograms.length} Training Programs`, id: 'programs' },
                { label: 'Coaching Menu', id: 'coaching-menu' },
                ...(activeSections.showNutritionTools
                  ? [{ label: 'Athlete Tools & Macros', id: 'nutrition' }]
                  : []),
                ...(activeSections.showStories || activeSections.showGallery
                  ? [
                      {
                        label: 'Gallery & Success Stories',
                        id: activeSections.showStories ? 'stories' : 'gallery',
                      },
                    ]
                  : []),
                { label: 'Contact & FAQ', id: 'contact' },
              ].map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className="flex min-h-[44px] items-center justify-between border-b border-[var(--border-subtle)] py-2 text-left text-sm font-medium text-[var(--text-main)]"
                >
                  <span>{link.label}</span>
                  <ChevronRight className="h-4 w-4 text-[var(--accent)]" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void openCoachAdmin();
                }}
                disabled={adminEntryBusy}
                className="flex min-h-[44px] items-center justify-between py-2 text-left text-sm font-semibold text-[var(--accent)]"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Coach Admin Studio
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ===================================================================
            2. GLOSSY HERO SECTION — INSTANT LCP + KPI STRIP
           =================================================================== */}
        <section
          id="hero"
          className="relative overflow-hidden border-b border-[var(--border-subtle)]"
        >
          <div className="relative z-10 mx-auto max-w-7xl px-4 pt-9 pb-10 sm:px-8 lg:pt-14 lg:pb-16">
            <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="flex min-w-0 flex-col justify-center lg:col-span-7">
                <div className="gloss-panel mb-4 inline-flex w-fit flex-wrap items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--text-sub)]">
                  <span className="font-semibold text-[var(--accent)]">{activeHero.kickerBrand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeHero.kickerAcademy}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeHero.kickerMeta}</span>
                </div>

                <h1 className="font-display text-[clamp(2.35rem,5.2vw,4.8rem)] leading-[1.01] font-extrabold tracking-tight text-[var(--text-main)] text-balance">
                  {activeHero.headlineName}{' '}
                  <span className="gloss-text-gradient">{activeHero.headlineAccent}</span>
                </h1>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-sub)] sm:text-lg">
                  {activeHero.subheadline}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
                  <MagneticButton
                    variant="primary"
                    onClick={() => scrollToSection('contact')}
                    className="px-6 py-3 text-sm sm:px-7 sm:py-3.5 sm:text-base"
                  >
                    {activeHero.primaryCtaLabel}
                    <ArrowRight className="h-4 w-4" />
                  </MagneticButton>

                  <a
                    href={buildWhatsAppLink(
                      `Hello ${activeProfile.fullName} (${activeProfile.brandName}), I visited your website and would like to inquire about coaching & pricing at ${activeProfile.academy}, ${activeProfile.city}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gloss-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-[var(--text-main)] transition-all hover:border-[var(--border-gold)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
                    {activeHero.secondaryCtaLabel}
                  </a>

                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 px-2.5 py-2 text-sm font-semibold text-[var(--accent)] transition-opacity hover:opacity-80 whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    Ask AI Coach →
                  </button>
                </div>

                {savedVisitorPhone && (
                  <div className="mt-5 inline-flex w-fit items-center gap-2 rounded-lg border border-[var(--border-gold)] bg-[var(--accent-glow)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)]">
                    <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      Your callback number:{' '}
                      <strong className="font-mono">{savedVisitorPhone}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setEntryModalOpen(true)}
                      className="ml-1 underline opacity-80 hover:opacity-100"
                    >
                      Edit
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5">
                <div className="gloss-panel relative aspect-[4/5] w-full overflow-hidden rounded-2xl border-[var(--border-gold)] lg:aspect-auto lg:h-full lg:min-h-[410px]">
                  <CoachPhoto
                    src={COACH_PHOTOS.hero}
                    alt={`${activeProfile.academy} ${activeProfile.city} elite combat gym interior`}
                    fallbackTitle={activeProfile.academy}
                    nightEffect={false}
                    loading="eager"
                    fetchPriority="high"
                    width={1200}
                    height={800}
                    className="h-full w-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#07080C] via-[#07080C]/20 to-transparent"
                  />
                  <div className="absolute right-0 bottom-0 left-0 p-6">
                    <div className="font-mono text-xs font-medium text-[#E5BE7D]">
                      {activeHero.photoOverlayTag}
                    </div>
                    <div className="mt-1 font-display text-2xl font-bold text-[#F6F4EF]">
                      {activeProfile.fullName}
                    </div>
                    <div className="text-xs text-[#D4D6DE]">{activeHero.photoOverlaySubtitle}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Verified KPI Strip */}
          <div className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-strong)] backdrop-blur-md">
            <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[var(--border-subtle)] sm:grid-cols-4 sm:divide-y-0">
              {activeKpis.map((kpi, idx) => (
                <div key={kpi.id} className="px-4 py-4 sm:px-8 sm:py-5">
                  <div
                    className={`font-mono text-2xl font-semibold sm:text-3xl tabular-nums ${
                      idx === 0 || idx === 3 ? 'text-[var(--accent)]' : 'text-[var(--text-main)]'
                    }`}
                  >
                    {typeof kpi.numericEnd === 'number' && kpi.numericEnd > 0 ? (
                      <AnimatedCounter end={kpi.numericEnd} suffix={kpi.suffix || ''} />
                    ) : (
                      kpi.value
                    )}
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">{kpi.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===================================================================
            3. KINETIC DUAL-TRACK MARQUEE TICKER
           =================================================================== */}
        <section
          aria-label="Credentials and disciplines"
          className="marquee-wrap overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] py-3.5"
        >
          <div className="animate-marquee flex items-center gap-8 whitespace-nowrap">
            {[
              `${activeProfile.experience.toUpperCase()} EXPERIENCE`,
              `${activeProfile.studentsTrained} STUDENTS TRAINED`,
              `PRO MMA ${activeProfile.mmaRecord}`,
              `${activeProfile.bjjRank.toUpperCase()}`,
              activeProfile.nutritionCert.toUpperCase(),
              activeProfile.gymCert.toUpperCase(),
              activeProfile.academy.toUpperCase(),
              `${activeProfile.experience.toUpperCase()} EXPERIENCE`,
              `${activeProfile.studentsTrained} STUDENTS TRAINED`,
              `PRO MMA ${activeProfile.mmaRecord}`,
              `${activeProfile.bjjRank.toUpperCase()}`,
              activeProfile.nutritionCert.toUpperCase(),
            ].map((item, idx) => (
              <span
                key={`m1-${idx}`}
                className="flex items-center gap-8 font-display text-base font-bold tracking-wide text-[var(--text-main)] sm:text-lg"
              >
                <span>{item}</span>
                <span className="text-[var(--accent)]" aria-hidden="true">
                  ·
                </span>
              </span>
            ))}
          </div>
          <div className="animate-marquee-reverse mt-1.5 flex items-center gap-8 whitespace-nowrap">
            {[...activeStyles.map((s) => s.name.toUpperCase()), ...activeStyles.map((s) => s.name.toUpperCase())].map(
              (item, idx) => (
                <span
                  key={`m2-${idx}`}
                  className="flex items-center gap-8 font-mono text-xs tracking-wider text-[var(--text-muted)]"
                >
                  <span>{item}</span>
                  <span className="text-[var(--accent)]" aria-hidden="true">
                    /
                  </span>
                </span>
              )
            )}
          </div>
        </section>

        {/* ===================================================================
            4. CREDENTIALS, PHILOSOPHY & COACH PROFILE (#about)
           =================================================================== */}
        <section id="about" className="bg-luxury-grid border-b border-[var(--border-subtle)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="grid gap-7 lg:grid-cols-12 lg:items-stretch">
              <Reveal className="lg:col-span-5">
                <div className="gloss-panel relative aspect-[4/5] w-full overflow-hidden rounded-2xl border-[var(--border-gold)] lg:aspect-auto lg:h-full lg:min-h-[410px]">
                  <CoachPhoto
                    src={COACH_PHOTOS.turfPump}
                    alt="Avinash Finisher Pandey flexing under skylight at Paradise Fight Club Nashik"
                    fallbackTitle="Finisher Pandey"
                    loading="lazy"
                    width={720}
                    height={960}
                    className="h-full w-full object-cover object-[42%_22%] transition-transform duration-500 hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#07080C] via-transparent to-transparent"
                  />
                  <div className="absolute right-0 bottom-0 left-0 p-6">
                    <div className="font-mono text-xs text-[#E5BE7D]">{activeAbout.photoTag}</div>
                    <div className="mt-1 font-display text-2xl font-bold text-[#F6F4EF]">
                      &ldquo;{activeProfile.nickname}&rdquo;
                    </div>
                  </div>
                </div>
              </Reveal>

              <Reveal delay={80} className="lg:col-span-7">
                <div className="gloss-panel flex h-full flex-col justify-between rounded-2xl p-5 sm:p-7">
                  <div>
                    <div className="font-mono text-xs font-medium text-[var(--accent)]">
                      {activeAbout.sectionLabel}
                    </div>
                    <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                      {activeAbout.heading}
                    </h2>
                    <blockquote className="mt-4 border-b border-[var(--border-subtle)] pb-4 font-serif text-xl italic text-[var(--accent)] sm:text-2xl">
                      &ldquo;{activeAbout.quote}&rdquo;
                    </blockquote>
                    <p className="mt-4 text-sm leading-relaxed text-[var(--text-sub)] sm:text-base">
                      {activeAbout.bio}
                    </p>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {activeAbout.credentials.map((cred, idx) => {
                      const CredIcon = [Award, Shield, HeartPulse, Dumbbell][idx % 4];
                      return (
                        <div
                          key={cred.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5"
                        >
                          <CredIcon className="mb-1.5 h-4 w-4 text-[var(--accent)]" />
                          <div className="text-[11px] text-[var(--text-muted)]">{cred.label}</div>
                          <div className="mt-0.5 text-sm font-semibold text-[var(--text-main)]">
                            {cred.value}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ===================================================================
            5. INTERACTIVE 10 FIGHTING STYLES (MOBILE SWIPE + DESKTOP GRID)
           =================================================================== */}
        <section id="styles" className="border-b border-[var(--border-subtle)] bg-[var(--bg-page)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-6 lg:flex-row lg:items-end">
                <div>
                  <div className="font-mono text-xs font-medium text-[var(--accent)]">
                    02. Complete Combat Arsenal
                  </div>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                    {activeStyles.length} Combat Disciplines Taught
                  </h2>
                </div>
                <p className="max-w-md text-xs text-[var(--text-muted)] sm:text-sm">
                  Tap or swipe a discipline to inspect the skills coached by {activeProfile.brandName}.
                </p>
              </div>
            </Reveal>

            <div className="mt-7 grid gap-6 lg:grid-cols-12">
              <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible lg:col-span-7">
                {activeStyles.map((style) => {
                  const isActive = style.id === selectedStyle.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setSelectedStyleId(style.id)}
                      className={`gloss-panel flex min-h-[54px] w-[210px] shrink-0 snap-start items-center justify-between rounded-xl px-4 py-3 text-left transition-all duration-150 sm:w-auto ${
                        isActive
                          ? '!border-[var(--accent)] shadow-[0_0_24px_var(--accent-glow)]'
                          : 'hover:border-[var(--border-gold)]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                          {style.num}
                        </div>
                        <div className="truncate text-sm font-semibold text-[var(--text-main)]">
                          {style.name}
                        </div>
                      </div>
                      <ChevronRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isActive
                            ? 'translate-x-0.5 text-[var(--accent)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-5">
                <div className="gloss-panel flex h-full flex-col justify-between rounded-2xl border-[var(--border-gold)] p-5 sm:p-7">
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                      <div>
                        <div className="font-mono text-xs text-[var(--accent)]">
                          DISCIPLINE {selectedStyle.num} / {activeStyles.length}
                        </div>
                        <h3 className="mt-1 font-display text-2xl font-bold text-[var(--text-main)] sm:text-3xl">
                          {selectedStyle.name}
                        </h3>
                      </div>
                      <Swords className="h-6 w-6 text-[var(--accent)]" />
                    </div>

                    <div className="mt-3 text-xs font-semibold text-[var(--text-sub)]">
                      {selectedStyle.focus}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {selectedStyle.overview}
                    </p>

                    <ul className="mt-5 space-y-2 border-t border-[var(--border-subtle)] pt-4">
                      {selectedStyle.keySkills.map((skill) => (
                        <li
                          key={skill}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-sub)]"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectTopicToContact(
                          selectedStyle.name,
                          `Hi ${activeProfile.fullName} (${activeProfile.brandName}), I'm interested in learning ${selectedStyle.name} at ${activeProfile.academy}, ${activeProfile.city}. Please share pricing & timings.`
                        )
                      }
                      className="gloss-gold-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold"
                    >
                      Ask About {selectedStyle.name}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            6. COMPACT BJJ & COMBAT VIDEO HIGHLIGHTS (#highlights)
           =================================================================== */}
        {activeSections.showHighlights && (
        <section
          id="highlights"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] py-10 sm:py-13"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end">
                <div>
                  <div className="font-mono text-xs font-medium text-[var(--accent)]">
                    03. Mat Breakdown &amp; Clipped Training Reels
                  </div>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                    Coach Avinash BJJ &amp; Combat Highlights
                  </h2>
                </div>
                <p className="max-w-md text-xs text-[var(--text-muted)] sm:text-sm">
                  Trimmed reels straight from the Paradise Fight Club Nashik mat—toggle{' '}
                  <strong className="text-[var(--text-main)]">0.5× Slow-Mo</strong> to study grips.
                </p>
              </div>
            </Reveal>

            <div className="mt-7 grid items-stretch gap-7 lg:grid-cols-12">
              <div className="flex justify-center lg:col-span-5">
                <div className="gloss-panel relative aspect-[9/16] w-full max-w-[280px] overflow-hidden rounded-2xl border-[var(--border-gold)] bg-[#06070B] shadow-2xl sm:max-w-[300px]">
                  <video
                    ref={highlightVideoRef}
                    key={activeClip.id}
                    src={activeClip.src}
                    poster={activeClip.poster}
                    playsInline
                    loop
                    muted={clipMuted}
                    preload="metadata"
                    controlsList="nodownload nofullscreen noremoteplayback"
                    disablePictureInPicture
                    onContextMenu={(e) => e.preventDefault()}
                    onPlay={() => setClipPlaying(true)}
                    onPause={() => setClipPlaying(false)}
                    onClick={handleToggleClipPlay}
                    className="h-full w-full cursor-pointer object-cover"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/90 via-black/45 to-transparent"
                  />

                  <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-end font-mono text-[11px] text-[#F6F4EF]">
                    {clipSlowMo && (
                      <span className="rounded-lg bg-black/75 px-2.5 py-1 text-[#F6F4EF]">
                        0.5× Slow-Mo
                      </span>
                    )}
                  </div>

                  {!clipPlaying && (
                    <button
                      type="button"
                      onClick={handleToggleClipPlay}
                      aria-label={`Play ${activeClip.title}`}
                      className="gloss-gold-btn absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full !p-0 shadow-2xl"
                    >
                      <Play className="ml-0.5 h-6 w-6" />
                    </button>
                  )}

                  <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleToggleClipPlay}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-black/80 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-[#E5BE7D]"
                    >
                      {clipPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5 text-[#E5BE7D]" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 text-[#E5BE7D]" />
                          <span>Play</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setClipSlowMo((s) => !s)}
                        aria-pressed={clipSlowMo}
                        title="Toggle 0.5x Slow-Motion Study"
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                          clipSlowMo
                            ? 'border-[#E5BE7D] bg-[#E5BE7D] text-[#07080C]'
                            : 'border-white/15 bg-black/80 text-white hover:border-[#E5BE7D]'
                        }`}
                      >
                        <Gauge className="h-3.5 w-3.5" />
                        <span>{clipSlowMo ? '0.5×' : '1.0×'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setClipMuted((m) => !m)}
                        aria-label={clipMuted ? 'Unmute video audio' : 'Mute video audio'}
                        className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-white/15 bg-black/80 text-white transition-colors hover:border-[#E5BE7D]"
                      >
                        {clipMuted ? (
                          <VolumeX className="h-4 w-4 text-[#9CA3AF]" />
                        ) : (
                          <Volume2 className="h-4 w-4 text-[#E5BE7D]" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-7">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-xs font-medium text-[var(--text-muted)]">Swipe or tap to explore training clips</p>
                    <div className="flex gap-2">
                      <button type="button" aria-label="Scroll clips left" onClick={() => clipGalleryRef.current?.scrollBy({ left: -240, behavior: 'smooth' })} className="gloss-panel inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-main)] hover:border-[var(--border-gold)]"><ChevronLeft className="h-4 w-4" /></button>
                      <button type="button" aria-label="Scroll clips right" onClick={() => clipGalleryRef.current?.scrollBy({ left: 240, behavior: 'smooth' })} className="gloss-panel inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-main)] hover:border-[var(--border-gold)]"><ChevronRight className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <div ref={clipGalleryRef} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2">
                  {TRAINING_CLIPS.map((clip) => {
                    const selected = clip.id === activeClip.id;
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onClick={() => handleSelectClip(clip.id)}
                        className={`gloss-panel group relative w-[190px] shrink-0 snap-start overflow-hidden rounded-xl text-left transition-all ${
                          selected
                            ? '!border-[var(--accent)] shadow-[0_0_20px_var(--accent-glow)]'
                            : 'hover:border-[var(--border-gold)]'
                        }`}
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-black">
                          <img src={clip.poster} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                          <span className="absolute top-2 left-2 rounded-md bg-black/70 px-2 py-0.5 font-mono text-[10px] text-[#E5BE7D]">{clip.num}</span>
                          <span className="absolute right-2 bottom-2 left-2 line-clamp-2 font-display text-sm font-bold leading-snug text-white">{clip.title}</span>
                        </div>
                        <div className="px-3 py-2 text-[10px] text-[var(--text-muted)]">{clip.discipline}</div>
                      </button>
                    );
                  })}
                  </div>
                </div>

                <div className="gloss-panel flex flex-1 flex-col justify-between rounded-2xl border-[var(--border-gold)] p-5 sm:p-7">
                  <div>
                    <div className="font-mono text-xs text-[var(--accent)]">
                      {activeClip.discipline}
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-bold text-[var(--text-main)]">
                      {activeClip.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-sub)]">
                      {activeClip.summary}
                    </p>

                    <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                      <div className="text-xs font-semibold text-[var(--text-main)]">
                        Key Coaching Details Shown
                      </div>
                      <ul className="mt-2.5 space-y-2">
                        {activeClip.cues.map((cue) => (
                          <li
                            key={cue}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-sub)]"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            <span>{cue}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-4">
                    <MagneticButton
                      variant="primary"
                      onClick={() =>
                        handleSelectTopicToContact(
                          activeClip.programTopic,
                          `Hi ${activeProfile.fullName} (${activeProfile.brandName}), I watched your "${activeClip.title}" clip and want to join ${activeClip.programTopic} in ${activeProfile.city}.`
                        )
                      }
                      className="flex-1 py-3"
                    >
                      Learn This Technique
                      <ArrowRight className="h-4 w-4" />
                    </MagneticButton>
                    <a
                      href={buildWhatsAppLink(
                        `Hello ${activeProfile.fullName}, I saw your "${activeClip.title}" highlight clip and would like batch timings & fees.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gloss-panel inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--border-gold)] whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
                      WhatsApp Coach
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* ===================================================================
            7. WEEKLY BATCH TIMETABLE (#schedule — CONTROLLED BY ADMIN TOGGLE)
           =================================================================== */}
        {activeSections.showSchedule && (
        <section id="schedule" className="bg-luxury-grid border-b border-[var(--border-subtle)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs font-medium text-[var(--accent)]">
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>04. Weekly Batch Timetable · {activeProfile.city}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                    Morning &amp; Evening Training Batches
                  </h2>
                </div>

                <div
                  className="gloss-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5"
                  role="tablist"
                  aria-label="Filter weekly batches"
                >
                  {(['All', 'Morning', 'Evening', 'Kids & Private'] as BatchFilter[]).map((bf) => (
                    <button
                      key={bf}
                      type="button"
                      role="tab"
                      aria-selected={batchFilter === bf}
                      onClick={() => setBatchFilter(bf)}
                      className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        batchFilter === bf
                          ? 'gloss-gold-btn !min-h-[40px]'
                          : 'text-[var(--text-sub)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {bf}
                    </button>
                  ))}
                </div>
              </div>
            </Reveal>

            <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)] md:hidden">
              <span>Swipe cards to compare timings</span>
              <span className="font-mono text-[var(--accent)]">{visibleBatches.length} Batches →</span>
            </div>

            <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3">
              {visibleBatches.map((slot) => (
                <div
                  key={slot.id}
                  className="gloss-panel flex w-[84vw] max-w-[330px] shrink-0 snap-center flex-col justify-between rounded-2xl p-5 transition-colors hover:border-[var(--border-gold)] md:w-auto md:max-w-none"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-semibold text-[var(--accent)]">{slot.dayGroup}</span>
                      <span
                        className={`font-semibold ${
                          slot.availability === 'Open'
                            ? 'text-emerald-400'
                            : slot.availability === 'Limited Spots'
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {slot.availability}
                      </span>
                    </div>

                    <div className="mt-2 font-mono text-sm font-bold text-[var(--text-main)] tabular-nums">
                      {slot.timeSlot}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-[var(--text-main)]">
                      {slot.title}
                    </h3>
                    <div className="mt-1 text-xs font-medium text-[var(--text-sub)]">
                      {slot.styleTag} · {slot.level}
                    </div>
                    {slot.coachNote && (
                      <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                        {slot.coachNote}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      Message for Pricing
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleSelectTopicToContact(
                          slot.title,
                          `Hi ${activeProfile.fullName} (${activeProfile.brandName}), I'd like to confirm seat availability & fee for "${slot.title}" (${slot.dayGroup}, ${slot.timeSlot}).`,
                          `${slot.dayGroup} · ${slot.timeSlot}`
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
                    >
                      Check Slot
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        )}

        {/* ===================================================================
            8. TRAINING PROGRAMS (SWIPEABLE DECK ON MOBILE + GRID ON DESKTOP)
           =================================================================== */}
        <section id="programs" className="border-b border-[var(--border-subtle)] bg-[var(--bg-page)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
                <div>
                  <div className="font-mono text-xs font-medium text-[var(--accent)]">
                    05. Coaching &amp; Training Tracks
                  </div>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl text-balance">
                    {activePrograms.length} Specialized Programs
                  </h2>
                </div>

                <div
                  className="gloss-panel flex flex-wrap items-center gap-1.5 rounded-xl p-1.5"
                  role="tablist"
                  aria-label="Filter programs"
                >
                  {(
                    [
                      'All',
                      'Personal & Diet',
                      'MMA & Grappling',
                      'Self-Defense & Kids',
                    ] as ProgramFilter[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={programFilter === cat}
                      onClick={() => setProgramFilter(cat)}
                      className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                        programFilter === cat
                          ? 'gloss-gold-btn !min-h-[40px]'
                          : 'text-[var(--text-sub)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </Reveal>

            <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)] md:hidden">
              <span>Swipe horizontally across programs</span>
              <span className="font-mono text-[var(--accent)]">{visiblePrograms.length} Tracks →</span>
            </div>

            <div className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3">
              {visiblePrograms.map((prog) => (
                <div
                  key={prog.id}
                  className="w-[84vw] max-w-[340px] shrink-0 snap-center md:w-auto md:max-w-none"
                >
                  <TiltCard className="h-full">
                    <div className="flex h-full flex-col justify-between">
                      <div>
                        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[#0D0F14]">
                          {prog.image && (
                            <>
                              <CoachPhoto
                                src={prog.image}
                                alt={prog.imageAlt || prog.title}
                                fallbackTitle={prog.title}
                                loading="lazy"
                                width={800}
                                height={500}
                                className={`h-full w-full object-cover ${
                                  prog.imageObjectPos || 'object-[50%_22%]'
                                } transition-transform duration-500 hover:scale-105 ${
                                  prog.imageZoom ? 'scale-[1.14]' : ''
                                }`}
                              />
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-[#0D0F14]/85 via-transparent to-transparent"
                              />
                            </>
                          )}
                        </div>

                        <div className="p-5">
                          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="font-mono font-semibold text-[var(--accent)]">
                              {prog.index}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{prog.filterGroup}</span>
                          </div>

                          <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--text-main)]">
                            {prog.title}
                          </h3>
                          <div className="mt-0.5 text-xs font-medium text-[var(--text-sub)]">
                            {prog.subtitle}
                          </div>

                          <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
                            {prog.description}
                          </p>

                          <ul className="mt-3.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-3.5">
                            {prog.highlights.map((pt) => (
                              <li
                                key={pt}
                                className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-sub)]"
                              >
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3">
                        <button
                          type="button"
                          onClick={() => handleOpenTrialModal(prog.title)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          Book Trial Slot
                        </button>
                        <a
                          href={buildWhatsAppLink(
                            `Hello ${activeProfile.fullName} (${activeProfile.brandName}), please share pricing & batch timings for "${prog.title}" at ${activeProfile.academy}, ${activeProfile.city}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-xs font-semibold text-[var(--text-sub)] transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Message
                        </a>
                      </div>
                    </div>
                  </TiltCard>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="coaching-menu" className="relative isolate overflow-hidden border-b border-[var(--border-subtle)] bg-luxury-grid py-14 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute -top-28 right-[-8rem] -z-10 h-96 w-96 rounded-full bg-[var(--accent-glow)] blur-3xl" />
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="gloss-panel relative overflow-hidden rounded-[2rem] border-[var(--border-gold)] p-6 shadow-2xl sm:p-10">
                <div aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-16 select-none font-display text-[9rem] font-black italic tracking-tighter text-[var(--accent)] opacity-[.045] sm:text-[14rem]">FP</div>
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-2xl border border-[var(--border-gold)] bg-black shadow-[0_0_28px_rgba(229,190,125,.18)]" aria-label="Finisher Pandey custom panda mark">
                      <svg viewBox="0 0 64 64" className="h-14 w-14" role="img" aria-label="Finisher Pandey panda emblem">
                        <path d="M13 20 7 9l15 4a24 24 0 0 1 20 0l15-4-6 11a24 24 0 1 1-38 0Z" fill="#13151b" stroke="#e5be7d" strokeWidth="2.2" strokeLinejoin="round" />
                        <path d="M12 22 7 12l13 4m32 6 5-10-13 4" fill="#a9162d" stroke="#e5be7d" strokeWidth="1.6" strokeLinejoin="round" />
                        <path d="M16 30c1-8 9-12 16-8 7-4 15 0 16 8l-4 12c-3 7-8 10-12 10s-9-3-12-10Z" fill="#eee7dc" />
                        <path d="m17 29 13 3-2 6-12-2Zm30 0-13 3 2 6 12-2Z" fill="#121319" />
                        <path d="m24 33 5 2m11-2-5 2" stroke="#e5be7d" strokeWidth="2" strokeLinecap="round" />
                        <path d="M27 42q5-5 10 0l-5 5Z" fill="#121319" />
                        <path d="M21 46 15 51m28-5 6 5" stroke="#a9162d" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-[.22em] text-[var(--accent)]">FINISHER PANDEY</div>
                      <h2 className="mt-1 font-display text-3xl font-black uppercase leading-none tracking-tight text-[var(--text-main)] sm:text-5xl">Coaching Menu</h2>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--text-sub)]">
                    <span className="rounded-full border border-[var(--border-subtle)] bg-black/20 px-3 py-2">12 years experience</span>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-black/20 px-3 py-2">200+ students trained</span>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-black/20 px-3 py-2">BJJ Brown Belt</span>
                  </div>
                </div>
                <div className="relative mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-main)]">Coach {activeProfile.fullName}</span><span>·</span><span>Paradise Fight Club</span><span>·</span><span>{activeProfile.city}</span>
                </div>
              </div>
            </Reveal>

            <div className="mt-9 grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
              <Reveal>
                <div className="gloss-panel h-full rounded-3xl border border-[var(--border-gold)] p-5 sm:p-7">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">01 · Pick your styles</div>
                  <h3 className="mt-2 font-display text-2xl font-extrabold text-[var(--text-main)] sm:text-3xl">Fighting styles</h3>
                  <p className="mt-2 text-sm text-[var(--text-sub)]">Open the glass panel and choose up to four. Or leave them unselected and tell the coach what you’re interested in.</p>
                  <button type="button" aria-expanded={coachingStylePickerOpen} onClick={() => setCoachingStylePickerOpen((open) => !open)} className="gloss-gold-btn mt-5 flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-left text-sm font-bold">
                    <span>{coachingStylePickerOpen ? 'Close style picker' : selectedCoachingStyles.length ? `${selectedCoachingStyles.length} styles selected` : 'Choose fighting styles'}</span><ChevronRight className={`h-4 w-4 transition-transform ${coachingStylePickerOpen ? 'rotate-90' : ''}`} />
                  </button>
                  {coachingStylePickerOpen && <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-gold)] bg-black/40 p-3 backdrop-blur-xl sm:grid-cols-3">
                    {activeStyles.map((style) => {
                      const selected = selectedCoachingStyles.includes(style.name);
                      const disabled = !selected && selectedCoachingStyles.length >= 4;
                      return <button key={style.id} type="button" disabled={disabled} aria-pressed={selected} onClick={() => setSelectedCoachingStyles((current) => selected ? current.filter((name) => name !== style.name) : [...current, style.name])} className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${selected ? 'border-[var(--accent)] bg-[var(--accent-glow)] text-[var(--text-main)]' : 'border-white/10 bg-white/[.04] text-[var(--text-sub)] hover:border-[var(--border-gold)]'} disabled:cursor-not-allowed disabled:opacity-40`}>{style.name}</button>;
                    })}
                    <div className="col-span-full px-1 pt-1 text-[11px] text-[var(--text-muted)]">Choose up to 4 · {selectedCoachingStyles.length}/4 selected</div>
                  </div>}
                  {selectedCoachingStyles.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{selectedCoachingStyles.map((name) => <span key={name} className="rounded-full border border-[var(--border-gold)] bg-[var(--accent-glow)] px-2.5 py-1 text-[11px] text-[var(--text-main)]">{name}</span>)}</div>}
                </div>
              </Reveal>
              <Reveal>
                <div className="gloss-panel h-full rounded-3xl border border-[var(--border-subtle)] p-5 sm:p-7">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[.18em] text-[var(--accent)]">02 · Choose a program</div>
                  <h3 className="mt-2 font-display text-2xl font-extrabold text-[var(--text-main)] sm:text-3xl">Training programs</h3>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {['1-to-1 Personal Coaching', 'Group MMA & BJJ Classes', 'Fat-Loss & Fitness', 'Nutrition Guidance', 'Self-Defence Training', 'Kids Martial Arts', 'Pro / Amateur Fight Preparation'].map((program) => (
                      <button key={program} type="button" onClick={() => handleSelectTopicToContact(program, `Hi Coach ${activeProfile.fullName}, I’m interested in ${program}${selectedCoachingStyles.length ? `, especially ${selectedCoachingStyles.join(', ')}` : ''}. Please share the next steps and available timings.`)} className="group flex min-h-[54px] items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[.035] px-3.5 py-3 text-left text-sm font-semibold text-[var(--text-main)] transition hover:border-[var(--border-gold)] hover:bg-[var(--accent-glow)]"><span>{program}</span><ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-hover:translate-x-1" /></button>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>

            <div className="gloss-panel mt-5 flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="text-sm font-semibold text-[var(--text-main)]">Questions or want a personal plan? Contact Coach {activeProfile.fullName}.</div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--text-sub)]">
                <a className="inline-flex items-center gap-1.5 hover:text-[var(--accent)]" href={`tel:${activeProfile.whatsappRaw}`}><Phone className="h-3.5 w-3.5 text-[var(--accent)]" />{activeProfile.phoneDisplay}</a>
                <a className="inline-flex items-center gap-1.5 hover:text-[var(--accent)]" href={`mailto:${activeProfile.email}`}><Mail className="h-3.5 w-3.5 text-[var(--accent)]" />{activeProfile.email}</a>
                <a className="inline-flex items-center gap-1.5 hover:text-[var(--accent)]" href={activeProfile.instagramUrl} target="_blank" rel="noopener noreferrer"><Instagram className="h-3.5 w-3.5 text-[var(--accent)]" />{activeProfile.instagramHandle}</a>
                <a className="inline-flex items-center gap-1.5 hover:text-[var(--accent)]" href="https://finisherpandey.com" target="_blank" rel="noopener noreferrer"><ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" />finisherpandey.com</a>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            9. SMART ATHLETE TOOLS HUB (#nutrition)
           =================================================================== */}
        {activeSections.showNutritionTools && (
        <section id="nutrition" className="bg-luxury-grid border-b border-[var(--border-subtle)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="gloss-panel rounded-2xl border-[var(--border-gold)] p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-end">
                  <div>
                    <div className="font-mono text-xs font-medium text-[var(--accent)]">
                      06. Interactive Fitness &amp; Coaching Tools
                    </div>
                    <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                      Nutrition, Program Matcher &amp; 1RM Hub
                    </h2>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Athlete tools"
                    className="gloss-panel inline-flex flex-wrap items-center gap-1 rounded-xl p-1"
                  >
                    {(
                      [
                        { id: 'macros', label: 'Macro & Fat Loss' },
                        { id: 'matcher', label: 'Program Matcher' },
                        { id: 'strength', label: '1-Rep Max Tool' },
                      ] as { id: AthleteToolTab; label: string }[]
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={athleteTab === tab.id}
                        onClick={() => setAthleteTab(tab.id)}
                        className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                          athleteTab === tab.id
                            ? 'gloss-gold-btn !min-h-[40px]'
                            : 'text-[var(--text-sub)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {athleteTab === 'macros' && (
                  <div className="mt-6 grid gap-7 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                      <p className="text-sm leading-relaxed text-[var(--text-sub)]">
                        Preview how OPD Certified Nutritionist{' '}
                        <strong className="text-[var(--text-main)]">{activeProfile.fullName}</strong> structures
                        daily calories, protein, and hydration.
                      </p>

                      <div className="mt-4">
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          1. Select Your Goal
                        </div>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {[
                            { id: 'weight-loss', label: 'Fat Loss & Weight Loss' },
                            { id: 'recomp', label: 'Body Recomposition' },
                            { id: 'muscle-gain', label: 'Lean Muscle Gain' },
                            { id: 'athletic', label: 'MMA & BJJ Fueling' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setNutGoal(opt.id as NutritionGoal)}
                              className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-all ${
                                nutGoal === opt.id
                                  ? 'border-[var(--accent)] bg-[var(--accent-glow)] text-[var(--text-main)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:border-[var(--border-gold)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="bw-slider" className="font-semibold text-[var(--text-main)]">
                            2. Current Weight
                          </label>
                          <span className="font-mono text-base font-semibold text-[var(--accent)] tabular-nums">
                            {bodyWeight} kg
                          </span>
                        </div>
                        <input
                          id="bw-slider"
                          type="range"
                          min={45}
                          max={130}
                          value={bodyWeight}
                          onChange={(e) => setBodyWeight(Number(e.target.value))}
                          className="mt-2 h-3 w-full cursor-pointer appearance-none rounded-lg bg-neutral-500/25 accent-[#E5BE7D]"
                        />
                      </div>

                      <div className="mt-4">
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          3. Weekly Training Days
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {[3, 4, 5, 6].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setWorkoutDays(d)}
                              className={`min-h-[42px] rounded-xl border py-2 font-mono text-xs font-semibold transition-all tabular-nums ${
                                workoutDays === d
                                  ? 'gloss-gold-btn'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {d} Days
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 lg:col-span-6">
                      <div>
                        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
                          <div>
                            <div className="font-mono text-[11px] text-[var(--accent)]">
                              ESTIMATED DAILY NUTRITION
                            </div>
                            <h3 className="mt-0.5 font-display text-xl font-bold text-[var(--text-main)] sm:text-2xl">
                              {nutritionGuide.title}
                            </h3>
                          </div>
                          <Flame className="h-6 w-6 shrink-0 text-[var(--accent)]" />
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-2.5">
                          <div className="gloss-panel rounded-xl p-3">
                            <div className="text-[11px] text-[var(--text-muted)]">Calories</div>
                            <div className="mt-1 font-mono text-lg font-semibold text-[var(--text-main)] sm:text-2xl tabular-nums">
                              {nutritionGuide.calories}
                              <span className="ml-1 text-[10px] font-normal text-[var(--text-muted)]">
                                kcal
                              </span>
                            </div>
                          </div>
                          <div className="gloss-panel rounded-xl p-3">
                            <div className="text-[11px] text-[var(--text-muted)]">Protein</div>
                            <div className="mt-1 font-mono text-lg font-semibold text-[var(--accent)] sm:text-2xl tabular-nums">
                              {nutritionGuide.protein}
                              <span className="ml-1 text-[10px] font-normal text-[var(--text-muted)]">
                                g
                              </span>
                            </div>
                          </div>
                          <div className="gloss-panel rounded-xl p-3">
                            <div className="text-[11px] text-[var(--text-muted)]">Hydration</div>
                            <div className="mt-1 font-mono text-lg font-semibold text-[var(--text-main)] sm:text-2xl tabular-nums">
                              {nutritionGuide.hydration}
                              <span className="ml-1 text-[10px] font-normal text-[var(--text-muted)]">
                                L
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                          <div className="font-medium text-[var(--text-main)]">
                            Split: {nutritionGuide.workoutMix}
                          </div>
                          <div className="text-[var(--text-sub)]">{nutritionGuide.summary}</div>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-4">
                        <MagneticButton
                          variant="primary"
                          onClick={() =>
                            handleSelectTopicToContact(
                              nutritionGuide.interestLabel,
                              `Hi ${activeProfile.fullName} (${activeProfile.brandName}), I'm ${bodyWeight} kg looking for ${nutritionGuide.title} (${workoutDays} days/week). Please share pricing.`
                            )
                          }
                          className="flex-1 py-3"
                        >
                          Message for Pricing
                          <ArrowRight className="h-4 w-4" />
                        </MagneticButton>
                        <a
                          href={buildWhatsAppLink(
                            `Hello ${activeProfile.fullName} (${activeProfile.brandName}), my nutrition estimate shows ${nutritionGuide.title} (${bodyWeight} kg, ${nutritionGuide.calories} kcal, ${nutritionGuide.protein}g protein). Please share diet plan pricing.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gloss-panel inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--border-gold)] whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
                          WhatsApp Coach
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                {athleteTab === 'matcher' && (
                  <div className="mt-6 grid gap-7 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-6">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          1. Primary Goal
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {(
                            [
                              { id: 'fat-loss', label: 'Fat Loss & Fitness' },
                              { id: 'mma-bjj', label: 'Learn MMA / BJJ' },
                              { id: 'self-defense', label: 'Self-Defense' },
                              { id: 'kids', label: 'Kids Batch' },
                              { id: 'fight-prep', label: 'Pro / Amateur Fight' },
                            ] as { id: QuizGoal; label: string }[]
                          ).map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => setQuizGoal(g.id)}
                              className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                                quizGoal === g.id
                                  ? 'border-[var(--accent)] bg-[var(--accent-glow)] text-[var(--text-main)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          2. Current Experience Level
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'beginner', label: 'Total Beginner' },
                              { id: 'regular', label: 'Gym Regular' },
                              { id: 'athlete', label: 'Competitor' },
                            ] as { id: QuizLevel; label: string }[]
                          ).map((lv) => (
                            <button
                              key={lv.id}
                              type="button"
                              onClick={() => setQuizLevel(lv.id)}
                              className={`min-h-[40px] rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                                quizLevel === lv.id
                                  ? 'border-[var(--accent)] bg-[var(--accent-glow)] text-[var(--text-main)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {lv.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-[var(--text-main)]">
                          3. Preferred Coaching Format
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'one-on-one', label: '1-on-1 Coach' },
                              { id: 'group', label: 'Group Batch' },
                              { id: 'diet-only', label: 'Diet Focus' },
                            ] as { id: QuizFormat; label: string }[]
                          ).map((fm) => (
                            <button
                              key={fm.id}
                              type="button"
                              onClick={() => setQuizFormat(fm.id)}
                              className={`min-h-[40px] rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                                quizFormat === fm.id
                                  ? 'gloss-gold-btn'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                              }`}
                            >
                              {fm.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 lg:col-span-6">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent)]">
                          RECOMMENDED TRACK FOR YOU
                        </div>
                        <h3 className="mt-1 font-display text-2xl font-bold text-[var(--text-main)]">
                          {matchedProgram.program}
                        </h3>
                        <p className="mt-2 text-sm text-[var(--text-sub)]">{matchedProgram.why}</p>

                        <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                          <div>
                            <span className="font-semibold text-[var(--accent)]">
                              Suggested Pace:{' '}
                            </span>
                            <span className="text-[var(--text-main)]">{matchedProgram.cadence}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-[var(--accent)]">
                              Day 1 Checklist:{' '}
                            </span>
                            <span className="text-[var(--text-sub)]">{matchedProgram.checklist}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                        <MagneticButton
                          variant="primary"
                          onClick={() =>
                            handleSelectTopicToContact(
                              matchedProgram.program,
                              `Hi ${activeProfile.fullName} (${activeProfile.brandName}), the Program Matcher recommended "${matchedProgram.program}" (${quizLevel}). Please share pricing & batch slots.`,
                              matchedProgram.cadence
                            )
                          }
                          className="w-full py-3"
                        >
                          Ask Fee for {matchedProgram.program}
                          <ArrowRight className="h-4 w-4" />
                        </MagneticButton>
                      </div>
                    </div>
                  </div>
                )}

                {athleteTab === 'strength' && (
                  <div className="mt-6 grid gap-7 lg:grid-cols-12">
                    <div className="space-y-5 lg:col-span-6">
                      <p className="text-sm text-[var(--text-sub)]">
                        Dial in your working weights for bench press, squats, or deadlifts under
                        Gold’s Certified Gym Trainer guidance.
                      </p>

                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="lift-wt" className="font-semibold text-[var(--text-main)]">
                            Weight Lifted
                          </label>
                          <span className="font-mono text-base font-semibold text-[var(--accent)] tabular-nums">
                            {liftWeight} kg
                          </span>
                        </div>
                        <input
                          id="lift-wt"
                          type="range"
                          min={20}
                          max={220}
                          step={2.5}
                          value={liftWeight}
                          onChange={(e) => setLiftWeight(Number(e.target.value))}
                          className="mt-2 h-3 w-full cursor-pointer appearance-none rounded-lg bg-neutral-500/25 accent-[#E5BE7D]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="lift-reps" className="font-semibold text-[var(--text-main)]">
                            Clean Reps Completed
                          </label>
                          <span className="font-mono text-base font-semibold text-[var(--accent)] tabular-nums">
                            {liftReps} reps
                          </span>
                        </div>
                        <input
                          id="lift-reps"
                          type="range"
                          min={1}
                          max={12}
                          value={liftReps}
                          onChange={(e) => setLiftReps(Number(e.target.value))}
                          className="mt-2 h-3 w-full cursor-pointer appearance-none rounded-lg bg-neutral-500/25 accent-[#E5BE7D]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 lg:col-span-6">
                      <div>
                        <div className="font-mono text-[11px] text-[var(--accent)]">
                          STRENGTH ZONES (EPLEY FORMULA)
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div className="gloss-panel rounded-xl p-3.5">
                            <div className="text-xs text-[var(--text-muted)]">Estimated 1RM</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                              {oneRepMaxGuide.oneRM} kg
                            </div>
                          </div>
                          <div className="gloss-panel rounded-xl p-3.5">
                            <div className="text-xs text-[var(--text-muted)]">Strength (85%)</div>
                            <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
                              {oneRepMaxGuide.strength85} kg
                            </div>
                          </div>
                          <div className="gloss-panel rounded-xl p-3.5">
                            <div className="text-xs text-[var(--text-muted)]">Hypertrophy (75%)</div>
                            <div className="mt-1 font-mono text-xl font-semibold text-[var(--text-main)] tabular-nums">
                              {oneRepMaxGuide.hypertrophy75} kg
                            </div>
                          </div>
                          <div className="gloss-panel rounded-xl p-3.5">
                            <div className="text-xs text-[var(--text-muted)]">Endurance (60%)</div>
                            <div className="mt-1 font-mono text-xl font-semibold text-[var(--text-main)] tabular-nums">
                              {oneRepMaxGuide.endurance60} kg
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                        <MagneticButton
                          variant="primary"
                          onClick={() =>
                            handleSelectTopicToContact(
                              '1-on-1 Personal Coaching',
                              `Hi ${activeProfile.fullName}, I want 1-on-1 strength & form coaching at ${activeProfile.academy} (current top lift ${liftWeight} kg × ${liftReps} reps).`
                            )
                          }
                          className="w-full py-3"
                        >
                          Start 1-on-1 Strength Coaching
                          <ArrowRight className="h-4 w-4" />
                        </MagneticButton>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </section>
        )}

        {/* ===================================================================
            10. COMPACT GALLERY & MEMBER STORIES (#gallery + #stories)
           =================================================================== */}
        {activeSections.showGallery && (
        <section id="gallery" className="border-b border-[var(--border-subtle)] bg-[var(--bg-page)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
              <div>
                <div className="font-mono text-xs font-medium text-[var(--accent)]">
                  07. Coach Showcase
                </div>
                <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                  Finisher Pandey in Action
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)] sm:text-sm">
                Swipe or use the arrows to browse · Tap a photo to enlarge.
              </p>
            </div>

            <div
              className="mt-6"
              onTouchStart={(e) => {
                galleryTouchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (galleryTouchStartXRef.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? galleryTouchStartXRef.current;
                const delta = endX - galleryTouchStartXRef.current;
                galleryTouchStartXRef.current = null;
                if (Math.abs(delta) > 45) {
                  if (delta < 0) handleNextGallery();
                  else handlePrevGallery();
                }
              }}
            >
              <div className="overflow-hidden rounded-2xl">
                <div
                  className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                  style={{ transform: `translate3d(-${activeGalleryIdx * 100}%, 0, 0)` }}
                >
                  {GALLERY_ITEMS.map((item) => (
                    <article key={item.id} className="gloss-panel grid w-full shrink-0 overflow-hidden rounded-2xl border-[var(--border-gold)] md:grid-cols-2">
                      <button
                        type="button"
                        data-cursor="card"
                        onClick={() => setLightboxImage(item)}
                        aria-label={`Enlarge photo: ${item.title}`}
                        className="group relative block aspect-[4/5] w-full overflow-hidden bg-[#0D0F14] text-left md:aspect-auto md:min-h-[460px]"
                      >
                        <CoachPhoto
                          src={item.src}
                          alt={item.alt}
                          fallbackTitle={item.title}
                          loading={activeGalleryIdx === GALLERY_ITEMS.findIndex((photo) => photo.id === item.id) ? 'eager' : 'lazy'}
                          width={720}
                          height={960}
                          className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025] ${item.zoomClass}`}
                        />
                        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                        <span className="absolute right-4 bottom-4 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                          <Maximize2 className="mr-1.5 inline h-3.5 w-3.5 text-[#E5BE7D]" />Tap to enlarge
                        </span>
                      </button>
                      <div className="flex min-h-[210px] flex-col justify-between p-5 sm:p-8 md:p-10">
                        <div>
                          <div className="font-mono text-xs font-medium text-[var(--accent)]">COACH SHOWCASE · {String(activeGalleryIdx + 1).padStart(2, '0')}</div>
                          <h3 className="mt-3 font-display text-2xl font-bold leading-tight text-[var(--text-main)] sm:text-3xl">{item.title}</h3>
                          <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--text-sub)] sm:text-base">{item.caption}</p>
                        </div>
                        <div className="mt-8 flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
                          <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">{String(activeGalleryIdx + 1).padStart(2, '0')} <span className="px-1 text-[var(--accent)]">/</span> {String(GALLERY_ITEMS.length).padStart(2, '0')}</span>
                          <div className="flex gap-2">
                            <button type="button" onClick={handlePrevGallery} aria-label="Previous coach photo" className="gloss-panel inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--text-main)] transition hover:border-[var(--border-gold)] hover:text-[var(--accent)]"><ChevronLeft className="h-5 w-5" /></button>
                            <button type="button" onClick={handleNextGallery} aria-label="Next coach photo" className="gloss-gold-btn inline-flex h-11 w-11 items-center justify-center rounded-full !p-0"><ChevronRight className="h-5 w-5" /></button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Choose a coach photo">
                {GALLERY_ITEMS.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Show photo ${index + 1}: ${item.title}`}
                    aria-current={index === activeGalleryIdx ? 'true' : undefined}
                    onClick={() => setActiveGalleryIdx(index)}
                    className={`h-2.5 rounded-full transition-all motion-reduce:transition-none ${index === activeGalleryIdx ? 'w-8 bg-[var(--accent)]' : 'w-2.5 bg-white/25 hover:bg-white/50'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Member Testimonials Carousel */}
        {activeSections.showStories && (
        <section
          id="stories"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] py-10 sm:py-13"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-5 border-b border-[var(--border-subtle)] pb-6 lg:flex-row lg:items-end">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-medium text-[var(--accent)]">
                    <span>08. Member Proof &amp; Success Stories</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">5.0 ★ Justdial Facility Rating</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl text-balance">
                    Paradise Fight Club Nashik Stories
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    className="gloss-panel flex flex-wrap items-center gap-1 rounded-xl p-1"
                    role="tablist"
                    aria-label="Filter success stories"
                  >
                    {(
                      [
                        'All',
                        'Fat Loss & Nutrition',
                        'MMA & BJJ',
                        '1-on-1 & Kids',
                      ] as StoryCategory[]
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={storyFilter === cat}
                        onClick={() => setStoryFilter(cat)}
                        className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                          storyFilter === cat
                            ? 'gloss-gold-btn !min-h-[40px]'
                            : 'text-[var(--text-sub)] hover:text-[var(--text-main)]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setReviewError('');
                      setReviewModalOpen(true);
                    }}
                    className="gloss-panel inline-flex min-h-[44px] items-center gap-2 rounded-xl border-[var(--border-gold)] px-4 py-2 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-glow)] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Member Review
                  </button>
                </div>
              </div>
            </Reveal>

            {reviewToast && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border-gold)] bg-[var(--accent-glow)] px-4 py-2.5 text-xs font-medium text-[var(--text-main)]">
                <span>{reviewToast}</span>
                <button
                  type="button"
                  onClick={() => setReviewToast('')}
                  className="ml-3 text-[var(--accent)] underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div
              className="mt-7"
              onMouseEnter={() => setCarouselPaused(true)}
              onMouseLeave={() => setCarouselPaused(false)}
              onFocusCapture={() => setCarouselPaused(true)}
              onBlurCapture={() => setCarouselPaused(false)}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartXRef.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                const delta = endX - touchStartXRef.current;
                touchStartXRef.current = null;
                if (Math.abs(delta) > 45) {
                  if (delta < 0) handleNextStory();
                  else handlePrevStory();
                }
              }}
            >
              <div className="overflow-hidden rounded-2xl">
                <div
                  className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `translate3d(-${safeStoryIdx * 100}%, 0, 0)` }}
                >
                  {visibleStories.map((story) => (
                    <div key={story.id} className="w-full shrink-0 px-0.5">
                      <article className="gloss-panel grid gap-7 rounded-2xl border-[var(--border-gold)] p-5 sm:p-8 lg:grid-cols-12">
                        <div className="flex flex-col justify-between lg:col-span-7">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div
                                className="flex items-center gap-1"
                                aria-label={`${story.rating} out of 5 stars`}
                              >
                                {Array.from({ length: 5 }).map((_, starIdx) => (
                                  <Star
                                    key={starIdx}
                                    className={`h-4 w-4 ${
                                      starIdx < story.rating
                                        ? 'fill-[#E5BE7D] text-[#E5BE7D]'
                                        : 'text-[var(--text-muted)]'
                                    }`}
                                  />
                                ))}
                                <span className="ml-2 font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                                  {story.rating}.0 / 5
                                </span>
                              </div>

                              <div className="font-mono text-[11px] text-[var(--text-muted)]">
                                {story.program} · {story.duration} · {story.statusTag}
                              </div>
                            </div>

                            <Quote
                              aria-hidden="true"
                              className="mt-5 h-6 w-6 text-[var(--accent)] opacity-75"
                            />
                            <blockquote className="mt-2.5 font-serif text-xl leading-[1.32] text-[var(--text-main)] sm:text-3xl">
                              &ldquo;{story.quote}&rdquo;
                            </blockquote>
                          </div>

                          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
                            <div>
                              <div className="font-display text-lg font-bold text-[var(--text-main)]">
                                {story.name}
                              </div>
                              <div className="text-xs text-[var(--text-muted)]">{story.role}</div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleSelectTopicToContact(
                                  story.program,
                                  `Hi ${activeProfile.fullName} (${activeProfile.brandName}), I want to start ${story.program} at ${activeProfile.academy}, ${activeProfile.city}.`
                                )
                              }
                              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-80 whitespace-nowrap shrink-0"
                            >
                              Start Similar Program
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 lg:col-span-5">
                          <div>
                            <div className="font-mono text-[11px] font-semibold text-[var(--accent)] uppercase">
                              Before &amp; After Snapshot
                            </div>

                            <div className="mt-4 space-y-4">
                              <div>
                                <div className="text-xs font-semibold text-[var(--text-muted)]">
                                  Starting Point
                                </div>
                                <div className="mt-1 text-sm font-medium text-[var(--text-sub)]">
                                  {story.beforeState}
                                </div>
                              </div>

                              <div className="border-t border-[var(--border-subtle)] pt-3.5">
                                <div className="text-xs font-semibold text-[var(--accent)]">
                                  Achieved Outcome
                                </div>
                                <div className="mt-1 font-display text-lg font-bold text-[var(--text-main)]">
                                  {story.outcome}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                            <span>Paradise Fight Club · Nashik</span>
                            <span className="text-[var(--accent)]">{story.duration}</span>
                          </div>
                        </div>
                      </article>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  <span className="font-semibold text-[var(--accent)]">
                    {String(safeStoryIdx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">/</span>
                  <span>{String(visibleStories.length).padStart(2, '0')}</span>
                </div>

                <div className="flex items-center gap-1" role="tablist" aria-label="Slide selector">
                  {visibleStories.map((story, idx) => {
                    const active = idx === safeStoryIdx;
                    return (
                      <button
                        key={story.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`View story ${idx + 1}: ${story.name}`}
                        onClick={() => setActiveStoryIdx(idx)}
                        className="flex min-h-[44px] items-center justify-center px-1.5"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-all duration-200 ${
                            active
                              ? 'w-7 bg-[var(--accent)]'
                              : 'w-2 bg-[var(--border-subtle)] hover:bg-[var(--text-muted)]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevStory}
                    aria-label="Previous member story"
                    className="gloss-panel inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-main)] hover:border-[var(--border-gold)] hover:text-[var(--accent)]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStory}
                    aria-label="Next member story"
                    className="gloss-panel inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-main)] hover:border-[var(--border-gold)] hover:text-[var(--accent)]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* ===================================================================
            11. COMPACT FAQ + CONTACT US SECTION (#contact)
           =================================================================== */}
        <section id="contact" className="bg-luxury-grid border-b border-[var(--border-subtle)] py-10 sm:py-13">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-12">
              <Reveal className="lg:col-span-5 space-y-6">
                <div>
                  <div className="font-mono text-xs font-medium text-[var(--accent)]">
                    09. Message for Pricing &amp; Details
                  </div>
                  <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[var(--text-main)] sm:text-4xl">
                    Contact Us
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-sub)]">
                    Connect directly with{' '}
                    <strong className="text-[var(--text-main)]">
                      {activeProfile.fullName} ({activeProfile.brandName})
                    </strong>{' '}
                    for fees, coaching slots, 1-on-1 personal training, fat-loss diet plans, or
                    kids &amp; fight-prep sessions.
                  </p>
                </div>

                <div className="gloss-panel space-y-4 rounded-2xl border-[var(--border-gold)] p-5">
                  <div className="flex items-start gap-3.5 border-b border-[var(--border-subtle)] pb-3.5">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                    <div>
                      <div className="text-xs text-[var(--text-muted)]">Academy Address</div>
                      <div className="mt-0.5 text-sm font-semibold text-[var(--text-main)]">
                        {activeProfile.academy} · {activeProfile.address}
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${activeProfile.academy} ${activeProfile.address}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        <span>Open Directions in Google Maps</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>

                  <div className="grid gap-3 border-b border-[var(--border-subtle)] pb-3.5 sm:grid-cols-2">
                    <div className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div>
                        <div className="text-[11px] text-[var(--text-muted)]">WhatsApp &amp; Phone</div>
                        <a
                          href={`tel:+${activeProfile.whatsappRaw}`}
                          className="mt-0.5 inline-flex min-h-[36px] items-center font-mono text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent)] tabular-nums"
                        >
                          {activeProfile.phoneDisplay}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Instagram className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <div>
                        <div className="text-[11px] text-[var(--text-muted)]">Instagram</div>
                        <a
                          href={activeProfile.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex min-h-[36px] items-center text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent)]"
                        >
                          {activeProfile.instagramHandle}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs text-[var(--text-sub)]">
                    <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <a
                      href={`mailto:${activeProfile.email}`}
                      className="break-all font-medium hover:text-[var(--accent)]"
                    >
                      {activeProfile.email}
                    </a>
                  </div>

                  <a
                    href={buildWhatsAppLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gloss-gold-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Message for Pricing on WhatsApp
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>

                {/* Compact FAQ Accordion */}
                {activeFaqs.length > 0 && (
                <div className="gloss-panel divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl">
                  <div className="flex items-center gap-2 px-4 py-3 font-mono text-[11px] font-semibold text-[var(--accent)]">
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>QUICK FAQ</span>
                  </div>
                  {activeFaqs.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div key={faq.id || faq.q}>
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/[0.03]"
                        >
                          <span className="text-xs font-semibold text-[var(--text-main)] sm:text-sm">
                            {faq.q}
                          </span>
                          <Plus
                            className={`h-4 w-4 shrink-0 text-[var(--accent)] transition-transform duration-200 ${
                              isOpen ? 'rotate-45' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-3.5 text-xs leading-relaxed text-[var(--text-sub)]">
                            {faq.a.replace(/(\+91\s*)?86006\s*38851/gi, activeProfile.phoneDisplay)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </Reveal>

              <Reveal delay={80} className="lg:col-span-7">
                <div className="gloss-panel rounded-2xl p-5 sm:p-8">
                  {contactSent ? (
                    <div className="py-6">
                      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-gold)] bg-[var(--accent-glow)] text-[var(--accent)]">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-display text-3xl font-bold text-[var(--text-main)]">
                        Saved &amp; Ready to Send, {contactForm.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text-sub)]">
                        Your inquiry for{' '}
                        <strong className="text-[var(--text-main)]">{contactForm.topic}</strong> has
                        been logged for Coach {activeProfile.fullName}. Tap below to message directly on WhatsApp (
                        {activeProfile.phoneDisplay}) or via email.
                      </p>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <a
                          href={buildWhatsAppLink()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gloss-gold-btn inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold whitespace-nowrap"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Send on WhatsApp
                        </a>
                        <a
                          href={`mailto:${activeProfile.email}?subject=${encodeURIComponent(
                            `Coaching Inquiry: ${contactForm.topic}`
                          )}&body=${encodeURIComponent(
                            `Name: ${contactForm.name}\nPhone: ${contactForm.phone}\nProgram: ${contactForm.topic}\nPreferred Timing: ${contactForm.preferredBatch || 'Flexible'}\n\n${contactForm.message}`
                          )}`}
                          className="gloss-panel inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-[var(--text-main)] hover:border-[var(--border-gold)]"
                        >
                          <Mail className="h-4 w-4 text-[var(--accent)]" />
                          Send Email
                        </a>
                        <button
                          type="button"
                          onClick={() => setContactSent(false)}
                          className="min-h-[48px] rounded-xl border border-[var(--border-subtle)] px-5 py-3.5 text-sm font-semibold text-[var(--text-sub)] hover:text-[var(--text-main)]"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={(e) => void handleContactSubmit(e)} noValidate className="space-y-4">
                      <div className="border-b border-[var(--border-subtle)] pb-4">
                        <h3 className="font-display text-2xl font-bold text-[var(--text-main)]">
                          Send Us a Message
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Ask about pricing, timings, 1-on-1 coaching, fat loss plans, kids batches,
                          or martial arts styles.
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="contactName"
                            className="block text-xs font-semibold text-[var(--text-main)]"
                          >
                            Your Name *
                          </label>
                          <input
                            id="contactName"
                            type="text"
                            maxLength={80}
                            aria-invalid={Boolean(contactErrors.name)}
                            value={contactForm.name}
                            onChange={(e) => {
                              setContactForm((p) => ({
                                ...p,
                                name: sanitizeInput(e.target.value, 80),
                              }));
                              setContactErrors((p) => ({ ...p, name: undefined }));
                            }}
                            placeholder="Enter your name"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                          />
                          {contactErrors.name && (
                            <p className="mt-1 text-xs text-[var(--accent)]">{contactErrors.name}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="contactPhone"
                            className="block text-xs font-semibold text-[var(--text-main)]"
                          >
                            WhatsApp / Mobile Number *
                          </label>
                          <input
                            id="contactPhone"
                            type="tel"
                            maxLength={20}
                            aria-invalid={Boolean(contactErrors.phone)}
                            value={contactForm.phone}
                            onChange={(e) => {
                              setContactForm((p) => ({
                                ...p,
                                phone: sanitizeInput(e.target.value, 20),
                              }));
                              setContactErrors((p) => ({ ...p, phone: undefined }));
                            }}
                            placeholder="+91 98XXX XXXXX"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 font-mono text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                          />
                          {contactErrors.phone && (
                            <p className="mt-1 text-xs text-[var(--accent)]">{contactErrors.phone}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="contactTopic"
                            className="block text-xs font-semibold text-[var(--text-main)]"
                          >
                            Program / Inquiry Topic
                          </label>
                          <select
                            id="contactTopic"
                            value={contactForm.topic}
                            onChange={(e) =>
                              setContactForm((p) => ({ ...p, topic: e.target.value }))
                            }
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-base text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                          >
                            {activePrograms.map((prog) => (
                              <option key={prog.id} value={prog.title}>
                                {prog.title}
                              </option>
                            ))}
                            <option value="Fees & Coaching Details">Fees &amp; Coaching Details</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="contactBatch"
                            className="block text-xs font-semibold text-[var(--text-main)]"
                          >
                            Preferred Session Time
                          </label>
                          <select
                            id="contactBatch"
                            value={contactForm.preferredBatch}
                            onChange={(e) =>
                              setContactForm((p) => ({ ...p, preferredBatch: e.target.value }))
                            }
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-base text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                          >
                            <option value="">Flexible / Ask Coach</option>
                            {activeSections.showSchedule ? (
                              liveBatches.map((b) => (
                                <option key={b.id} value={`${b.dayGroup} · ${b.timeSlot}`}>
                                  {b.dayGroup} · {b.timeSlot}
                                </option>
                              ))
                            ) : (
                              <>
                                <option value="Morning Session">Morning Session</option>
                                <option value="Evening Session">Evening Session</option>
                                <option value="Weekend Session">Weekend Session</option>
                              </>
                            )}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="contactMessage"
                          className="block text-xs font-semibold text-[var(--text-main)]"
                        >
                          Your Message / Goals
                        </label>
                        <textarea
                          id="contactMessage"
                          rows={3}
                          maxLength={500}
                          value={contactForm.message}
                          onChange={(e) =>
                            setContactForm((p) => ({
                              ...p,
                              message: sanitizeInput(e.target.value, 500),
                            }))
                          }
                          placeholder="Share your goals (fat loss, 1-on-1 gym coaching, kids batch, MMA/BJJ) or ask for pricing..."
                          className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                        />
                      </div>

                      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                        <MagneticButton
                          type="submit"
                          variant="primary"
                          disabled={contactSaving}
                          className="flex-1 py-3.5"
                        >
                          {contactSaving ? 'Saving Inquiry...' : 'Save & Message Coach'}
                          <ArrowRight className="h-4 w-4" />
                        </MagneticButton>

                        <a
                          href={buildWhatsAppLink()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gloss-panel inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--border-gold)] whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
                          Instant WhatsApp
                        </a>
                      </div>
                    </form>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          STICKY MOBILE BOTTOM ACTION DOCK (THUMB-FRIENDLY INSTAGRAM CONVERSION)
         ===================================================================== */}
      <nav
        aria-label="Mobile quick actions"
        className="fixed inset-x-0 bottom-0 z-[88] border-t border-[var(--border-gold)] bg-[var(--bg-surface-strong)]/95 px-2 pt-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom))] backdrop-blur-xl md:hidden"
      >
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => scrollToSection('programs')}
            className="flex min-h-[44px] flex-col items-center justify-center rounded-xl text-[10px] font-semibold text-[var(--text-sub)] hover:text-[var(--accent)]"
          >
            <Dumbbell className="h-4 w-4 text-[var(--accent)]" />
            <span className="mt-0.5">Programs</span>
          </button>

          <a
            href={`tel:+${activeProfile.whatsappRaw}`}
            className="flex min-h-[44px] flex-col items-center justify-center rounded-xl text-[10px] font-semibold text-[var(--text-sub)] hover:text-[var(--accent)]"
          >
            <Phone className="h-4 w-4 text-[var(--accent)]" />
            <span className="mt-0.5">Call</span>
          </a>

          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="gloss-gold-btn flex min-h-[44px] flex-col items-center justify-center rounded-xl text-[10px] font-bold"
          >
            <Bot className="h-4 w-4" />
            <span className="mt-0.5">AI Coach</span>
          </button>

          <a
            href={buildWhatsAppLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] flex-col items-center justify-center rounded-xl text-[10px] font-semibold text-[var(--text-sub)] hover:text-[var(--accent)]"
          >
            <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
            <span className="mt-0.5">WhatsApp</span>
          </a>
        </div>
      </nav>

      {/* =====================================================================
          ENTRY PHONE GATE & APPEARANCE MODAL
         ===================================================================== */}
      {!showPreloader && entryModalOpen && (
        <div
          className="fixed inset-0 z-[98] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="entry-modal-title"
        >
          <div className="gloss-panel relative w-full max-w-md rounded-3xl border-[var(--border-gold)] p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FinisherLogo size={42} />
                <div>
                  <div className="font-display text-sm font-bold text-[var(--text-main)] uppercase">
                    {activeProfile.brandName}
                  </div>
                  <div className="font-mono text-[10px] text-[var(--accent)] uppercase">
                    {activeProfile.academy} · {activeProfile.city}
                  </div>
                </div>
              </div>
              <ThemeToggle mode={themeMode} onChange={setThemeMode} compact />
            </div>

            <h2
              id="entry-modal-title"
              className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[var(--text-main)]"
            >
              Welcome to {activeProfile.academy}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-sub)]">
              Enter your WhatsApp or phone number to unlock fast callback &amp; fee details from
              Coach <strong className="text-[var(--text-main)]">{activeProfile.fullName}</strong>.
            </p>

            <form onSubmit={handleEntrySubmit} noValidate className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="entryNameInput"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  Your Name (Optional)
                </label>
                <input
                  id="entryNameInput"
                  type="text"
                  maxLength={80}
                  value={entryName}
                  onChange={(e) => setEntryName(sanitizeInput(e.target.value, 80))}
                  placeholder="e.g. Rohan Patil"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="entryPhoneInput"
                  className="block text-xs font-semibold text-[var(--text-main)]"
                >
                  WhatsApp / Phone Number *
                </label>
                <input
                  id="entryPhoneInput"
                  type="tel"
                  maxLength={20}
                  autoFocus
                  value={entryPhone}
                  onChange={(e) => {
                    setEntryPhone(sanitizeInput(e.target.value, 20));
                    if (entryError) setEntryError('');
                  }}
                  placeholder="+91 98XXX XXXXX"
                  className="mt-1 min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 font-mono text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
                />
                {entryError && <p className="mt-1 text-xs text-[var(--accent)]">{entryError}</p>}
              </div>

              <div className="pt-1 flex flex-col gap-2">
                <button
                  type="submit"
                  className="gloss-gold-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  Enter Website &amp; Save Number
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={handleSkipEntry}
                  className="min-h-[40px] w-full rounded-xl text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-main)]"
                >
                  Skip for now &amp; browse site →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          GEMINI AI COACH + AUTO-QUALIFICATION BOT (MOBILE & DESKTOP)
         ===================================================================== */}
      <div className="fixed right-4 bottom-20 z-[92] sm:right-6 md:bottom-6">
        {chatOpen ? (
          <div
            role="dialog"
            aria-label="Finisher Pandey AI Coach Chat"
            className="gloss-panel flex h-[min(560px,calc(100vh-6rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border-[var(--border-gold)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-gold)] bg-black shadow-[0_0_16px_rgba(212,180,131,.2)]">
                  <img
                    src="/assets/optimized/finisher-danger-logo.webp"
                    alt="Finisher Pandey logo"
                    className="h-full w-full object-contain p-1"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text-main)]">
                    <span>Ask Coach Avinash</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  </div>
                  <div className="font-mono text-[10px] text-[var(--accent)]">
                    Friendly training guidance · Nashik
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close AI chat"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--border-gold)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'gloss-gold-btn rounded-br-sm font-medium'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-main)] rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'assistant' ? renderChatText(msg.text) : msg.text}
                  </div>
                </div>
              ))}

              {/* Qualified Goal & Prefilled WhatsApp Summary Card */}
              {aiQualification?.readyToSend && (
                <div className="rounded-2xl border border-[var(--border-gold)] bg-[var(--accent-glow)] p-3.5 text-xs">
                  <div className="flex items-center justify-between font-mono text-[10px] font-semibold text-[var(--accent)]">
                    <span>QUALIFIED INQUIRY READY</span>
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                  <div className="mt-1.5 space-y-1 text-[var(--text-main)]">
                    {aiQualification.goal && (
                      <div>
                        <strong>Goal:</strong> {aiQualification.goal}
                      </div>
                    )}
                    {aiQualification.recommendedProgram && (
                      <div>
                        <strong>Best Track:</strong> {aiQualification.recommendedProgram}
                      </div>
                    )}
                    {(aiQualification.experienceLevel || aiQualification.preferredTiming) && (
                      <div className="text-[var(--text-sub)]">
                        {[aiQualification.experienceLevel, aiQualification.preferredTiming]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>

                  {!savedVisitorPhone && (
                    <input
                      type="tel"
                      maxLength={20}
                      value={inlineQualPhone}
                      onChange={(e) => setInlineQualPhone(sanitizeInput(e.target.value, 20))}
                      placeholder="Optional: Add phone for Coach callback"
                      className="mt-2 min-h-[36px] w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-2.5 font-mono text-[11px] text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
                    />
                  )}

                  {qualSavedMsg && (
                    <div className="mt-1.5 text-[11px] font-medium text-emerald-400">
                      {qualSavedMsg}
                    </div>
                  )}

                  <a
                    href={buildWhatsAppLink(
                      aiQualification.whatsappSummary ||
                        `Hello Coach ${activeProfile.fullName}, I want ${aiQualification.recommendedProgram || 'coaching'} for ${aiQualification.goal || 'fitness'} (${aiQualification.preferredTiming || 'flexible timing'}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleSaveQualifiedLead}
                    className="gloss-gold-btn mt-2.5 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Send Summary to Coach on WhatsApp
                  </a>
                </div>
              )}

              {chatLoading && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:140ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:280ms]" />
                  </div>
                </div>
              )}

              {chatError && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-[var(--text-main)]">
                  <div>{chatError}</div>
                  <a
                    href={buildWhatsAppLink(
                      `Hi Coach ${activeProfile.fullName}, I have a question from your website.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[var(--accent)] underline"
                  >
                    Message directly on WhatsApp →
                  </a>
                </div>
              )}

              {!chatLoading && suggestedChips.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {suggestedChips.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleSendChat(q)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-sub)] transition-colors hover:border-[var(--border-gold)] hover:text-[var(--accent)]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendChat();
              }}
              className="border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={800}
                  value={chatInput}
                  onChange={(e) => setChatInput(sanitizeInput(e.target.value, 800))}
                  placeholder={
                    isRecordingVoice ? 'Listening... speak your goal now' : 'Tell me your fitness or martial arts goal...'
                  }
                  className={`min-h-[42px] flex-1 rounded-xl border bg-[var(--bg-page)] px-3.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none ${
                    isRecordingVoice
                      ? 'border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]'
                      : 'border-[var(--border-subtle)] focus:border-[var(--accent)]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  aria-label="Voice input for AI Coach"
                  title="Speak your question (Voice AI)"
                  className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isRecordingVoice
                      ? 'border-red-500 bg-red-500/20 text-red-400 animate-pulse'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-muted)] hover:border-[var(--border-gold)] hover:text-[var(--accent)]'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
                <button
                  type="submit"
                  disabled={chatLoading || (!chatInput.trim() && !isRecordingVoice)}
                  aria-label="Send message to AI Coach"
                  className="gloss-gold-btn flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-[var(--text-muted)]">
                <span>Real guidance, quick reply</span>
                <a
                  href={buildWhatsAppLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                >
                  <MessageCircle className="h-3 w-3" />
                  WhatsApp Coach ({activeProfile.phoneDisplay})
                </a>
              </div>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            aria-label="Open Finisher AI Coach Chat"
            className="gloss-gold-btn hidden h-13 items-center gap-2.5 rounded-2xl px-5 text-sm font-bold shadow-2xl md:flex"
          >
            <Bot className="h-5 w-5" />
            <span>Ask the Coach</span>
          </button>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
        >
          <div
            className="gloss-panel relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border-[var(--border-gold)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close photo"
              className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/85 text-white hover:border-[#E5BE7D]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="max-h-[72vh] overflow-hidden bg-[#07080C]">
              <CoachPhoto
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                fallbackTitle={lightboxImage.title}
                loading="eager"
                width={720}
                height={960}
                className="mx-auto max-h-[72vh] w-auto object-contain"
              />
            </div>
            <div className="border-t border-[var(--border-subtle)] p-5">
              <div className="font-display text-lg font-bold text-[var(--text-main)]">
                {lightboxImage.title}
              </div>
              <p className="mt-1 text-xs text-[var(--text-sub)]">{lightboxImage.caption}</p>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Review Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-[97] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setReviewModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          <div
            className="gloss-panel relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border-[var(--border-gold)] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <div className="font-mono text-xs text-[var(--accent)]">
                  PARADISE FIGHT CLUB · NASHIK
                </div>
                <h2
                  id="review-modal-title"
                  className="mt-1 font-display text-2xl font-bold text-[var(--text-main)]"
                >
                  Share Your Success Story
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                aria-label="Close review form"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--border-gold)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddMemberReview(e)} noValidate className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="revName" className="block text-xs font-semibold text-[var(--text-main)]">
                    Your Name *
                  </label>
                  <input
                    id="revName"
                    type="text"
                    maxLength={60}
                    value={reviewForm.name}
                    onChange={(e) => {
                      setReviewForm((p) => ({ ...p, name: sanitizeInput(e.target.value, 60) }));
                      if (reviewError) setReviewError('');
                    }}
                    placeholder="e.g. Rohan Deshmukh"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="revRole" className="block text-xs font-semibold text-[var(--text-main)]">
                    Profession / Area
                  </label>
                  <input
                    id="revRole"
                    type="text"
                    maxLength={80}
                    value={reviewForm.role}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, role: sanitizeInput(e.target.value, 80) }))
                    }
                    placeholder="e.g. Student · Mahatma Nagar"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="revCategory" className="block text-xs font-semibold text-[var(--text-main)]">
                    Training Track
                  </label>
                  <select
                    id="revCategory"
                    value={reviewForm.category}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, category: e.target.value as ReviewCategory }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="Fat Loss">Fat Loss</option>
                    <option value="MMA & BJJ">MMA &amp; BJJ</option>
                    <option value="Self-Defense">Self-Defense</option>
                    <option value="Kids Batch">Kids Batch</option>
                    <option value="Strength & Conditioning">Strength &amp; Conditioning</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="revDuration" className="block text-xs font-semibold text-[var(--text-main)]">
                    Duration Trained
                  </label>
                  <input
                    id="revDuration"
                    type="text"
                    maxLength={40}
                    value={reviewForm.duration}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, duration: sanitizeInput(e.target.value, 40) }))
                    }
                    placeholder="e.g. 16 Weeks"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="block text-xs font-semibold text-[var(--text-main)]">Rating</div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewForm((p) => ({ ...p, rating: num }))}
                      aria-label={`Rate ${num} stars`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)]"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          num <= reviewForm.rating
                            ? 'fill-[#E5BE7D] text-[#E5BE7D]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="revBefore" className="block text-xs font-semibold text-[var(--text-main)]">
                    Starting Point (Optional)
                  </label>
                  <input
                    id="revBefore"
                    type="text"
                    maxLength={80}
                    value={reviewForm.beforeState}
                    onChange={(e) =>
                      setReviewForm((p) => ({
                        ...p,
                        beforeState: sanitizeInput(e.target.value, 80),
                      }))
                    }
                    placeholder="e.g. 88 kg, zero stamina"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="revOutcome" className="block text-xs font-semibold text-[var(--text-main)]">
                    Result Achieved (Optional)
                  </label>
                  <input
                    id="revOutcome"
                    type="text"
                    maxLength={80}
                    value={reviewForm.outcome}
                    onChange={(e) =>
                      setReviewForm((p) => ({
                        ...p,
                        outcome: sanitizeInput(e.target.value, 80),
                      }))
                    }
                    placeholder="e.g. Lost 10 kg cleanly"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="revQuote" className="block text-xs font-semibold text-[var(--text-main)]">
                  Your Experience with Finisher Pandey *
                </label>
                <textarea
                  id="revQuote"
                  rows={3}
                  maxLength={360}
                  value={reviewForm.quote}
                  onChange={(e) => {
                    setReviewForm((p) => ({ ...p, quote: sanitizeInput(e.target.value, 360) }));
                    if (reviewError) setReviewError('');
                  }}
                  placeholder="Share how training or nutrition coaching at Paradise Fight Club helped you..."
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {reviewError && <p className="text-xs text-[var(--accent)]">{reviewError}</p>}

              <button
                type="submit"
                disabled={reviewSubmitting}
                className="gloss-gold-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {reviewSubmitting ? 'Submitting Review...' : 'Submit Member Review'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Coach Admin Studio (Full-Screen CMS + Leads + Biometrics) */}
      {adminModalOpen && (
        <Suspense fallback={
          <div role="status" aria-live="polite" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 text-sm text-white backdrop-blur-sm">
            Opening Coach Admin…
          </div>
        }>
          <CoachAdminModal
            open={adminModalOpen}
            onClose={() => {
              setAdminModalOpen(false);
              setCoachWelcomeVisible(isCoachAdmin);
            }}
            liveContent={siteContent}
            cloudUser={authUser}
            isCloudAdmin={isCoachAdmin}
            onContentSaved={(updated) => {
              setSiteContent(updated);
              if (updated.batches && updated.batches.length > 0) {
                setLiveBatches(updated.batches);
              }
            }}
            onPublicDataUpdated={() => void refreshPublicFirestoreData()}
          />
        </Suspense>
      )}

      {/* Google Ads Compliance Legal Modal */}
      {activeLegalDoc && (
        <div
          className="fixed inset-0 z-[96] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setActiveLegalDoc(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeLegalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
        >
          <div
            className="gloss-panel relative max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-[var(--border-gold)] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <div className="font-mono text-xs text-[var(--accent)] uppercase">
                  {activeProfile.brandName} · {activeProfile.academy}
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[var(--text-main)]">
                  {activeLegalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalDoc(null)}
                aria-label="Close legal dialog"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--border-gold)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeLegalDoc === 'privacy' ? (
              <div className="mt-5 space-y-4 text-sm leading-relaxed text-[var(--text-sub)]">
                <p>
                  <strong className="text-[var(--text-main)]">1. Information You Provide:</strong>{' '}
                  When you contact {activeProfile.brandName} ({activeProfile.fullName}) at{' '}
                  {activeProfile.academy} via the entry prompt, Contact Us form, AI Coach, WhatsApp
                  ({activeProfile.phoneDisplay}), or email ({activeProfile.email}), we store only the
                  name, contact number, and fitness goals you submit for coaching follow-up.
                </p>
                <p>
                  <strong className="text-[var(--text-main)]">2. How We Use Information:</strong>{' '}
                  Your details are used solely to answer inquiries regarding 1-on-1 personal
                  coaching, group MMA and BJJ classes, fat-loss nutrition plans, kids batches, and
                  scheduling at our {activeProfile.address} facility.
                </p>
                <p>
                  <strong className="text-[var(--text-main)]">3. Data Requests:</strong> You may
                  request deletion of any submitted inquiry anytime by emailing{' '}
                  <a href={`mailto:${activeProfile.email}`} className="text-[var(--accent)] underline">
                    {activeProfile.email}
                  </a>
                  .
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4 text-sm leading-relaxed text-[var(--text-sub)]">
                <p>
                  <strong className="text-[var(--text-main)]">
                    1. Coaching &amp; Academy Information:
                  </strong>{' '}
                  This website provides informational details about training programs coached by{' '}
                  {activeProfile.fullName} at {activeProfile.academy}, {activeProfile.address}.
                  Program fees and coaching availability are confirmed directly upon inquiry.
                </p>
                <p>
                  <strong className="text-[var(--text-main)]">
                    2. Health &amp; Nutrition Disclaimer:
                  </strong>{' '}
                  Calorie and protein figures shown in the Nutrition Blueprint tool and AI Coach
                  chat are general educational estimates, not medical advice. Consult a qualified
                  physician before beginning intense exercise if you have pre-existing medical
                  conditions.
                </p>
                <p>
                  <strong className="text-[var(--text-main)]">3. Contact:</strong> For any
                  questions regarding these terms, contact{' '}
                  <a href={`mailto:${activeProfile.email}`} className="text-[var(--accent)] underline">
                    {activeProfile.email}
                  </a>{' '}
                  or call {activeProfile.phoneDisplay}.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          12. FOOTER — FINISHER PANDEY + COACH ADMIN STUDIO ACCESS + LEGAL LINKS
         ===================================================================== */}
      <footer className="bg-[var(--bg-inset)] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <FinisherLogo size={44} />
              <div>
                <div className="font-display text-lg font-extrabold tracking-wide text-[var(--text-main)] uppercase">
                  {activeProfile.brandName}
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {activeProfile.fullName} · {activeProfile.academy} · {activeProfile.address}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-sub)] sm:gap-5">
              <a
                href={`tel:+${activeProfile.whatsappRaw}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-mono transition-colors hover:text-[var(--accent)]"
              >
                <Phone className="h-3.5 w-3.5 text-[var(--accent)]" />
                {activeProfile.phoneDisplay}
              </a>
              <a
                href={activeProfile.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 transition-colors hover:text-[var(--accent)]"
              >
                <Instagram className="h-3.5 w-3.5 text-[var(--accent)]" />
                {activeProfile.instagramHandle}
              </a>
              <button
                type="button"
                onClick={() => void openCoachAdmin()}
                disabled={adminEntryBusy}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-[var(--accent)] transition-opacity hover:opacity-80"
              >
                <Shield className="h-3.5 w-3.5" />
                Coach Admin
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-col justify-between gap-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} {activeProfile.brandName} · {activeProfile.academy}{' '}
              {activeProfile.city}.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <ThemeToggle mode={themeMode} onChange={setThemeMode} compact />
              <button
                type="button"
                onClick={() => setActiveLegalDoc('privacy')}
                className="min-h-[44px] px-1 text-xs underline transition-colors hover:text-[var(--text-main)]"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('terms')}
                className="min-h-[44px] px-1 text-xs underline transition-colors hover:text-[var(--text-main)]"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* 1-on-1 Trial Slot Booking Calendar Modal */}
      {trialModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setTrialModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="trial-modal-title"
        >
          <div
            className="gloss-panel relative w-full max-w-md rounded-3xl border-[var(--border-gold)] p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <div className="font-mono text-xs text-[var(--accent)] uppercase">
                  {activeProfile.academy} · {activeProfile.city}
                </div>
                <h3
                  id="trial-modal-title"
                  className="mt-1 font-display text-2xl font-bold text-[var(--text-main)]"
                >
                  Book 1-on-1 Trial Slot
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTrialModalOpen(false)}
                aria-label="Close trial modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] hover:border-[var(--border-gold)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {trialSuccessMsg ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-gold)] bg-[var(--accent-glow)] text-[var(--accent)]">
                  <Check className="h-6 w-6" />
                </div>
                <div className="font-display text-xl font-bold text-[var(--text-main)]">
                  Trial Slot Confirmed!
                </div>
                <p className="text-xs text-[var(--text-sub)]">{trialSuccessMsg}</p>
                <a
                  href={buildWhatsAppLink(
                    `Hello Coach ${activeProfile.fullName}, I have booked a 1-on-1 trial slot for "${trialProgramTitle}" on ${trialDate} at ${trialTime}. Looking forward to training at ${activeProfile.academy}!`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gloss-gold-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  <MessageCircle className="h-4 w-4" />
                  Message Coach on WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={(e) => void handleTrialSubmit(e)} noValidate className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-main)]">
                    Selected Training Program
                  </label>
                  <input
                    type="text"
                    disabled
                    value={trialProgramTitle}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs font-semibold text-[var(--accent)]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="trialDate" className="block text-xs font-semibold text-[var(--text-main)]">
                      Preferred Date *
                    </label>
                    <input
                      id="trialDate"
                      type="date"
                      value={trialDate}
                      onChange={(e) => setTrialDate(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="trialTime" className="block text-xs font-semibold text-[var(--text-main)]">
                      Time Slot *
                    </label>
                    <select
                      id="trialTime"
                      value={trialTime}
                      onChange={(e) => setTrialTime(e.target.value)}
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--text-main)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="06:30 AM – 08:00 AM (Morning)">06:30 AM – 08:00 AM (Morning)</option>
                      <option value="07:30 AM – 09:00 AM (Morning BJJ)">07:30 AM – 09:00 AM (Morning BJJ)</option>
                      <option value="05:00 PM – 06:00 PM (Kids Batch)">05:00 PM – 06:00 PM (Kids Batch)</option>
                      <option value="06:30 PM – 08:00 PM (Evening BJJ)">06:30 PM – 08:00 PM (Evening BJJ)</option>
                      <option value="07:00 PM – 08:30 PM (Evening MMA)">07:00 PM – 08:30 PM (Evening MMA)</option>
                      <option value="Flexible 1-on-1 Slot">Flexible 1-on-1 Slot</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="trialName" className="block text-xs font-semibold text-[var(--text-main)]">
                    Your Name *
                  </label>
                  <input
                    id="trialName"
                    type="text"
                    maxLength={80}
                    value={trialName}
                    onChange={(e) => {
                      setTrialName(sanitizeInput(e.target.value, 80));
                      if (trialError) setTrialError('');
                    }}
                    placeholder="Enter your full name"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="trialPhone" className="block text-xs font-semibold text-[var(--text-main)]">
                    WhatsApp / Mobile Number *
                  </label>
                  <input
                    id="trialPhone"
                    type="tel"
                    maxLength={20}
                    value={trialPhone}
                    onChange={(e) => {
                      setTrialPhone(sanitizeInput(e.target.value, 20));
                      if (trialError) setTrialError('');
                    }}
                    placeholder="+91 98XXX XXXXX"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 font-mono text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {trialError && <p className="text-xs text-red-400">{trialError}</p>}

                <button
                  type="submit"
                  disabled={trialSubmitting}
                  className="gloss-gold-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-50"
                >
                  <Calendar className="h-4 w-4" />
                  {trialSubmitting ? 'Booking Trial Slot...' : 'Confirm Trial Booking'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
