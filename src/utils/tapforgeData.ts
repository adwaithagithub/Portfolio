export type ScreenId = 'sprint' | 'tracker' | 'results';
export type TestDuration = 15 | 30 | 60;
export type TestMode = 'sprint' | 'words' | 'quotes' | 'code' | 'custom' | 'drill';
export type CharStatus = 'pending' | 'correct' | 'error';
export type CaretStyle = 'line' | 'block' | 'underline';

export const TARGET_WPM_OPTIONS = [60, 85, 100, 120] as const;
export const DURATIONS: TestDuration[] = [15, 30, 60];
export const MAX_GAUGE_WPM = 140;
export const GAUGE_ARC_LENGTH = 220;

export interface SplitStat {
  label: string;
  wpm: number;
}

export interface WeakKeyStat {
  label: string;
  rawKey: string;
  count: number;
}

export interface SprintResult {
  presetKey: string;
  label: string;
  duration: TestDuration;
  mode: TestMode;
  netWpm: number;
  rawWpm: number;
  peakWpm: number;
  targetDeltaText: string;
  targetCleared: boolean;
  isPersonalBest: boolean;
  badgeText: string;
  accuracyPercent: number;
  accuracyText: string;
  correctChars: number;
  missedChars: number;
  totalTyped: number;
  bestStreak: number;
  comboText: string;
  isSamplePreset: boolean;
  completedAt?: number;
  wpmSamples: number[];
  splits: SplitStat[];
}

export interface PresetRow {
  duration: TestDuration;
  mode: TestMode;
  label: string;
  presetKey: string;
}

export const FEATURED_PRESETS: PresetRow[] = [
  { duration: 15, mode: 'sprint', label: '15s Sprint', presetKey: '15-sprint' },
  { duration: 30, mode: 'sprint', label: '30s Sprint', presetKey: '30-sprint' },
  { duration: 60, mode: 'sprint', label: '60s Sprint', presetKey: '60-sprint' },
  { duration: 30, mode: 'words', label: '30s Words', presetKey: '30-words' },
  { duration: 30, mode: 'quotes', label: '30s Quotes', presetKey: '30-quotes' },
  { duration: 30, mode: 'code', label: '30s Code', presetKey: '30-code' },
];

export const PASSAGES: Record<'sprint' | 'quotes' | 'code', string[]> = {
  sprint: [
    'swift fingers glide across crisp mechanical keys while every clean word builds momentum and locks in your daily streak.',
    'rhythm beats raw haste when accuracy stays sharp, turning steady keystrokes into effortless speed on the leaderboard.',
    'focus on the next word ahead of the caret and let muscle memory carry your hands through each timed blitz.',
    'calm wrists and light taps unlock faster cadence as clean transitions connect one word smoothly into the next.',
    'clean flow grows when your eyes read ahead of your hands and every spacebar tap lands in a steady beat.',
    'precision feels slow at first until repetition turns hesitation into crisp automatic finger patterns.',
  ],
  quotes: [
    'Simplicity is about subtracting the obvious and adding the meaningful to every interaction.',
    'Precision comes from deliberate practice, calm breathing, and trusting the cadence of your own hands.',
    'Small consistent improvements compound faster than bursts of speed that sacrifice control.',
    'Good craft hides the effort behind effortless motion, letting clarity speak before decoration ever does.',
    'First solve the problem calmly, then refine every detail until nothing extra remains in the way.',
    'Speed is simply accuracy performed with relaxed focus and zero wasted movement between keys.',
  ],
  code: [
    'const wpm = Math.round((correct / 5) / (seconds / 60)); return Math.max(0, wpm);',
    'export function clamp(val: number, min: number, max: number): number { return Math.min(max, Math.max(min, val)); }',
    'const items = scores.filter((n) => n >= target).sort((a, b) => b - a).slice(0, 5);',
    'readonly streak = computed(() => this.runs().filter((r) => r.accuracyPercent >= 95).length);',
    'for (const key of Object.keys(counts)) { total += counts[key] ?? 0; }',
    'interface UserStats { netWpm: number; accuracy: number; bestStreak: number; }',
  ],
};

const WORD_BANK = [
  'angular', 'signal', 'layout', 'design', 'stream', 'streak', 'target', 'tempo', 'rhythm', 'sprint',
  'focus', 'swift', 'clean', 'crisp', 'motion', 'syntax', 'strict', 'update', 'render', 'window',
  'timer', 'timing', 'trace', 'track', 'typing', 'value', 'vector', 'verify', 'visual', 'volume',
  'theme', 'thread', 'thrive', 'system', 'switch', 'style', 'studio', 'supply', 'summit', 'stable',
  'smooth', 'simple', 'shadow', 'signal', 'screen', 'scroll', 'second', 'select', 'series', 'server',
  'modern', 'metric', 'method', 'memory', 'margin', 'marker', 'linked', 'light', 'level', 'layer',
  'frame', 'filter', 'finger', 'fast', 'engine', 'direct', 'detail', 'cursor', 'custom', 'chart',
  'build', 'branch', 'block', 'bench', 'balance', 'action', 'active', 'access', 'adjust', 'anchor',
  'words', 'world', 'wrist', 'write', 'zenith', 'zero', 'canvas', 'badge', 'panel', 'state',
  'store', 'route', 'model', 'module', 'input', 'index', 'event', 'error', 'clear', 'check',
];

const PUNCTUATION_MARKS = [',', '.', ';', '!', '?'];

export function getComboMultiplier(streak: number): number {
  if (streak >= 45) return 4;
  if (streak >= 25) return 3;
  if (streak >= 10) return 2;
  return 1;
}

export function getSpeedTier(wpm: number, targetWpm: number): string {
  if (wpm >= targetWpm + 25) return 'Blazing Pace';
  if (wpm >= targetWpm) return 'Target Pace';
  if (wpm >= Math.max(40, targetWpm - 25)) return 'Flow State';
  if (wpm >= 25) return 'Steady Pace';
  return 'Warming Up';
}

export function getModeLabel(mode: TestMode): string {
  switch (mode) {
    case 'sprint':
      return 'Sprint';
    case 'words':
      return 'Words';
    case 'quotes':
      return 'Quotes';
    case 'code':
      return 'Code';
    case 'custom':
      return 'Custom';
    case 'drill':
      return 'Weak-Key Drill';
  }
}

export function getPresetKey(duration: TestDuration, mode: TestMode): string {
  return `${duration}-${mode}`;
}

export function getPresetLabel(duration: TestDuration, mode: TestMode): string {
  return `${duration}s ${getModeLabel(mode)}`;
}

export function generateWordPassage(
  wordCount: number,
  options: { punctuation: boolean; numbers: boolean }
): string {
  const words: string[] = [];
  let capitalizeNext = options.punctuation;
  for (let i = 0; i < wordCount; i++) {
    if (options.numbers && i > 0 && Math.random() < 0.14) {
      const num =
        Math.random() < 0.5
          ? String(Math.floor(10 + Math.random() * 90))
          : String(Math.floor(100 + Math.random() * 900));
      words.push(num);
      capitalizeNext = false;
      continue;
    }
    let word = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
    if (options.punctuation && capitalizeNext) {
      word = word[0].toUpperCase() + word.slice(1);
      capitalizeNext = false;
    }
    if (options.punctuation && i < wordCount - 1 && Math.random() < 0.2) {
      const mark = PUNCTUATION_MARKS[Math.floor(Math.random() * PUNCTUATION_MARKS.length)];
      word += mark;
      capitalizeNext = mark === '.' || mark === '!' || mark === '?';
    } else if (options.punctuation && i === wordCount - 1) {
      word += '.';
    }
    words.push(word);
  }
  return words.join(' ');
}

export function generateWeakKeyDrillPassage(weakKeys: string[], wordCount = 24): string {
  const cleanKeys = weakKeys
    .map((k) => k.toLowerCase())
    .filter((k) => k.length === 1 && /[a-z0-9]/.test(k));
  if (cleanKeys.length === 0) {
    return generateWordPassage(wordCount, { punctuation: false, numbers: false });
  }
  const matched = WORD_BANK.filter((word) => cleanKeys.some((k) => word.includes(k)));
  const pool = matched.length >= 6 ? matched : WORD_BANK;
  return Array.from({ length: wordCount }, () => pool[Math.floor(Math.random() * pool.length)]).join(' ');
}

export function computeSplits(samples: number[], durationSec: number): SplitStat[] {
  if (!samples || samples.length < 2) {
    const val = samples?.[0] ?? 0;
    const third = Math.max(1, Math.round(durationSec / 3));
    return [
      { label: `0–${third}s`, wpm: val },
      { label: `${third}–${third * 2}s`, wpm: val },
      { label: `${third * 2}–${durationSec}s`, wpm: val },
    ];
  }
  const splits: SplitStat[] = [];
  const chunkSize = Math.ceil(samples.length / 3);
  for (let c = 0; c < 3; c++) {
    const slice = samples.slice(c * chunkSize, (c + 1) * chunkSize);
    if (slice.length === 0) continue;
    const avg = Math.round(slice.reduce((a, b) => a + b, 0) / slice.length);
    const startSec = Math.round((c / 3) * durationSec);
    const endSec = Math.round(((c + 1) / 3) * durationSec);
    splits.push({ label: `${startSec}–${endSec}s`, wpm: avg });
  }
  return splits;
}

export const RESULT_PRESETS: Record<string, SprintResult> = {
  '15-sprint': {
    presetKey: '15-sprint',
    label: '15s Sprint',
    duration: 15,
    mode: 'sprint',
    netWpm: 99,
    rawWpm: 105,
    peakWpm: 112,
    targetDeltaText: '+14 WPM above target',
    targetCleared: true,
    isPersonalBest: true,
    badgeText: 'Target Cleared · Fast Start',
    accuracyPercent: 97.5,
    accuracyText: '97.5%',
    correctChars: 78,
    missedChars: 2,
    totalTyped: 80,
    bestStreak: 36,
    comboText: 'Combo x3',
    isSamplePreset: true,
    wpmSamples: [76, 88, 96, 104, 112, 102, 95, 99],
    splits: [
      { label: '0–5s', wpm: 84 },
      { label: '5–10s', wpm: 104 },
      { label: '10–15s', wpm: 99 },
    ],
  },
  '30-sprint': {
    presetKey: '30-sprint',
    label: '30s Sprint',
    duration: 30,
    mode: 'sprint',
    netWpm: 94,
    rawWpm: 101,
    peakWpm: 108,
    targetDeltaText: '+9 WPM above target',
    targetCleared: true,
    isPersonalBest: true,
    badgeText: 'Target Cleared · Personal Best',
    accuracyPercent: 98.4,
    accuracyText: '98.4%',
    correctChars: 148,
    missedChars: 2,
    totalTyped: 150,
    bestStreak: 42,
    comboText: 'Combo x4',
    isSamplePreset: true,
    wpmSamples: [74, 82, 88, 86, 93, 97, 108, 101, 95, 98],
    splits: [
      { label: '0–10s', wpm: 88 },
      { label: '10–20s', wpm: 96 },
      { label: '20–30s', wpm: 98 },
    ],
  },
  '60-sprint': {
    presetKey: '60-sprint',
    label: '60s Sprint',
    duration: 60,
    mode: 'sprint',
    netWpm: 89,
    rawWpm: 94,
    peakWpm: 102,
    targetDeltaText: '+4 WPM above target',
    targetCleared: true,
    isPersonalBest: true,
    badgeText: 'Target Cleared · Steady Pace',
    accuracyPercent: 98.9,
    accuracyText: '98.9%',
    correctChars: 271,
    missedChars: 3,
    totalTyped: 274,
    bestStreak: 64,
    comboText: 'Combo x4',
    isSamplePreset: true,
    wpmSamples: [80, 86, 90, 89, 92, 95, 88, 91, 94, 89],
    splits: [
      { label: '0–20s', wpm: 86 },
      { label: '20–40s', wpm: 91 },
      { label: '40–60s', wpm: 90 },
    ],
  },
  '30-words': {
    presetKey: '30-words',
    label: '30s Words',
    duration: 30,
    mode: 'words',
    netWpm: 96,
    rawWpm: 102,
    peakWpm: 109,
    targetDeltaText: '+11 WPM above target',
    targetCleared: true,
    isPersonalBest: true,
    badgeText: 'Target Cleared · Clean Rhythm',
    accuracyPercent: 98.2,
    accuracyText: '98.2%',
    correctChars: 152,
    missedChars: 3,
    totalTyped: 155,
    bestStreak: 47,
    comboText: 'Combo x4',
    isSamplePreset: true,
    wpmSamples: [80, 89, 94, 98, 105, 109, 101, 96],
    splits: [
      { label: '0–10s', wpm: 88 },
      { label: '10–20s', wpm: 102 },
      { label: '20–30s', wpm: 98 },
    ],
  },
  '30-quotes': {
    presetKey: '30-quotes',
    label: '30s Quotes',
    duration: 30,
    mode: 'quotes',
    netWpm: 91,
    rawWpm: 96,
    peakWpm: 104,
    targetDeltaText: '+6 WPM above target',
    targetCleared: true,
    isPersonalBest: true,
    badgeText: 'Target Cleared · Clean Cadence',
    accuracyPercent: 99.1,
    accuracyText: '99.1%',
    correctChars: 141,
    missedChars: 1,
    totalTyped: 142,
    bestStreak: 58,
    comboText: 'Combo x4',
    isSamplePreset: true,
    wpmSamples: [78, 84, 90, 94, 92, 89, 95, 98, 93, 91],
    splits: [
      { label: '0–10s', wpm: 85 },
      { label: '10–20s', wpm: 92 },
      { label: '20–30s', wpm: 95 },
    ],
  },
  '30-code': {
    presetKey: '30-code',
    label: '30s Code',
    duration: 30,
    mode: 'code',
    netWpm: 74,
    rawWpm: 81,
    peakWpm: 88,
    targetDeltaText: '-11 WPM vs target',
    targetCleared: false,
    isPersonalBest: false,
    badgeText: 'Sample Preset · Code Syntax',
    accuracyPercent: 96.4,
    accuracyText: '96.4%',
    correctChars: 118,
    missedChars: 4,
    totalTyped: 122,
    bestStreak: 28,
    comboText: 'Combo x3',
    isSamplePreset: true,
    wpmSamples: [62, 70, 76, 72, 81, 88, 79, 74],
    splits: [
      { label: '0–10s', wpm: 69 },
      { label: '10–20s', wpm: 76 },
      { label: '20–30s', wpm: 77 },
    ],
  },
};

export function getDefaultPresetResult(duration: TestDuration, mode: TestMode): SprintResult {
  const exact = RESULT_PRESETS[getPresetKey(duration, mode)];
  if (exact) return exact;
  const fallback =
    RESULT_PRESETS[`30-${mode}`] ?? RESULT_PRESETS[`${duration}-sprint`] ?? RESULT_PRESETS['30-sprint'];
  return {
    ...fallback,
    presetKey: getPresetKey(duration, mode),
    label: getPresetLabel(duration, mode),
    duration,
    mode,
  };
}

class SoundController {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  playKey(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + Math.random() * 80, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  playSpace(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.05);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playError(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }
}

export const soundEngine = new SoundController();
