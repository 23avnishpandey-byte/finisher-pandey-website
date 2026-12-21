import {
  COACH_PHOTOS,
  DEFAULT_SITE_CONTENT,
  type AcademyProgram,
  type AthleteToolTab,
  type BatchAvailability,
  type BatchFilter,
  type BatchSlotRecord,
  type CredentialCardItem,
  type DayGroup,
  type FaqItem,
  type FightingStyleItem,
  type KpiStatItem,
  type LegalDocType,
  type MemberStory,
  type NutritionGoal,
  type ProgramFilter,
  type QuizFormat,
  type QuizGoal,
  type QuizLevel,
  type SectionVisibilityConfig,
  type SiteAboutConfig,
  type SiteContentConfig,
  type SiteHeroConfig,
  type SiteProfileConfig,
  type StoryCategory,
  type ThemeMode,
} from './cmsTypes';

export {
  COACH_PHOTOS,
  DEFAULT_SITE_CONTENT,
  type AcademyProgram,
  type AthleteToolTab,
  type BatchAvailability,
  type BatchFilter,
  type BatchSlotRecord,
  type CredentialCardItem,
  type DayGroup,
  type FaqItem,
  type FightingStyleItem,
  type KpiStatItem,
  type LegalDocType,
  type MemberStory,
  type NutritionGoal,
  type ProgramFilter,
  type QuizFormat,
  type QuizGoal,
  type QuizLevel,
  type SectionVisibilityConfig,
  type SiteAboutConfig,
  type SiteContentConfig,
  type SiteHeroConfig,
  type SiteProfileConfig,
  type StoryCategory,
  type ThemeMode,
};

export const COACH_PROFILE = DEFAULT_SITE_CONTENT.profile;
export const FIGHTING_STYLES = DEFAULT_SITE_CONTENT.fightingStyles;
export const ACADEMY_PROGRAMS = DEFAULT_SITE_CONTENT.programs;
export const DEFAULT_WEEKLY_BATCHES = DEFAULT_SITE_CONTENT.batches;
export const FITNESS_FAQS = DEFAULT_SITE_CONTENT.faqs;
export const DEFAULT_MEMBER_STORIES = DEFAULT_SITE_CONTENT.stories;

export interface TrainingClip {
  id: string;
  num: string;
  discipline: string;
  title: string;
  duration: string;
  src: string;
  poster: string;
  summary: string;
  programTopic: string;
  cues: string[];
}

export const MARQUEE_PRIMARY = [
  'Finisher Pandey · Avinash Pandey',
  'Paradise Fight Club Nashik',
  '12+ Years Experience · 200+ Students Trained',
  'BJJ Brown Belt · Pro MMA (3–1)',
  "Gold's Certified Trainer · OPD Certified Nutritionist",
  'All India Open & International Competitor',
];

export const MARQUEE_SECONDARY = [
  'MMA · BJJ (Gi & No-Gi) · Kickboxing · Muay Thai',
  'Freestyle & Greco-Roman Wrestling · Boxing · Judo · Taekwondo · Sambo',
  '1-on-1 Coaching · Fat Loss & Nutrition Plans',
  'Self-Defense · Kids Martial Arts · Pro & Amateur Fight Prep',
];

export const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    src: COACH_PHOTOS.hero,
    title: 'Finisher Pandey · Studio Portrait',
    alt: 'Avinash Finisher Pandey studio portrait with hand wraps',
    caption: '12+ years of martial arts mastery across 10 fighting disciplines.',
    zoomClass: 'scale-[1.06] object-[50%_14%]',
  },
  {
    id: 'gal-2',
    src: COACH_PHOTOS.turfPump,
    title: 'Strength & Turf Conditioning',
    alt: 'Avinash Pandey flexing under gym skylight turf zone',
    caption: 'Functional hypertrophy, athletic stamina & high-output fight conditioning.',
    zoomClass: 'object-[42%_22%]',
  },
  {
    id: 'gal-3',
    src: COACH_PHOTOS.benchFocus,
    title: '1-on-1 Personal Coaching',
    alt: 'Coach Avinash Pandey on gym weight bench between sets',
    caption: "Gold's Certified Gym Trainer guiding custom strength splits in Nashik.",
    zoomClass: 'object-[50%_18%]',
  },
  {
    id: 'gal-4',
    src: COACH_PHOTOS.stage,
    title: 'Pro MMA Stage · 3–1 Record',
    alt: 'Avinash Finisher Pandey posing on official weigh-in stage',
    caption: 'All India Open & International Competitor · BJJ Brown Belt.',
    zoomClass: 'scale-[1.14] object-[50%_28%]',
  },
  {
    id: 'gal-5',
    src: COACH_PHOTOS.gym,
    title: 'Weight Room Precision',
    alt: 'Avinash Pandey standing beside gym barbell setup',
    caption: 'Structured strength training tailored to beginners & pro athletes.',
    zoomClass: 'object-top',
  },
  {
    id: 'gal-6',
    src: COACH_PHOTOS.physique,
    title: 'OPD Certified Nutritionist',
    alt: 'Lean shredded conditioning physique of Coach Avinash Pandey',
    caption: 'Sustainable fat loss, body recomposition & everyday Indian meal blueprints.',
    zoomClass: 'scale-[1.15] object-[50%_22%]',
  },
];

export const QUICK_AI_PROMPTS = [
  'I want fat loss & Indian diet coaching',
  'I want to learn BJJ & MMA coaching',
  'Looking for Kids Martial Arts coaching',
  'Need 1-on-1 personal training fee info',
];

export const TRAINING_CLIPS: TrainingClip[] = [
  {
    id: 'clip-bjj',
    num: '01',
    discipline: 'BJJ Brown Belt · Side Control',
    title: 'Frame Break to Scarf-Hold Submission',
    duration: '12s Highlight',
    src: '/assets/clips/bjj-submission-clip.mp4',
    poster: '/assets/clips/bjj-submission-poster.webp',
    summary:
      'Coach Avinash demonstrates breaking the defender’s forearm frame using chin and shoulder pressure before stepping over into tight Kesa-Gatame submission control.',
    programTopic: 'Group MMA & BJJ Classes',
    cues: [
      'Drive chin pressure forward to collapse defender’s neck frame',
      'Trap the far armpit tight before stepping the top leg cleanly over',
      'Lock head + far arm together to finish cleanly with zero space',
    ],
  },
  {
    id: 'clip-wrestling',
    num: '02',
    discipline: 'Wrestling Defense · MMA Cage IQ',
    title: 'Heavy Hip Sprawl & Instant Mount Transition',
    duration: '9.5s Highlight',
    src: '/assets/clips/wrestling-sprawl-clip.mp4',
    poster: '/assets/clips/wrestling-sprawl-poster.webp',
    summary:
      'Stop explosive double-leg takedown attempts cold—sprawling hips behind the level change, clearing the angle, and advancing directly into top mount.',
    programTopic: 'Pro / Amateur Fight Prep',
    cues: [
      'Drop hips fast behind the opponent’s shoulders on entry',
      'Redirect head position while spinning around the sit-out attempt',
      'Set heavy hip base immediately upon securing full mount',
    ],
  },
  {
    id: 'clip-padwork',
    num: '03',
    discipline: 'Striking & Padwork · Nashik Mat',
    title: 'Sharp Boxing Combos & Slip Counters',
    duration: '10s Highlight',
    src: '/assets/clips/padwork-combos-clip.mp4',
    poster: '/assets/clips/padwork-combos-poster.webp',
    summary:
      'Live mitt conditioning focusing on crisp multi-punch rhythm, slipping straight under hook counters, and firing back with fight-pace footwork.',
    programTopic: '1-on-1 Personal Coaching',
    cues: [
      'Snap hands back to guard immediately after multi-punch flurries',
      'Roll knees and slip outside coach’s counter hook—never lean straight back',
      'Keep breathing steady across high-tempo round finishers',
    ],
  },
];
