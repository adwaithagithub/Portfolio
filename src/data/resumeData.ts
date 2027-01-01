export const HERO_BG_IMAGE = '/src/assets/images/hero_cosmic_grid_1798518865607.jpg';
export const RESUME_PDF_URL = '/assets/aistudio/Adwaitha_J_Chandran_Resume_dcdc688b.pdf';

export const PROFILE = {
  name: 'Adwaitha J Chandran',
  firstName: 'Adwaitha J',
  lastName: 'Chandran',
  title: 'Front-End Developer (Angular)',
  location: 'Kollam, Kerala, India',
  phone: '+91 7994140462',
  phoneHref: 'tel:+917994140462',
  email: 'adwaithajayachandran@gmail.com',
  emailHref: 'mailto:adwaithajayachandran@gmail.com',
  linkedinLabel: 'linkedin.com/in/adwaitha-j-chandran',
  linkedinUrl: 'https://linkedin.com/in/adwaitha-j-chandran',
  githubLabel: 'github.com/adwaithagithub',
  githubUrl: 'https://github.com/adwaithagithub',
  typingRepoUrl: 'https://github.com/adwaithagithub/typing-test',
  typingLiveUrl: 'https://fast-type-test.ai.studio/',
  expenseRepoUrl: 'https://github.com/adwaithagithub/expence-tracker',
  expenseLiveUrl: 'https://settle-flow-expense-tracker.ai.studio/',
  summary:
    'Front-End Developer with over 1.5 years of professional experience building responsive, high-performance web applications using Angular and TypeScript. Skilled in Standalone Components, Signals, modern Control Flow and the Resource API to write clean, scalable code. Experienced in translating Figma designs into accurate user interfaces, integrating RESTful APIs and optimizing application performance.',
};

export interface ImpactMetric {
  value: string;
  label: string;
  detail: string;
}

export const IMPACT_METRICS: ImpactMetric[] = [
  {
    value: '1.5+ yrs',
    label: 'Professional Experience',
    detail: 'Angular & TypeScript web apps',
  },
  {
    value: '20%',
    label: 'Smaller Initial Bundle',
    detail: 'NgModule to Standalone migration',
  },
  {
    value: '35%',
    label: 'Better Readability',
    detail: 'Control Flow & @let adoption',
  },
  {
    value: 'v19 & v22',
    label: 'Modern Angular Stack',
    detail: 'Signals, SSR & rxResource API',
  },
];

export interface SkillGroup {
  id: string;
  title: string;
  accent: 'tertiary' | 'secondary';
  icon: 'layers' | 'cpu' | 'database' | 'wrench';
  items: string[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'frameworks',
    title: 'Frameworks & Languages',
    accent: 'tertiary',
    icon: 'layers',
    items: [
      'Angular (v19, v22)',
      'React',
      'TypeScript',
      'JavaScript (ES6+)',
      'HTML5',
      'CSS3',
      'SCSS / Sass',
      'Tailwind CSS',
    ],
  },
  {
    id: 'architecture',
    title: 'Angular Architecture',
    accent: 'secondary',
    icon: 'cpu',
    items: [
      'Standalone Components',
      'Signals (signal, computed, effect, input, output)',
      'Control Flow (@if, @for, @switch, @let)',
      'Resource & rxResource API',
      'SSR & Hydration (Event Replay)',
      'Routing & Lazy Loading',
    ],
  },
  {
    id: 'state',
    title: 'State Management & Data Flow',
    accent: 'tertiary',
    icon: 'database',
    items: [
      'NgRx Store',
      'RxJS (Observables, Subjects, Operators)',
      'Signal-based state stores',
    ],
  },
  {
    id: 'tools',
    title: 'Tools & Workflow',
    accent: 'secondary',
    icon: 'wrench',
    items: ['Git', 'GitHub', 'Linux', 'npm', 'Chrome DevTools'],
  },
];

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: {
    text: string;
    metric?: string;
  }[];
}

export const EXPERIENCE: ExperienceItem[] = [
  {
    role: 'Front-End Developer',
    company: 'Innspark Solutions Pvt. Ltd.',
    period: 'Apr 2025 – Present',
    location: 'Enterprise Web Engineering',
    highlights: [
      {
        text: 'Developed and maintained enterprise-grade responsive web applications using Angular 19 and TypeScript, boosting application performance and user engagement.',
      },
      {
        text: 'Migrated legacy NgModule architecture to Standalone Components, reducing initial bundle size by 20% and streamlining dependency resolution.',
        metric: '−20% bundle',
      },
      {
        text: 'Refactored critical components to use Angular Signals for reactive state tracking, minimizing change detection overhead and improving UI responsiveness.',
      },
      {
        text: 'Adopted the new template Control Flow (@if, @for, @switch) and @let declarations, reducing template boilerplate and improving code readability by 35%.',
        metric: '+35% readability',
      },
      {
        text: 'Integrated RESTful APIs using Angular HttpClient and the rxResource API for cleaner asynchronous data fetching and lifecycle management.',
      },
      {
        text: 'Collaborated with UI/UX designers to turn Figma mockups into responsive, accessible (WAI-ARIA compliant), cross-browser compatible layouts.',
      },
      {
        text: 'Participated in Agile ceremonies, including sprint planning, daily stand-ups and code reviews, to uphold coding and styling standards.',
      },
    ],
  },
];

export interface WorkItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'project' | 'enterprise';
  categoryLabel: string;
  summary: string;
  stack: string[];
  accent: 'tertiary' | 'secondary';
  image?: string;
  imageAlt?: string;
  hasLiveDemo?: boolean;
  demoRoute?: 'typing-test' | 'expense-tracker';
  demoLabel?: string;
  repoUrl?: string;
  liveUrl?: string;
  bullets: string[];
  impact: string;
  context: string;
}

export const FEATURED_WORK: WorkItem[] = [
  {
    id: 'typing-speed-test',
    title: 'TapForge — Typing Speed Test',
    subtitle: 'Personal Project · Angular 22 · GitHub',
    category: 'project',
    categoryLabel: 'Project',
    summary:
      'Interactive Angular 22 typing arena featuring Sprint, Words (punctuation & numbers), Quotes, Code, Custom Passages, Weak-Key Drills, Live WPM Pace Chart, Focus & Sound controls, Zen Mode, and local Run History.',
    stack: ['Angular 22', 'TypeScript', 'HTML', 'CSS'],
    accent: 'secondary',
    hasLiveDemo: true,
    demoRoute: 'typing-test',
    demoLabel: 'Open Typing Test',
    repoUrl: 'https://github.com/adwaithagithub/typing-test',
    liveUrl: 'https://fast-type-test.ai.studio/',
    impact: 'Live WPM, pace curve & weak-key drills',
    context:
      'Built as a responsive, component-based Angular 22 application with Signals-driven state tracking, dynamic WPM arc gauge, configurable target WPM and caret styles, Web Audio keystroke feedback, Zen Mode, and local run history with WPM-over-time sparkline.',
    bullets: [
      'Built a web app that measures typing speed in words per minute (WPM) and accuracy.',
      'Implemented a countdown timer with live updates as the user types.',
      'Added character-by-character highlighting to show correct and incorrect input.',
      'Designed a responsive, component-based interface with restart functionality.',
    ],
  },
  {
    id: 'settleflow-expense-tracker',
    title: 'SettleFlow — Expense Tracker',
    subtitle: 'Full-Stack Project · React 19 · Express',
    category: 'project',
    categoryLabel: 'Project',
    summary:
      'Group and personal expense splitting ledger with integer-paise accuracy, Min-Cash-Flow debt simplification, custom splits, dual-token session security, idempotency protection, and append-only audit logs.',
    stack: ['React 19', 'TypeScript', 'Express', 'Tailwind CSS'],
    accent: 'tertiary',
    hasLiveDemo: true,
    demoRoute: 'expense-tracker',
    demoLabel: 'Open SettleFlow',
    repoUrl: 'https://github.com/adwaithagithub/expence-tracker',
    liveUrl: 'https://settle-flow-expense-tracker.ai.studio/',
    impact: 'Integer-paise ledger & debt simplification',
    context:
      'A full-stack group and personal expense tracker built with React 19, TypeScript, Tailwind CSS, and an Express backend featuring dedicated views for group balances, custom splits, personal expenses, settlement drawers, and transaction activity logs.',
    bullets: [
      'Engineered group expense splitting with integer-paise ledger math for exact balance accuracy.',
      'Implemented Min-Cash-Flow debt simplification to minimize transfers between group members.',
      'Built personal expense tracking, custom splits, group/member creation, and settlement drawers.',
      'Added dual-token session security, idempotency protection, and append-only audit logs.',
    ],
  },
];

export const EDUCATION = {
  degree: 'B.Tech Graduate',
  fullDegree: 'Bachelor of Technology in Electronics and Communication Engineering',
  institution: 'College of Engineering, Chengannur',
  graduationYear: '2024',
  highlights: [
    'Modern Angular 19 & 22 Architecture',
    'Agile Methodology & Code Review Rigor',
    'Figma to WAI-ARIA Accessible UI',
  ],
};

export const TYPING_PASSAGES = [
  'Angular Signals replace unnecessary change detection cycles with fine-grained reactive tracking, keeping complex dashboards responsive even under frequent state updates.',
  'Standalone components remove verbose NgModule boilerplate, making lazy loading routes simpler and shrinking initial application bundles for faster first paint.',
  'Translating Figma mockups into clean, accessible interfaces requires consistent spacing rhythm, keyboard focus management, and semantic HTML structure across every breakpoint.',
];
