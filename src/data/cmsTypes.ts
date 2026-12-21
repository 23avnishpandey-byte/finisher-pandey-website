export type ThemeMode = 'dark' | 'light' | 'auto';
export type ProgramFilter = 'All' | 'Personal & Diet' | 'MMA & Grappling' | 'Self-Defense & Kids';
export type StoryCategory = 'All' | 'Fat Loss & Nutrition' | 'MMA & BJJ' | '1-on-1 & Kids';
export type BatchFilter = 'All' | 'Morning' | 'Evening' | 'Kids & Private';
export type NutritionGoal = 'weight-loss' | 'muscle-gain' | 'recomp' | 'athletic';
export type AthleteToolTab = 'macros' | 'matcher' | 'strength';
export type QuizGoal = 'fat-loss' | 'mma-bjj' | 'self-defense' | 'kids' | 'fight-prep';
export type QuizLevel = 'beginner' | 'regular' | 'athlete';
export type QuizFormat = 'group' | 'one-on-one' | 'diet-only';
export type LegalDocType = 'privacy' | 'terms' | null;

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

export interface FightingStyleItem {
  id: string;
  num: string;
  name: string;
  focus: string;
  overview: string;
  keySkills: string[];
}

export interface AcademyProgram {
  id: string;
  index: string;
  filterGroup: Exclude<ProgramFilter, 'All'>;
  title: string;
  subtitle: string;
  feeLabel: string;
  image?: string;
  imageAlt?: string;
  imageZoom?: boolean;
  imageObjectPos?: string;
  description: string;
  highlights: string[];
}

export interface MemberStory {
  id: string;
  name: string;
  role: string;
  category: Exclude<StoryCategory, 'All'>;
  program: string;
  duration: string;
  rating: number;
  beforeState: string;
  outcome: string;
  quote: string;
  statusTag: string;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface KpiStatItem {
  id: string;
  value: string;
  numericEnd?: number;
  suffix?: string;
  label: string;
}

export interface CredentialCardItem {
  id: string;
  label: string;
  value: string;
}

export interface SiteProfileConfig {
  brandName: string;
  fullName: string;
  nickname: string;
  academy: string;
  city: string;
  address: string;
  whatsappRaw: string;
  phoneDisplay: string;
  instagramHandle: string;
  instagramUrl: string;
  email: string;
  mmaRecord: string;
  experience: string;
  studentsTrained: string;
  bjjRank: string;
  nutritionCert: string;
  gymCert: string;
  titles: string;
}

export interface SiteHeroConfig {
  kickerBrand: string;
  kickerAcademy: string;
  kickerMeta: string;
  headlineName: string;
  headlineAccent: string;
  subheadline: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  photoOverlayTag: string;
  photoOverlaySubtitle: string;
}

export interface SiteAboutConfig {
  sectionLabel: string;
  heading: string;
  quote: string;
  bio: string;
  photoTag: string;
  credentials: CredentialCardItem[];
}

export interface SectionVisibilityConfig {
  showSchedule: boolean;
  showHighlights: boolean;
  showNutritionTools: boolean;
  showGallery: boolean;
  showStories: boolean;
}

export interface SiteContentConfig {
  profile: SiteProfileConfig;
  hero: SiteHeroConfig;
  kpis: KpiStatItem[];
  about: SiteAboutConfig;
  sections: SectionVisibilityConfig;
  fightingStyles: FightingStyleItem[];
  programs: AcademyProgram[];
  faqs: FaqItem[];
  stories: MemberStory[];
  batches: BatchSlotRecord[];
  updatedAtMs: number;
}

export const COACH_PHOTOS = {
  hero: '/assets/optimized/hero-elite-gym.webp',
  turfPump: '/assets/optimized/turf-pump.webp',
  benchFocus: '/assets/optimized/bench-focus.webp',
  stage: '/assets/optimized/stage-weighin.webp',
  gym: '/assets/optimized/gym-training.webp',
  physique: '/assets/optimized/physique-conditioning.webp',
  selfDefense: '/assets/optimized/self-defense-mass.webp',
  kidsBatch: '/assets/optimized/kids-batch-mass.webp',
} as const;

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  profile: {
    brandName: 'Finisher Pandey',
    fullName: 'Avinash Pandey',
    nickname: 'Thefinisherpandey',
    academy: 'Paradise Fight Club',
    city: 'Nashik, Mahatmanagar',
    address: 'Mahatma Nagar, Opposite Side of Ground, Nashik, Maharashtra',
    whatsappRaw: '918080269732',
    phoneDisplay: '+91 8080269732',
    instagramHandle: '@Thefinisherpandey',
    instagramUrl: 'https://instagram.com/Thefinisherpandey',
    email: '23avnishpandey@gmail.com',
    mmaRecord: '3–1',
    experience: '12+ Years',
    studentsTrained: '200+',
    bjjRank: 'Brown Belt (Brazilian Jiu-Jitsu)',
    nutritionCert: 'OPD Certified Nutritionist',
    gymCert: "Gold's Certified Gym Trainer",
    titles: 'All India Open & International Medalist',
  },
  hero: {
    kickerBrand: 'Finisher Pandey',
    kickerAcademy: 'Paradise Fight Club, Nashik',
    kickerMeta: 'Pro MMA (3–1) & BJJ Brown Belt',
    headlineName: 'Avinash Pandey',
    headlineAccent: '— Finisher Pandey',
    subheadline:
      'Head Coach at Paradise Fight Club Nashik in Mahatma Nagar. Bringing 12+ years of mastery across 10 martial arts disciplines, 1-on-1 personal gym coaching, and OPD certified fat-loss nutrition.',
    primaryCtaLabel: 'Contact Us',
    secondaryCtaLabel: 'Message for Pricing',
    photoOverlayTag: '@Thefinisherpandey · Pro MMA (3–1)',
    photoOverlaySubtitle: 'Paradise Fight Club · Nashik, Mahatmanagar',
  },
  kpis: [
    { id: 'kpi-1', value: '3–1', label: 'Pro MMA Record' },
    { id: 'kpi-2', value: '12+ Yrs', numericEnd: 12, suffix: '+ Yrs', label: 'Combat & Training Experience' },
    { id: 'kpi-3', value: '200+', numericEnd: 200, suffix: '+', label: 'Students Trained' },
    { id: 'kpi-4', value: 'Brown Belt', label: 'Brazilian Jiu-Jitsu · 10 Styles' },
  ],
  about: {
    sectionLabel: '01. Coach Profile & Verified Credentials',
    heading: 'Paradise Fight Club Nashik — Avinash Pandey',
    quote: 'Every little thing you do leads up to a bigger thing.',
    bio: 'With 12+ years of experience and 200+ students trained, Avinash Pandey leads Paradise Fight Club Nashik in Mahatma Nagar—coaching BJJ classes, fat-loss nutrition plans, weight training, and MMA with international competition pedigree.',
    photoTag: 'All India Open & International Competitor',
    credentials: [
      { id: 'cred-1', label: 'Pro MMA & Titles', value: '3–1 Pro MMA · All India Open & International' },
      { id: 'cred-2', label: 'Brazilian Jiu-Jitsu Rank', value: 'BJJ Brown Belt (Gi & No-Gi)' },
      { id: 'cred-3', label: 'Nutrition Certification', value: 'OPD Certified Nutritionist' },
      { id: 'cred-4', label: 'Gym & Strength Certification', value: "Gold's Certified Gym Trainer" },
    ],
  },
  sections: {
    showSchedule: false,
    showHighlights: true,
    showNutritionTools: true,
    showGallery: true,
    showStories: true,
  },
  fightingStyles: [
    {
      id: 'mma',
      num: '01',
      name: 'MMA',
      focus: 'Complete Cage & Ring Integration',
      overview:
        'Seamless blending of striking, takedowns, wall wrestling, and ground control taught directly from Avinash Pandey’s 12+ years in combat sports.',
      keySkills: [
        'Striking-to-takedown chains',
        'Cage control & defense',
        'Ground-and-pound transitions',
      ],
    },
    {
      id: 'bjj',
      num: '02',
      name: 'Brazilian Jiu-Jitsu (Gi & No-Gi)',
      focus: 'BJJ Brown Belt Instruction in Nashik',
      overview:
        'Leverage-based ground fighting taught in both kimono (Gi) and No-Gi formats—focused on escapes, guard passing, sweeps, and submissions.',
      keySkills: [
        'Positional escapes & guard retention',
        'Submissions & chokes',
        'Gi grips & No-Gi scrambles',
      ],
    },
    {
      id: 'kickboxing',
      num: '03',
      name: 'Kickboxing',
      focus: 'High-Tempo Striking & Footwork',
      overview:
        'Crisp punch-kick combinations, angle shifts, shin conditioning, and high-calorie pad rounds for fitness and striking mastery.',
      keySkills: [
        'Dutch-style combos',
        'Low & high kick mechanics',
        'Defensive footwork & timing',
      ],
    },
    {
      id: 'muay-thai',
      num: '04',
      name: 'Muay Thai',
      focus: 'Art of Eight Limbs',
      overview:
        'Authentic elbows, knees, Thai clinch control, and sweeping balance drills for close-range dominance and fierce core conditioning.',
      keySkills: [
        'Plum clinch & knee strikes',
        'Elbow entries & counters',
        'Teep kicks & check defense',
      ],
    },
    {
      id: 'freestyle-wrestling',
      num: '05',
      name: 'Freestyle Wrestling',
      focus: 'Takedowns & Scramble Speed',
      overview:
        'Explosive level changes, single- and double-leg entries, sprawl mechanics, and relentless mat endurance.',
      keySkills: [
        'Single & double-leg takedowns',
        'Sprawl & front-headlock defense',
        'Chain wrestling transitions',
      ],
    },
    {
      id: 'boxing',
      num: '06',
      name: 'Boxing',
      focus: 'Precision Hands & Head Movement',
      overview:
        'Fundamental jab mechanics, slips, rolls, body punching, and rhythm drills on focus mitts and heavy bags.',
      keySkills: [
        'Jab setup & power cross',
        'Slip, roll & counter boxing',
        'Footwork & ring craft',
      ],
    },
    {
      id: 'greco-roman',
      num: '07',
      name: 'Greco-Roman Wrestling',
      focus: 'Upper-Body Clinch & Throws',
      overview:
        'Pure upper-body ties, pummeling battles, body locks, and suplex/hip throws crucial for controlling opponents against the fence.',
      keySkills: [
        'Underhooks & over-under control',
        'Body-lock throws',
        'Neck & posture battles',
      ],
    },
    {
      id: 'judo',
      num: '08',
      name: 'Judo',
      focus: 'Off-Balancing & Dynamic Throws',
      overview:
        'Kuzushi (breaking balance), foot sweeps, hip throws, and safe breakfalls that make grappling fluid and decisive.',
      keySkills: [
        'Foot sweeps & hip throws',
        'Grip fighting & balance breaks',
        'Safe falling mechanics (Ukemi)',
      ],
    },
    {
      id: 'taekwondo',
      num: '09',
      name: 'Taekwondo',
      focus: 'Long-Range Kicking & Agility',
      overview:
        'Dynamic spinning kicks, side kicks, flexibility development, and explosive range-closing speed.',
      keySkills: [
        'Fast lead-leg kicks',
        'Spinning & jumping variations',
        'Hip mobility & balance',
      ],
    },
    {
      id: 'sambo',
      num: '10',
      name: 'Sambo',
      focus: 'Takedowns + Leg Locks & Control',
      overview:
        'Combat-tested blending of Russian jacket wrestling, explosive throws, and rapid lower-body submission entries.',
      keySkills: [
        'Throw-to-submission flow',
        'Ankle & knee control',
        'Top-pressure riding',
      ],
    },
  ],
  programs: [
    {
      id: 'prog-1on1',
      index: '01',
      filterGroup: 'Personal & Diet',
      title: '1-on-1 Personal Coaching',
      subtitle: "Gold's Certified Gym Trainer · Private Attention",
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.benchFocus,
      imageAlt: 'Avinash Pandey focused during strength session for 1-on-1 personal training in Nashik',
      imageObjectPos: 'object-[50%_20%]',
      description:
        'Private, tailored coaching directly with Avinash Pandey. Combine progressive weight training, padwork, or grappling at your exact pace with full form supervision.',
      highlights: [
        'Custom workout split tailored to your body & schedule',
        'Live lifting posture, technique & injury-prevention cues',
        'Flexible personal focus: weights, MMA, BJJ, or conditioning',
      ],
    },
    {
      id: 'prog-group-mma-bjj',
      index: '02',
      filterGroup: 'MMA & Grappling',
      title: 'Group MMA & BJJ Classes',
      subtitle: 'All 10 Combat Disciplines · Brown Belt Guidance',
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.hero,
      imageAlt: 'Avinash Finisher Pandey studio portrait for MMA and BJJ classes in Nashik',
      imageZoom: true,
      imageObjectPos: 'object-[50%_16%]',
      description:
        'High-energy group mat and striking sessions at Paradise Fight Club Nashik. Learn Boxing, Kickboxing, Muay Thai, Wrestling, Judo, Sambo, and BJJ Gi & No-Gi.',
      highlights: [
        'Structured warm-ups, drilling & supervised positional work',
        'Beginner-friendly progression alongside seasoned athletes',
        'Builds real stamina, agility, and combat IQ',
      ],
    },
    {
      id: 'prog-fatloss',
      index: '03',
      filterGroup: 'Personal & Diet',
      title: 'Fat Loss & Nutrition Plans',
      subtitle: 'OPD Certified Nutritionist · Sustainable Results',
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.physique,
      imageAlt: 'Avinash Pandey displaying lean athletic conditioning through OPD nutrition',
      imageZoom: true,
      imageObjectPos: 'object-[50%_22%]',
      description:
        'Science-backed dietetics paired with metabolic workouts. Drop stubborn body fat or build clean muscle using everyday Indian meals without crash dieting.',
      highlights: [
        'Personalized calorie & protein targets for your lifestyle',
        'Home-cooked Indian meal plans for fat loss or lean gain',
        'Weekly check-ins and adjustments as your physique changes',
      ],
    },
    {
      id: 'prog-fight-prep',
      index: '04',
      filterGroup: 'MMA & Grappling',
      title: 'Pro / Amateur Fight Prep',
      subtitle: '3–1 Pro MMA Mentality · International Experience',
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.turfPump,
      imageAlt: 'Finisher Pandey flexing on the turf deck for pro and amateur fight camp conditioning',
      imageObjectPos: 'object-[40%_22%]',
      description:
        'Dedicated fight camp preparation for amateur and pro competitors aiming for All India Open, state, national, and international stages.',
      highlights: [
        'Tactical striking, cage wrestling & submission chains',
        'Peak lactate-threshold conditioning & safe weight management',
        'Corner strategy & round-by-round composure',
      ],
    },
    {
      id: 'prog-self-defense',
      index: '05',
      filterGroup: 'Self-Defense & Kids',
      title: 'Self-Defense Training',
      subtitle: 'Practical Street & Situational Readiness',
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.selfDefense,
      imageAlt:
        'Coach Avinash Pandey demonstrating practical wrist-escape self-defense technique at Paradise Fight Club Nashik',
      imageObjectPos: 'object-[50%_18%]',
      description:
        'Real-world personal safety for men and women. Learn situational awareness, clinch escapes, takedown defense, and decisive striking under stress.',
      highlights: [
        'Wrist-grab, bear-hug & ground-pin escapes using BJJ & Judo',
        'Distance control, palm/elbow strikes & vocal boundary skills',
        'Confidence building for working professionals & students',
      ],
    },
    {
      id: 'prog-kids',
      index: '06',
      filterGroup: 'Self-Defense & Kids',
      title: 'Kids Martial Arts Batch',
      subtitle: 'Discipline · Focus · Confidence & Fitness',
      feeLabel: 'Message for Pricing',
      image: COACH_PHOTOS.kidsBatch,
      imageAlt:
        'Coach Avinash Pandey teaching boxing stance and focus pads to kids at Paradise Fight Club Nashik',
      imageObjectPos: 'object-[50%_20%]',
      description:
        'Fun, structured martial arts foundation for children and teens—developing balance, respect, anti-bullying confidence, and screen-free athleticism.',
      highlights: [
        'Safe Jiu-Jitsu tumbling, Taekwondo kicks & boxing coordination',
        'Builds posture, listening discipline & self-confidence',
        'Age-appropriate drills under close coach supervision',
      ],
    },
  ],
  faqs: [
    {
      id: 'faq-1',
      q: 'Where does Finisher Pandey coach in Nashik?',
      a: 'Avinash Pandey trains athletes and personal coaching clients at Paradise Fight Club in Mahatma Nagar, opposite side of the ground, Nashik, Maharashtra.',
    },
    {
      id: 'faq-2',
      q: 'How do I check fees and confirm available timings?',
      a: 'Pricing and available timings depend on your chosen program (1-on-1 coaching, group MMA/BJJ, fat loss diet plans, kids batch, or fight prep). Message Coach Avinash on WhatsApp at +91 8080269732.',
    },
    {
      id: 'faq-3',
      q: 'Can I join strictly for weight training, fat loss, and nutrition without fighting?',
      a: 'Yes. As a Gold’s Certified Gym Trainer and OPD Certified Nutritionist, Avinash coaches many clients solely for 1-on-1 weight training, fat loss, and custom Indian diet plans.',
    },
    {
      id: 'faq-4',
      q: 'What martial arts styles are taught?',
      a: '10 disciplines are coached: MMA, Brazilian Jiu-Jitsu (Gi & No-Gi), Kickboxing, Muay Thai, Freestyle Wrestling, Boxing, Greco-Roman Wrestling, Judo, Taekwondo, and Sambo.',
    },
  ],
  stories: [
    {
      id: 'story-1',
      name: 'Rohan Deshmukh',
      role: 'IT Consultant · Mahatma Nagar, Nashik',
      category: 'Fat Loss & Nutrition',
      program: 'Fat Loss & Nutrition Plans',
      duration: '16 Weeks',
      rating: 5,
      beforeState: '89 kg · Low energy & desk stiffness',
      outcome: 'Dropped 13 kg with home-cooked Indian meals & metabolic lifting',
      quote:
        'Avinash Sir never pushed crash diets or expensive supplements. Using simple protein targets with regular Maharashtrian home food and 4 weekly gym sessions, I dropped two waist sizes while getting stronger on every lift.',
      statusTag: 'Sample Transformation Profile',
    },
    {
      id: 'story-2',
      name: 'Pratiksha Kulkarni',
      role: 'Architect · College Road, Nashik',
      category: '1-on-1 & Kids',
      program: 'Self-Defense Training',
      duration: '12 Weeks',
      rating: 5,
      beforeState: 'Zero prior martial arts experience',
      outcome: 'Mastered clinch escapes, wrist releases & striking composure',
      quote:
        'Training at Paradise Fight Club completely changed how I carry myself. Every BJJ escape and elbow drill is taught calmly step-by-step with real leverage—not intimidation.',
      statusTag: 'Sample Transformation Profile',
    },
    {
      id: 'story-3',
      name: 'Siddharth Jadhav',
      role: 'Amateur Featherweight · Nashik',
      category: 'MMA & BJJ',
      program: 'Group MMA & BJJ Classes',
      duration: '8 Months',
      rating: 5,
      beforeState: 'Basic boxing only · Struggled off his back',
      outcome: 'Built Gi & No-Gi guard retention, takedown defense & round stamina',
      quote:
        'Having a BJJ Brown Belt and active 3–1 pro fighter in Nashik is rare. Coach Finisher breaks down cage wall-wrestling and submission chains cleanly so you stop guessing in live rounds.',
      statusTag: 'Sample Transformation Profile',
    },
    {
      id: 'story-4',
      name: 'Neha & Aarav Joshi',
      role: 'Parent of Junior Student (Age 10) · Gangapur Road',
      category: '1-on-1 & Kids',
      program: 'Kids Martial Arts Batch',
      duration: '6 Months',
      rating: 5,
      beforeState: 'High screen time & low physical focus',
      outcome: 'Better posture, listening discipline & anti-bullying confidence',
      quote:
        'Our son genuinely looks forward to evening classes opposite Mahatma Nagar ground. Safe tumbling, respectful atmosphere, and genuine improvement in his focus and stamina.',
      statusTag: 'Sample Transformation Profile',
    },
    {
      id: 'story-5',
      name: 'Omkar Shinde',
      role: 'Business Owner · Parijat Nagar, Nashik',
      category: '1-on-1 & Kids',
      program: '1-on-1 Personal Coaching',
      duration: '20 Weeks',
      rating: 5,
      beforeState: 'Recurring lower-back tightness & inconsistent gym routine',
      outcome: 'Pain-free squats/deadlifts & +6 kg lean muscle recomposition',
      quote:
        'Combining Gold’s certified strength technique with mobility drills and kickboxing finishers kept every morning session fresh. Best personal coaching investment in Nashik.',
      statusTag: 'Sample Transformation Profile',
    },
  ],
  batches: [
    {
      id: 'batch-morning-strength',
      dayGroup: 'Mon–Sat',
      timeSlot: '6:30 AM – 8:00 AM',
      title: 'Morning Strength & Fat Loss Circuit',
      styleTag: '1-on-1 & Fat Loss',
      level: 'All Levels · Beginners Welcome',
      availability: 'Open',
      coachNote: 'Clean gym shoes + water bottle. OPD nutrition check-ins included.',
      sortOrder: 1,
      isActive: true,
    },
    {
      id: 'batch-morning-bjj',
      dayGroup: 'Mon/Wed/Fri',
      timeSlot: '7:30 AM – 9:00 AM',
      title: 'Morning BJJ No-Gi & Striking Flow',
      styleTag: 'BJJ & Boxing',
      level: 'Beginner to Intermediate',
      availability: 'Open',
      coachNote: 'Rashguard & athletic shorts recommended. Zero prior experience required.',
      sortOrder: 2,
      isActive: true,
    },
    {
      id: 'batch-kids-evening',
      dayGroup: 'Tue/Thu/Sat',
      timeSlot: '5:00 PM – 6:00 PM',
      title: 'Kids Martial Arts & Discipline Batch',
      styleTag: 'Kids (Ages 6–15)',
      level: 'Foundation · Safe Mat Drills',
      availability: 'Limited Spots',
      coachNote: 'Builds focus, posture & anti-bullying confidence in a safe supervised batch.',
      sortOrder: 3,
      isActive: true,
    },
    {
      id: 'batch-evening-bjj',
      dayGroup: 'Mon/Wed/Fri',
      timeSlot: '6:30 PM – 8:00 PM',
      title: 'Evening BJJ Gi & No-Gi Grappling',
      styleTag: 'BJJ Brown Belt',
      level: 'All Levels · Technique + Rolls',
      availability: 'Open',
      coachNote: 'Led directly by Brown Belt Avinash Pandey at Paradise Fight Club.',
      sortOrder: 4,
      isActive: true,
    },
    {
      id: 'batch-evening-mma',
      dayGroup: 'Tue/Thu/Sat',
      timeSlot: '7:00 PM – 8:30 PM',
      title: 'MMA, Kickboxing & Muay Thai Conditioning',
      styleTag: 'MMA & Striking',
      level: 'All Levels & Fight Prep',
      availability: 'Limited Spots',
      coachNote: 'Bring hand wraps & mouthguard after week 1. Thai pads & bag rounds.',
      sortOrder: 5,
      isActive: true,
    },
    {
      id: 'batch-private-1on1',
      dayGroup: 'Mon–Sat',
      timeSlot: 'Flexible Slots (AM / PM)',
      title: '1-on-1 Personal Coaching & Self-Defense',
      styleTag: 'Private Slot',
      level: 'Customized 1-on-1 Pace',
      availability: 'Open',
      coachNote: 'Weights, fat loss, self-defense, or competition prep. Confirm slot via WhatsApp.',
      sortOrder: 6,
      isActive: true,
    },
  ],
  updatedAtMs: 0,
};
