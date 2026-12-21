import React, { useState } from 'react';
import {
  Check,
  Database,
  Download,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Star,
  Swords,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  COACH_PHOTOS,
  DEFAULT_SITE_CONTENT,
  type AcademyProgram,
  type BatchSlotRecord,
  type FightingStyleItem,
  type MemberStory,
  type ProgramFilter,
  type SiteContentConfig,
  type StoryCategory,
} from '../data/cmsTypes';
import type { ReviewRecord, User } from '../lib/firebase';

const PHOTO_CHOICES: { key: string; label: string; src: string }[] = [
  { key: 'hero', label: 'Studio Portrait', src: COACH_PHOTOS.hero },
  { key: 'benchFocus', label: 'Gym Bench', src: COACH_PHOTOS.benchFocus },
  { key: 'physique', label: 'Physique & Nutrition', src: COACH_PHOTOS.physique },
  { key: 'turfPump', label: 'Turf Conditioning', src: COACH_PHOTOS.turfPump },
  { key: 'selfDefense', label: 'Self-Defense', src: COACH_PHOTOS.selfDefense },
  { key: 'kidsBatch', label: 'Kids Batch', src: COACH_PHOTOS.kidsBatch },
  { key: 'stage', label: 'Fight Stage', src: COACH_PHOTOS.stage },
  { key: 'gym', label: 'Weight Room', src: COACH_PHOTOS.gym },
];

const inputClass =
  'mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm';

const textareaClass =
  'mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-base text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:text-sm';

// ============================================================================
// 1. HERO, KPI STATS, ABOUT & SECTION VISIBILITY
// ============================================================================

export function HeroSectionsEditor({
  draft,
  onChange,
}: {
  draft: SiteContentConfig;
  onChange: (next: SiteContentConfig) => void;
}) {
  const toggleSection = (key: keyof SiteContentConfig['sections']) => {
    onChange({
      ...draft,
      sections: { ...draft.sections, [key]: !draft.sections[key] },
    });
  };

  const sectionItems: {
    key: keyof SiteContentConfig['sections'];
    title: string;
    note: string;
  }[] = [
    {
      key: 'showSchedule',
      title: 'Weekly Batch Timetable Section',
      note: 'Hidden right now as requested. Flip ON anytime later when you want to publish batch timings.',
    },
    {
      key: 'showHighlights',
      title: 'BJJ & Combat Video Highlights',
      note: 'Trimmed mat highlight reels with 0.5x slow-motion toggle.',
    },
    {
      key: 'showNutritionTools',
      title: 'Nutrition Blueprint, Program Matcher & 1RM Calculator',
      note: 'Interactive client fitness calculators section.',
    },
    {
      key: 'showGallery',
      title: 'Coach Action Photo Gallery',
      note: '6-photo showcase with enlarge lightbox.',
    },
    {
      key: 'showStories',
      title: 'Member Reviews & Success Stories',
      note: 'Verified transformation carousel and visitor review submission.',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Section Visibility Toggles */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
          Website Sections Visibility
        </h3>
        <p className="mt-1 text-xs text-[var(--text-sub)]">
          Turn website sections on or off instantly. Weekly Batch Timetable is kept off by default.
        </p>

        <div className="mt-4 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]">
          {sectionItems.map((item) => {
            const enabled = draft.sections[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-main)]">
                      {item.title}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        enabled ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      · {enabled ? 'Visible on Site' : 'Hidden'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{item.note}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => toggleSection(item.key)}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors ${
                    enabled
                      ? 'border-[var(--accent)] bg-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]'
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 rounded-full bg-[#07080C] shadow-sm transition-transform ${
                      enabled ? 'translate-x-7' : 'translate-x-1 bg-[var(--text-muted)]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hero Headlines & Buttons */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
          Hero Banner Text &amp; Action Buttons
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Top Tag Brand
            </label>
            <input
              type="text"
              maxLength={50}
              value={draft.hero.kickerBrand}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, kickerBrand: e.target.value } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Top Tag Academy
            </label>
            <input
              type="text"
              maxLength={70}
              value={draft.hero.kickerAcademy}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, kickerAcademy: e.target.value } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Top Tag Credentials
            </label>
            <input
              type="text"
              maxLength={70}
              value={draft.hero.kickerMeta}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, kickerMeta: e.target.value } })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Main Headline (Part 1)
            </label>
            <input
              type="text"
              maxLength={60}
              value={draft.hero.headlineName}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, headlineName: e.target.value } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Gold Highlight Headline (Part 2)
            </label>
            <input
              type="text"
              maxLength={60}
              value={draft.hero.headlineAccent}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, headlineAccent: e.target.value } })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-[var(--text-main)]">
            Hero Description Paragraph
          </label>
          <textarea
            rows={3}
            maxLength={360}
            value={draft.hero.subheadline}
            onChange={(e) =>
              onChange({ ...draft, hero: { ...draft.hero, subheadline: e.target.value } })
            }
            className={textareaClass}
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Primary Button Label
            </label>
            <input
              type="text"
              maxLength={36}
              value={draft.hero.primaryCtaLabel}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, primaryCtaLabel: e.target.value } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              WhatsApp Button Label
            </label>
            <input
              type="text"
              maxLength={36}
              value={draft.hero.secondaryCtaLabel}
              onChange={(e) =>
                onChange({ ...draft, hero: { ...draft.hero, secondaryCtaLabel: e.target.value } })
              }
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* 4 KPI Strip Counters */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
          Top 4 Highlight Stats
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {draft.kpis.map((kpi, idx) => (
            <div
              key={kpi.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
            >
              <div className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                Stat Box {idx + 1}
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                    Display Value
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={kpi.value}
                    onChange={(e) => {
                      const next = [...draft.kpis];
                      next[idx] = { ...kpi, value: e.target.value, numericEnd: undefined };
                      onChange({ ...draft, kpis: next });
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                    Caption Label
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={kpi.label}
                    onChange={(e) => {
                      const next = [...draft.kpis];
                      next[idx] = { ...kpi, label: e.target.value };
                      onChange({ ...draft, kpis: next });
                    }}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About & Philosophy */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
          Coach Philosophy, Quote &amp; Credentials
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              About Heading
            </label>
            <input
              type="text"
              maxLength={100}
              value={draft.about.heading}
              onChange={(e) =>
                onChange({ ...draft, about: { ...draft.about, heading: e.target.value } })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Coach Signature Quote
            </label>
            <input
              type="text"
              maxLength={220}
              value={draft.about.quote}
              onChange={(e) =>
                onChange({ ...draft, about: { ...draft.about, quote: e.target.value } })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-[var(--text-main)]">
            Coach Biography Summary
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={draft.about.bio}
            onChange={(e) =>
              onChange({ ...draft, about: { ...draft.about, bio: e.target.value } })
            }
            className={textareaClass}
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {draft.about.credentials.map((cred, idx) => (
            <div
              key={cred.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
            >
              <input
                type="text"
                maxLength={50}
                value={cred.label}
                onChange={(e) => {
                  const next = [...draft.about.credentials];
                  next[idx] = { ...cred, label: e.target.value };
                  onChange({ ...draft, about: { ...draft.about, credentials: next } });
                }}
                placeholder="Credential label"
                className="w-full bg-transparent text-xs font-semibold text-[var(--accent)] focus:outline-none"
              />
              <input
                type="text"
                maxLength={90}
                value={cred.value}
                onChange={(e) => {
                  const next = [...draft.about.credentials];
                  next[idx] = { ...cred, value: e.target.value };
                  onChange({ ...draft, about: { ...draft.about, credentials: next } });
                }}
                placeholder="Credential value"
                className="mt-1 w-full bg-transparent text-sm font-semibold text-[var(--text-main)] focus:outline-none"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 2. CONTACTS & CLUB PROFILE EDITOR
// ============================================================================

function toWhatsappDigits(raw: string, fallback: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return fallback;
}

function formatDisplayFromWhatsapp(digits: string): string {
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2)}`;
  }
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91 ${digits}`;
  }
  if (digits.length >= 7) {
    return `+${digits}`;
  }
  return digits;
}

export function ContactsProfileEditor({
  draft,
  onChange,
}: {
  draft: SiteContentConfig;
  onChange: (next: SiteContentConfig) => void;
}) {
  const [syncPhoneAndWa, setSyncPhoneAndWa] = useState(true);
  const p = draft.profile;

  const updateProfile = (
    patch: Partial<SiteContentConfig['profile']>,
    nextPhoneForFaqs?: string
  ) => {
    let nextFaqs = draft.faqs;
    if (nextPhoneForWa(p.phoneDisplay, nextPhoneForFaqs)) {
      nextFaqs = draft.faqs.map((f) => ({
        ...f,
        a: f.a.split(p.phoneDisplay).join(nextPhoneForFaqs!),
      }));
    }
    onChange({ ...draft, profile: { ...p, ...patch }, faqs: nextFaqs });
  };

  function nextPhoneForWa(prevDisplay: string, nextDisplay?: string): boolean {
    return Boolean(
      nextDisplay &&
        nextDisplay.trim().length >= 7 &&
        prevDisplay &&
        prevDisplay !== nextDisplay
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
              Phone, WhatsApp, Email &amp; Club Profile
            </h3>
            <p className="mt-1 text-xs text-[var(--text-sub)]">
              Changes here update Call buttons, WhatsApp links, Contact card, Footer, FAQ, and AI
              Coach responses across the site once saved.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-medium text-[var(--text-sub)]">
            <input
              type="checkbox"
              checked={syncPhoneAndWa}
              onChange={(e) => setSyncPhoneAndWa(e.target.checked)}
              className="h-4 w-4 accent-[#E5BE7D]"
            />
            <span>Auto-sync Call &amp; WhatsApp numbers</span>
          </label>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Display Phone Number (Shown on Site &amp; Call Link)
            </label>
            <input
              type="tel"
              maxLength={20}
              value={p.phoneDisplay}
              onChange={(e) => {
                const nextDisplay = e.target.value;
                const nextWa = syncPhoneAndWa
                  ? toWhatsappDigits(nextDisplay, p.whatsappRaw)
                  : p.whatsappRaw;
                updateProfile(
                  { phoneDisplay: nextDisplay, whatsappRaw: nextWa },
                  nextDisplay.replace(/\D/g, '').length >= 10 ? nextDisplay : undefined
                );
              }}
              placeholder="+91 8080269732"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              WhatsApp Number (Country code + digits, no +)
            </label>
            <input
              type="tel"
              maxLength={15}
              value={p.whatsappRaw}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 15);
                const nextDisplay =
                  syncPhoneAndWa && digits.length >= 10
                    ? formatDisplayFromWhatsapp(digits)
                    : p.phoneDisplay;
                updateProfile(
                  { whatsappRaw: digits, phoneDisplay: nextDisplay },
                  syncPhoneAndWa && digits.length >= 10 ? nextDisplay : undefined
                );
              }}
              placeholder="918080269732"
              className={`${inputClass} font-mono`}
            />
          </div>

          {/* Live Link Preview */}
          <div className="sm:col-span-2 rounded-xl border border-[var(--border-gold)] bg-[var(--bg-page)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="font-mono text-[10px] font-semibold text-[var(--accent)] uppercase">
                  Live Link Preview After Saving
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[var(--text-sub)]">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Call: <strong className="text-[var(--text-main)]">{p.phoneDisplay}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <MessageCircle className="h-3.5 w-3.5 text-[var(--accent)]" />
                    WhatsApp:{' '}
                    <strong className="text-[var(--text-main)]">wa.me/{p.whatsappRaw}</strong>
                  </span>
                </div>
              </div>

              {p.whatsappRaw.length >= 10 && (
                <a
                  href={`https://wa.me/${p.whatsappRaw}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gloss-panel inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--border-gold)]"
                >
                  <span>Test WhatsApp Link</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Contact Email
            </label>
            <input
              type="email"
              maxLength={100}
              value={p.email}
              onChange={(e) => updateProfile({ email: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Instagram Handle
            </label>
            <input
              type="text"
              maxLength={50}
              value={p.instagramHandle}
              onChange={(e) => updateProfile({ instagramHandle: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Instagram Profile Link
            </label>
            <input
              type="url"
              maxLength={200}
              value={p.instagramUrl}
              onChange={(e) => updateProfile({ instagramUrl: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Brand Name (Header &amp; Footer)
            </label>
            <input
              type="text"
              maxLength={50}
              value={p.brandName}
              onChange={(e) => updateProfile({ brandName: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Coach Full Name
            </label>
            <input
              type="text"
              maxLength={60}
              value={p.fullName}
              onChange={(e) => updateProfile({ fullName: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Academy / Gym Name
            </label>
            <input
              type="text"
              maxLength={70}
              value={p.academy}
              onChange={(e) => updateProfile({ academy: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              City / Locality Tag
            </label>
            <input
              type="text"
              maxLength={70}
              value={p.city}
              onChange={(e) => updateProfile({ city: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Academy Full Street Address
            </label>
            <input
              type="text"
              maxLength={160}
              value={p.address}
              onChange={(e) => updateProfile({ address: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 3. TRAINING PROGRAMS EDITOR (ADD / EDIT / DELETE + PHOTO SELECTOR)
// ============================================================================

export function ProgramsEditor({
  draft,
  onChange,
}: {
  draft: SiteContentConfig;
  onChange: (next: SiteContentConfig) => void;
}) {
  const [activeProgramId, setActiveProgramId] = useState<string>(
    draft.programs[0]?.id || ''
  );

  const selected =
    draft.programs.find((p) => p.id === activeProgramId) || draft.programs[0] || null;

  const updateProgram = (id: string, patch: Partial<AcademyProgram>) => {
    onChange({
      ...draft,
      programs: draft.programs.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const handleAddProgram = () => {
    const newId = `prog_${Date.now()}`;
    const idxStr = String(draft.programs.length + 1).padStart(2, '0');
    const created: AcademyProgram = {
      id: newId,
      index: idxStr,
      filterGroup: 'MMA & Grappling',
      title: 'New Training Program',
      subtitle: 'Paradise Fight Club Nashik',
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.hero,
      imageAlt: 'Paradise Fight Club training program',
      description: 'Describe what students learn and achieve in this training track.',
      highlights: ['Coach-led technique drills', 'Beginner-friendly progression'],
    };
    onChange({ ...draft, programs: [...draft.programs, created] });
    setActiveProgramId(newId);
  };

  const handleRemoveProgram = (id: string) => {
    if (draft.programs.length <= 1) return;
    const next = draft.programs
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, index: String(idx + 1).padStart(2, '0') }));
    onChange({ ...draft, programs: next });
    if (selected?.id === id) {
      setActiveProgramId(next[0]?.id || '');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[var(--text-main)]">
            Programs ({draft.programs.length})
          </h3>
          <button
            type="button"
            onClick={handleAddProgram}
            className="gloss-gold-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Program
          </button>
        </div>

        <div className="space-y-2">
          {draft.programs.map((prog) => {
            const isSel = prog.id === selected?.id;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() => setActiveProgramId(prog.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                  isSel
                    ? 'border-[var(--accent)] bg-[var(--accent-glow)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-gold)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                    {prog.index} · {prog.filterGroup}
                  </div>
                  <div className="truncate font-display text-sm font-bold text-[var(--text-main)]">
                    {prog.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="font-mono text-xs font-semibold text-[var(--accent)]">
                Editing Program {selected.index}
              </div>
              <h4 className="font-display text-xl font-bold text-[var(--text-main)]">
                {selected.title}
              </h4>
            </div>
            {draft.programs.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveProgram(selected.id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:border-red-500/50 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Program
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Program Title
              </label>
              <input
                type="text"
                maxLength={70}
                value={selected.title}
                onChange={(e) => updateProgram(selected.id, { title: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Category Filter Tab
              </label>
              <select
                value={selected.filterGroup}
                onChange={(e) =>
                  updateProgram(selected.id, {
                    filterGroup: e.target.value as Exclude<ProgramFilter, 'All'>,
                  })
                }
                className={inputClass}
              >
                <option value="Personal & Diet">Personal &amp; Diet</option>
                <option value="MMA & Grappling">MMA &amp; Grappling</option>
                <option value="Self-Defense & Kids">Self-Defense &amp; Kids</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Subtitle / Badge Line
              </label>
              <input
                type="text"
                maxLength={90}
                value={selected.subtitle}
                onChange={(e) => updateProgram(selected.id, { subtitle: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Pricing Label
              </label>
              <input
                type="text"
                maxLength={40}
                value={selected.feeLabel}
                onChange={(e) => updateProgram(selected.id, { feeLabel: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Program Description
            </label>
            <textarea
              rows={3}
              maxLength={360}
              value={selected.description}
              onChange={(e) => updateProgram(selected.id, { description: e.target.value })}
              className={textareaClass}
            />
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Key Highlights (one bullet point per line)
            </label>
            <textarea
              rows={3}
              value={selected.highlights.join('\n')}
              onChange={(e) =>
                updateProgram(selected.id, {
                  highlights: e.target.value.split('\n').slice(0, 6),
                })
              }
              className={textareaClass}
            />
          </div>

          <div className="mt-5">
            <div className="text-xs font-semibold text-[var(--text-main)]">
              Select Program Cover Photo
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {PHOTO_CHOICES.map((ch) => {
                const active = selected.image === ch.src;
                return (
                  <button
                    key={ch.key}
                    type="button"
                    onClick={() => updateProgram(selected.id, { image: ch.src })}
                    title={ch.label}
                    className={`overflow-hidden rounded-lg border text-center transition-all ${
                      active
                        ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                        : 'border-[var(--border-subtle)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={ch.src}
                      alt={ch.label}
                      className="h-12 w-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. FIGHTING STYLES EDITOR (ALL 10 DISCIPLINES + ADD NEW)
// ============================================================================

export function StylesEditor({
  draft,
  onChange,
}: {
  draft: SiteContentConfig;
  onChange: (next: SiteContentConfig) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(draft.fightingStyles[0]?.id || '');
  const selected =
    draft.fightingStyles.find((s) => s.id === selectedId) || draft.fightingStyles[0] || null;

  const updateStyle = (id: string, patch: Partial<FightingStyleItem>) => {
    onChange({
      ...draft,
      fightingStyles: draft.fightingStyles.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const handleAddStyle = () => {
    const newId = `style_${Date.now()}`;
    const num = String(draft.fightingStyles.length + 1).padStart(2, '0');
    const created: FightingStyleItem = {
      id: newId,
      num,
      name: 'New Martial Art',
      focus: 'Discipline Focus',
      overview: 'Describe how this discipline is trained at Paradise Fight Club Nashik.',
      keySkills: ['Core fundamentals', 'Live partner drilling', 'Sparring application'],
    };
    onChange({ ...draft, fightingStyles: [...draft.fightingStyles, created] });
    setSelectedId(newId);
  };

  const handleRemoveStyle = (id: string) => {
    if (draft.fightingStyles.length <= 1) return;
    const next = draft.fightingStyles
      .filter((s) => s.id !== id)
      .map((s, idx) => ({ ...s, num: String(idx + 1).padStart(2, '0') }));
    onChange({ ...draft, fightingStyles: next });
    if (selected?.id === id) setSelectedId(next[0]?.id || '');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[var(--text-main)]">
            Disciplines ({draft.fightingStyles.length})
          </h3>
          <button
            type="button"
            onClick={handleAddStyle}
            className="gloss-gold-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Style
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          {draft.fightingStyles.map((st) => {
            const active = st.id === selected?.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedId(st.id)}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-glow)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-gold)]'
                }`}
              >
                <Swords className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0">
                  <div className="font-mono text-[10px] font-semibold text-[var(--accent)]">
                    {st.num}
                  </div>
                  <div className="truncate text-xs font-bold text-[var(--text-main)] sm:text-sm">
                    {st.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="font-mono text-xs font-semibold text-[var(--accent)]">
                Discipline {selected.num}
              </div>
              <h4 className="font-display text-xl font-bold text-[var(--text-main)]">
                {selected.name}
              </h4>
            </div>
            {draft.fightingStyles.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveStyle(selected.id)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:border-red-500/50 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Discipline Name
              </label>
              <input
                type="text"
                maxLength={60}
                value={selected.name}
                onChange={(e) => updateStyle(selected.id, { name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Focus Headline
              </label>
              <input
                type="text"
                maxLength={90}
                value={selected.focus}
                onChange={(e) => updateStyle(selected.id, { focus: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Overview Description
            </label>
            <textarea
              rows={3}
              maxLength={360}
              value={selected.overview}
              onChange={(e) => updateStyle(selected.id, { overview: e.target.value })}
              className={textareaClass}
            />
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Key Skills Taught (one per line)
            </label>
            <textarea
              rows={3}
              value={selected.keySkills.join('\n')}
              onChange={(e) =>
                updateStyle(selected.id, {
                  keySkills: e.target.value.split('\n').slice(0, 6),
                })
              }
              className={textareaClass}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. REVIEWS MODERATION + FEATURED STORIES EDITOR
// ============================================================================

export function ReviewsAndStoriesEditor({
  draft,
  onChange,
  reviews,
  savingId,
  onReviewStatus,
  onDeleteReview,
}: {
  draft: SiteContentConfig;
  onChange: (next: SiteContentConfig) => void;
  reviews: ReviewRecord[];
  savingId: string | null;
  onReviewStatus: (id: string, status: 'published' | 'rejected') => void;
  onDeleteReview: (id: string) => void;
}) {
  const handleAddStory = () => {
    const newStory: MemberStory = {
      id: `story_${Date.now()}`,
      name: 'New Student Story',
      role: 'Nashik Member',
      category: 'MMA & BJJ',
      program: 'Group MMA & BJJ Classes',
      duration: '12 Weeks',
      rating: 5,
      beforeState: 'Beginner fitness level',
      outcome: 'Stronger stamina & technical confidence',
      quote: 'Training with Coach Avinash Pandey at Paradise Fight Club transformed my discipline.',
      statusTag: 'Verified Member Story',
    };
    onChange({ ...draft, stories: [newStory, ...draft.stories] });
  };

  const updateStory = (id: string, patch: Partial<MemberStory>) => {
    onChange({
      ...draft,
      stories: draft.stories.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeStory = (id: string) => {
    onChange({
      ...draft,
      stories: draft.stories.filter((s) => s.id !== id),
    });
  };

  return (
    <div className="space-y-8">
      {/* Visitor Submitted Reviews Moderation */}
      <section className="space-y-3">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
            Visitor-Submitted Reviews ({reviews.length})
          </h3>
          <p className="text-xs text-[var(--text-sub)]">
            Approve or hide reviews submitted by visitors on your public website.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-6 text-center text-sm text-[var(--text-muted)]">
            No visitor reviews submitted yet. Reviews added on the site appear here for one-tap
            approval.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-[var(--text-main)]">
                        {rev.name}
                      </span>
                      <span className="font-mono text-xs text-[var(--accent)] tabular-nums">
                        {rev.rating}.0 ★ · {rev.category}
                      </span>
                      <span className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                        [{rev.status}]
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {rev.role} · {rev.duration}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {rev.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => onReviewStatus(rev.id, 'published')}
                        disabled={savingId === rev.id}
                        className="gloss-gold-btn inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Publish
                      </button>
                    )}
                    {rev.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => onReviewStatus(rev.id, 'rejected')}
                        disabled={savingId === rev.id}
                        className="gloss-panel inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold text-[var(--text-sub)]"
                      >
                        Hide
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteReview(rev.id)}
                      disabled={savingId === rev.id}
                      aria-label={`Delete review by ${rev.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-sm italic text-[var(--text-sub)]">
                  &ldquo;{rev.quote}&rdquo;
                </p>
                <div className="mt-1.5 text-xs text-[var(--text-muted)]">
                  Before: {rev.beforeStat} → Outcome: {rev.outcomeStat}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Featured Success Stories CMS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
              Featured Success Stories ({draft.stories.length})
            </h3>
            <p className="text-xs text-[var(--text-sub)]">
              Edit transformation profiles displayed in the carousel (click Save &amp; Publish at top
              after editing).
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddStory}
            className="gloss-gold-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Success Story
          </button>
        </div>

        <div className="space-y-4">
          {draft.stories.map((story) => (
            <div
              key={story.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text-main)]">
                  <Star className="h-4 w-4 fill-[#E5BE7D] text-[#E5BE7D]" />
                  <span>{story.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeStory(story.id)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  maxLength={60}
                  value={story.name}
                  onChange={(e) => updateStory(story.id, { name: e.target.value })}
                  placeholder="Member Name"
                  className={inputClass}
                />
                <input
                  type="text"
                  maxLength={80}
                  value={story.role}
                  onChange={(e) => updateStory(story.id, { role: e.target.value })}
                  placeholder="Profession / Area"
                  className={inputClass}
                />
                <select
                  value={story.category}
                  onChange={(e) =>
                    updateStory(story.id, {
                      category: e.target.value as Exclude<StoryCategory, 'All'>,
                    })
                  }
                  className={inputClass}
                >
                  <option value="Fat Loss & Nutrition">Fat Loss &amp; Nutrition</option>
                  <option value="MMA & BJJ">MMA &amp; BJJ</option>
                  <option value="1-on-1 & Kids">1-on-1 &amp; Kids</option>
                </select>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  maxLength={40}
                  value={story.duration}
                  onChange={(e) => updateStory(story.id, { duration: e.target.value })}
                  placeholder="Duration (e.g. 16 Weeks)"
                  className={inputClass}
                />
                <input
                  type="text"
                  maxLength={100}
                  value={story.beforeState}
                  onChange={(e) => updateStory(story.id, { beforeState: e.target.value })}
                  placeholder="Starting Point"
                  className={inputClass}
                />
                <input
                  type="text"
                  maxLength={120}
                  value={story.outcome}
                  onChange={(e) => updateStory(story.id, { outcome: e.target.value })}
                  placeholder="Outcome Achieved"
                  className={inputClass}
                />
              </div>

              <textarea
                rows={2}
                maxLength={380}
                value={story.quote}
                onChange={(e) => updateStory(story.id, { quote: e.target.value })}
                placeholder="Member testimonial quote"
                className={`${textareaClass} mt-3`}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// 6. FAQs EDITOR (AND OPTIONAL DEFERRED BATCH EDITOR WHEN SCHEDULE IS ON)
// ============================================================================

export function FaqsEditor({
  draft,
  onChange,
}: {
  draft: SiteContentConfig;
  onChange: (next: SiteContentConfig) => void;
}) {
  const handleAddFaq = () => {
    onChange({
      ...draft,
      faqs: [
        ...draft.faqs,
        {
          id: `faq_${Date.now()}`,
          q: 'New coaching question?',
          a: 'Write your clear answer for visitors here.',
        },
      ],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
            Frequently Asked Questions ({draft.faqs.length})
          </h3>
          <p className="text-xs text-[var(--text-sub)]">
            Edit questions and answers shown next to the Contact form.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddFaq}
          className="gloss-gold-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          Add FAQ
        </button>
      </div>

      <div className="space-y-4">
        {draft.faqs.map((faq, idx) => (
          <div
            key={faq.id}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[var(--accent)]">
                <HelpCircle className="h-3.5 w-3.5" />
                <span>FAQ #{idx + 1}</span>
              </div>
              {draft.faqs.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      faqs: draft.faqs.filter((f) => f.id !== faq.id),
                    })
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)]">
                  Question
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={faq.q}
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[idx] = { ...faq, q: e.target.value };
                    onChange({ ...draft, faqs: next });
                  }}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-main)]">
                  Answer
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={faq.a}
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[idx] = { ...faq, a: e.target.value };
                    onChange({ ...draft, faqs: next });
                  }}
                  className={textareaClass}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {draft.sections.showSchedule && (
        <section className="rounded-2xl border border-[var(--border-gold)] bg-[var(--bg-inset)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-base font-bold text-[var(--text-main)]">
                Active Batch Slots (Schedule Turned On)
              </h4>
              <p className="text-xs text-[var(--text-sub)]">
                Edit batch rows below, or turn off Weekly Batch Timetable under Hero &amp; Sections.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const slot: BatchSlotRecord = {
                  id: `batch_${Date.now()}`,
                  dayGroup: 'Mon/Wed/Fri',
                  timeSlot: '7:00 PM – 8:30 PM',
                  title: 'New Training Batch',
                  styleTag: 'MMA & BJJ',
                  level: 'All Levels',
                  availability: 'Open',
                  coachNote: '',
                  sortOrder: draft.batches.length + 1,
                  isActive: true,
                };
                onChange({ ...draft, batches: [...draft.batches, slot] });
              }}
              className="gloss-gold-btn inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Batch
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {draft.batches.map((b, idx) => (
              <div
                key={b.id}
                className="grid gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={b.title}
                  onChange={(e) => {
                    const next = [...draft.batches];
                    next[idx] = { ...b, title: e.target.value };
                    onChange({ ...draft, batches: next });
                  }}
                  placeholder="Batch Title"
                  className="min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--text-main)] sm:col-span-5"
                />
                <input
                  type="text"
                  value={b.timeSlot}
                  onChange={(e) => {
                    const next = [...draft.batches];
                    next[idx] = { ...b, timeSlot: e.target.value };
                    onChange({ ...draft, batches: next });
                  }}
                  placeholder="Time Slot"
                  className="min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs text-[var(--text-main)] sm:col-span-4"
                />
                <div className="flex items-center gap-2 sm:col-span-3">
                  <select
                    value={b.availability}
                    onChange={(e) => {
                      const next = [...draft.batches];
                      next[idx] = {
                        ...b,
                        availability: e.target.value as BatchSlotRecord['availability'],
                      };
                      onChange({ ...draft, batches: next });
                    }}
                    className="min-h-[40px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 text-xs text-[var(--text-main)]"
                  >
                    <option value="Open">Open</option>
                    <option value="Limited Spots">Limited Spots</option>
                    <option value="Waitlist">Waitlist</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...draft,
                        batches: draft.batches.filter((item) => item.id !== b.id),
                      })
                    }
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ============================================================================
// 7. BACKUP, IMPORT/EXPORT & CLOUD SYNC TAB
// ============================================================================

export function BackupAndToolsPanel({
  draft,
  onImportDraft,
  onResetDefaults,
  cloudUser,
  onCloudSignIn,
  onCloudSignOut,
}: {
  draft: SiteContentConfig;
  onImportDraft: (next: SiteContentConfig) => Promise<void>;
  onResetDefaults: () => Promise<void>;
  cloudUser: User | null;
  onCloudSignIn: () => Promise<void>;
  onCloudSignOut: () => Promise<void>;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleDownloadBackup = () => {
    const json = JSON.stringify(draft, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finisher-pandey-site-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded.');
    setErrorMsg('');
  };

  const handleUploadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteContentConfig;
      if (!parsed || typeof parsed !== 'object' || !parsed.profile || !parsed.hero) {
        throw new Error('Invalid website backup file format.');
      }
      await onImportDraft(parsed);
      setStatusMsg('Website content imported and published live!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not import backup JSON.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await onResetDefaults();
      setConfirmReset(false);
      setStatusMsg('Website content restored to clean defaults and published live.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset website content.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[var(--border-gold)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="gloss-gold-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl !p-0">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-main)]">
              Website Backup &amp; Restore
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-sub)]">
              Download a full copy of your phone numbers, bio, programs, styles, FAQs, and stories,
              or restore a backup file anytime.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="gloss-gold-btn inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-4 w-4" />
            Download Site Backup (.json)
          </button>

          <label className="gloss-panel inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--border-gold)]">
            <Upload className="h-4 w-4 text-[var(--accent)]" />
            <span>{busy ? 'Importing...' : 'Import & Publish Backup'}</span>
            <input
              type="file"
              accept="application/json,.json"
              disabled={busy}
              onChange={(e) => void handleUploadBackup(e)}
              className="sr-only"
            />
          </label>
        </div>

        {statusMsg && <p className="mt-3 text-xs font-medium text-emerald-400">{statusMsg}</p>}
        {errorMsg && <p className="mt-3 text-xs text-red-400">{errorMsg}</p>}
      </section>

      {/* Optional Google Firestore Cloud Backup Link */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-4 w-4 text-[var(--accent)]" />
            <div>
              <h4 className="font-display text-sm font-bold text-[var(--text-main)]">
                Optional Firebase Cloud Backup Sync
              </h4>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {cloudUser
                  ? `Connected as ${cloudUser.email}. Cloud leads & reviews also mirror to Firebase.`
                  : 'Optional: link your coach Google account if you want direct cloud backup records merged alongside this studio.'}
              </p>
            </div>
          </div>

          {cloudUser ? (
            <button
              type="button"
              onClick={() => void onCloudSignOut()}
              className="gloss-panel min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[var(--text-sub)]"
            >
              Unlink Google Backup
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void onCloudSignIn()}
              className="gloss-panel min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--border-gold)]"
            >
              Connect Cloud Backup
            </button>
          )}
        </div>
      </section>

      {/* Restore Factory Defaults */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-sm font-bold text-[var(--text-main)]">
              Reset Content to Clean Default Template
            </h4>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Restores default copy, programs, styles, and FAQs ({DEFAULT_SITE_CONTENT.profile.phoneDisplay}).
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-sub)] hover:border-red-500/50 hover:text-red-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Default
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReset()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {busy ? 'Resetting...' : 'Confirm Reset & Publish'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-sub)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
