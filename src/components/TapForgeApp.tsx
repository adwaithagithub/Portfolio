import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bolt,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Code2,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Flame,
  Gauge,
  Hash,
  Keyboard,
  Moon,
  Play,
  Quote,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Square,
  Sun,
  Target,
  Trash2,
  Trophy,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CaretStyle,
  CharStatus,
  DURATIONS,
  FEATURED_PRESETS,
  GAUGE_ARC_LENGTH,
  MAX_GAUGE_WPM,
  PASSAGES,
  ScreenId,
  SprintResult,
  TARGET_WPM_OPTIONS,
  TestDuration,
  TestMode,
  WeakKeyStat,
  computeSplits,
  generateWeakKeyDrillPassage,
  generateWordPassage,
  getComboMultiplier,
  getDefaultPresetResult,
  getPresetKey,
  getPresetLabel,
  getSpeedTier,
  soundEngine,
} from '../utils/tapforgeData';
import { PaceChart } from './PaceChart';

const STORAGE_KEYS = {
  prefs: 'tapforge_prefs_v2',
  history: 'tapforge_history_v2',
  weakKeys: 'tapforge_weak_keys_v2',
  dailyStreak: 'tapforge_daily_streak_v2',
  customText: 'tapforge_custom_text_v2',
};

interface ToastMessage {
  id: number;
  label: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function formatKeyLabel(rawKey: string): string {
  if (rawKey === ' ') return 'Space';
  return rawKey.length === 1 ? rawKey.toUpperCase() : rawKey;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

interface TapForgeAppProps {
  autoFocus?: boolean;
}

export const TapForgeApp: React.FC<TapForgeAppProps> = ({ autoFocus = false }) => {
  const initialPrefs = useMemo(
    () =>
      readJson<{
        targetWpm: number;
        caretStyle: CaretStyle;
        soundEnabled: boolean;
        isDark: boolean;
      }>(STORAGE_KEYS.prefs, {
        targetWpm: 85,
        caretStyle: 'line',
        soundEnabled: true,
        isDark: true,
      }),
    []
  );

  const [activeScreen, setActiveScreen] = useState<ScreenId>('sprint');
  const [isDark, setIsDark] = useState<boolean>(initialPrefs.isDark);
  const [targetWpm, setTargetWpm] = useState<number>(initialPrefs.targetWpm);
  const [caretStyle, setCaretStyle] = useState<CaretStyle>(initialPrefs.caretStyle);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialPrefs.soundEnabled);
  const [zenMode, setZenMode] = useState<boolean>(false);

  const [duration, setDuration] = useState<TestDuration>(30);
  const [mode, setMode] = useState<TestMode>('sprint');
  const [punctuationEnabled, setPunctuationEnabled] = useState<boolean>(false);
  const [numbersEnabled, setNumbersEnabled] = useState<boolean>(false);
  const [customText, setCustomText] = useState<string>(() =>
    readJson<string>(
      STORAGE_KEYS.customText,
      'Paste any paragraph, study notes, or code snippet here to practice typing your own content.'
    )
  );
  const [customModalOpen, setCustomModalOpen] = useState<boolean>(false);
  const [customDraft, setCustomDraft] = useState<string>('');

  const [passageIdx, setPassageIdx] = useState<number>(0);
  const [text, setText] = useState<string>(PASSAGES.sprint[0]);
  const [charStates, setCharStates] = useState<CharStatus[]>(() =>
    new Array<CharStatus>(PASSAGES.sprint[0].length).fill('pending')
  );
  const [cursor, setCursor] = useState<number>(0);
  const [correctChars, setCorrectChars] = useState<number>(0);
  const [totalTyped, setTotalTyped] = useState<number>(0);
  const [errorCount, setErrorCount] = useState<number>(0);
  const [runMissedMap, setRunMissedMap] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [peakWpm, setPeakWpm] = useState<number>(0);
  const [liveWpm, setLiveWpm] = useState<number>(0);
  const [rawWpmLive, setRawWpmLive] = useState<number>(0);
  const [wpmSamples, setWpmSamples] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [started, setStarted] = useState<boolean>(false);
  const [finished, setFinished] = useState<boolean>(false);
  const [hadError, setHadError] = useState<boolean>(false);
  const [demoRunning, setDemoRunning] = useState<boolean>(false);
  const [stageFocused, setStageFocused] = useState<boolean>(false);
  const [streakPopActive, setStreakPopActive] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persisted history, weak keys, and daily streak
  const [history, setHistory] = useState<SprintResult[]>(() =>
    readJson<SprintResult[]>(STORAGE_KEYS.history, [])
  );
  const [weakKeyCounts, setWeakKeyCounts] = useState<Record<string, number>>(() =>
    readJson<Record<string, number>>(STORAGE_KEYS.weakKeys, {})
  );
  const [dailyStreak, setDailyStreak] = useState<{ count: number; lastDate: string }>(() =>
    readJson<{ count: number; lastDate: string }>(STORAGE_KEYS.dailyStreak, {
      count: 0,
      lastDate: '',
    })
  );

  // Track layout state
  const [trackOffsetX, setTrackOffsetX] = useState<number>(0);
  const [caretHeight, setCaretHeight] = useState<number>(34);
  const [caretWidth, setCaretWidth] = useState<number>(14);
  const [hasOverflowLeft, setHasOverflowLeft] = useState<boolean>(false);
  const [hasOverflowRight, setHasOverflowRight] = useState<boolean>(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const detailsRef = useRef<HTMLDivElement>(null);

  const lockedCursorRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sampleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const demoRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const toastSeqRef = useRef<number>(0);

  const stateRef = useRef({
    text,
    cursor,
    charStates,
    correctChars,
    totalTyped,
    streak,
    bestStreak,
    peakWpm,
    started,
    finished,
    duration,
    mode,
    timeLeft,
    targetWpm,
    soundEnabled,
    wpmSamples,
    runMissedMap,
    punctuationEnabled,
    numbersEnabled,
    customText,
  });

  stateRef.current = {
    text,
    cursor,
    charStates,
    correctChars,
    totalTyped,
    streak,
    bestStreak,
    peakWpm,
    started,
    finished,
    duration,
    mode,
    timeLeft,
    targetWpm,
    soundEnabled,
    wpmSamples,
    runMissedMap,
    punctuationEnabled,
    numbersEnabled,
    customText,
  };

  // Persist prefs
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.prefs,
        JSON.stringify({ targetWpm, caretStyle, soundEnabled, isDark })
      );
    } catch {
      // ignore storage errors
    }
  }, [targetWpm, caretStyle, soundEnabled, isDark]);

  const pushToast = useCallback((label: string) => {
    const id = ++toastSeqRef.current;
    setToasts((prev) => [...prev, { id, label }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 950);
  }, []);

  const triggerStreakPop = useCallback(() => {
    setStreakPopActive(false);
    requestAnimationFrame(() => {
      setStreakPopActive(true);
      setTimeout(() => setStreakPopActive(false), 240);
    });
  }, []);

  const stopTimers = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (sampleRef.current) {
      clearInterval(sampleRef.current);
      sampleRef.current = null;
    }
    if (demoRef.current) {
      clearInterval(demoRef.current);
      demoRef.current = null;
    }
    setDemoRunning(false);
  }, []);

  const updateWpm = useCallback((cChars: number, tTyped: number, recordSample = false) => {
    if (!startTimeRef.current) {
      setLiveWpm(0);
      setRawWpmLive(0);
      return 0;
    }
    const elapsedSec = Math.max(0.5, (Date.now() - startTimeRef.current) / 1000);
    const wpm = Math.round(cChars / 5 / (elapsedSec / 60));
    const raw = Math.round(tTyped / 5 / (elapsedSec / 60));
    setLiveWpm(wpm);
    setRawWpmLive(Math.max(wpm, raw));
    setPeakWpm((prev) => (wpm > prev ? wpm : prev));
    if (recordSample) {
      setWpmSamples((prev) => [...prev.slice(-59), wpm]);
    }
    return wpm;
  }, []);

  const finishTest = useCallback(
    (finalCorrect?: number, finalTotal?: number, finalBestStreak?: number) => {
      const s = stateRef.current;
      if (s.finished) return;
      setFinished(true);
      stopTimers();
      if (s.soundEnabled) soundEngine.playComplete();

      const cChars = finalCorrect ?? s.correctChars;
      const tTyped = finalTotal ?? s.totalTyped;
      const bStreak = finalBestStreak ?? s.bestStreak;
      const elapsedSec = startTimeRef.current
        ? Math.max(1, (Date.now() - startTimeRef.current) / 1000)
        : Math.max(1, s.duration - s.timeLeft);
      const netWpm = Math.round(cChars / 5 / (elapsedSec / 60));
      const rawWpm = Math.max(netWpm, Math.round(tTyped / 5 / (elapsedSec / 60)));
      const peak = Math.max(s.peakWpm, netWpm);
      const accPrecise = tTyped > 0 ? Math.min(100, (cChars / tTyped) * 100) : 100;
      const missed = Math.max(0, tTyped - cChars);
      const delta = netWpm - s.targetWpm;
      const presetKey = getPresetKey(s.duration, s.mode);
      const finalSamples = [...s.wpmSamples, netWpm].slice(-60);

      setLiveWpm(netWpm);
      setRawWpmLive(rawWpm);
      setPeakWpm(peak);
      setWpmSamples(finalSamples);

      const res: SprintResult = {
        presetKey,
        label: getPresetLabel(s.duration, s.mode),
        duration: s.duration,
        mode: s.mode,
        netWpm,
        rawWpm,
        peakWpm: peak,
        targetDeltaText: delta >= 0 ? `+${delta} WPM above target` : `${delta} WPM vs target`,
        targetCleared: netWpm >= s.targetWpm,
        isPersonalBest: true,
        badgeText: netWpm >= s.targetWpm ? 'Target Cleared · Saved Locally' : 'Run Complete',
        accuracyPercent: accPrecise,
        accuracyText: `${accPrecise.toFixed(1).replace(/\.0$/, '')}%`,
        correctChars: cChars,
        missedChars: missed,
        totalTyped: tTyped,
        bestStreak: bStreak,
        comboText: `Combo x${getComboMultiplier(bStreak)}`,
        isSamplePreset: false,
        completedAt: Date.now(),
        wpmSamples: finalSamples,
        splits: computeSplits(finalSamples, s.duration),
      };

      setHistory((prev) => {
        const next = [res, ...prev].slice(0, 40);
        try {
          localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      // Merge run missed keys into cumulative weak keys
      setWeakKeyCounts((prev) => {
        const next = { ...prev };
        Object.entries(s.runMissedMap).forEach(([k, v]) => {
          next[k] = (next[k] ?? 0) + v;
        });
        try {
          localStorage.setItem(STORAGE_KEYS.weakKeys, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      // Update daily practice streak
      setDailyStreak((prev) => {
        const today = todayKey();
        if (prev.lastDate === today) return prev;
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const count = prev.lastDate === yesterday ? prev.count + 1 : 1;
        const next = { count, lastDate: today };
        try {
          localStorage.setItem(STORAGE_KEYS.dailyStreak, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [stopTimers]
  );

  const startTimer = useCallback(() => {
    if (startTimeRef.current) return;
    startTimeRef.current = Date.now();
    setStarted(true);
    sampleRef.current = setInterval(() => {
      updateWpm(stateRef.current.correctChars, stateRef.current.totalTyped, true);
    }, 1000);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        updateWpm(stateRef.current.correctChars, stateRef.current.totalTyped, false);
        if (next <= 0) {
          finishTest();
        }
        return next;
      });
    }, 1000);
  }, [finishTest, updateWpm]);

  const handleCharInput = useCallback(
    (ch: string) => {
      const s = stateRef.current;
      if (s.finished || s.cursor >= s.text.length) return;
      if (!startTimeRef.current) startTimer();

      const expected = s.text[s.cursor];
      const nextStates = s.charStates.slice();

      if (ch === ' ') {
        if (s.soundEnabled) soundEngine.playSpace();
        if (expected === ' ') {
          nextStates[s.cursor] = 'correct';
          const nextCorrect = s.correctChars + 1;
          const nextTotal = s.totalTyped + 1;
          const nextStreak = s.streak + 1;
          const nextBest = Math.max(s.bestStreak, nextStreak);
          let nextCur = s.cursor + 1;
          while (nextCur < s.text.length && s.text[nextCur] === ' ') nextCur++;
          lockedCursorRef.current = nextCur;

          setCharStates(nextStates);
          setCorrectChars(nextCorrect);
          setTotalTyped(nextTotal);
          setStreak(nextStreak);
          setBestStreak(nextBest);
          setCursor(nextCur);
          updateWpm(nextCorrect, nextTotal);

          if (nextStreak === 10 || nextStreak === 25 || nextStreak === 45) {
            triggerStreakPop();
            pushToast(`${nextStreak}x Streak!`);
          }
          if (nextCur >= s.text.length) finishTest(nextCorrect, nextTotal, nextBest);
          return;
        }

        // Mid-word space skip
        const spaceIdx = s.text.indexOf(' ', s.cursor);
        const endOfWord = spaceIdx === -1 ? s.text.length : spaceIdx;
        const skipped = endOfWord - s.cursor;
        for (let i = s.cursor; i < endOfWord; i++) nextStates[i] = 'error';
        let nextCur = spaceIdx === -1 ? s.text.length : spaceIdx + 1;
        while (nextCur < s.text.length && s.text[nextCur] === ' ') nextCur++;
        lockedCursorRef.current = nextCur;

        setCharStates(nextStates);
        setTotalTyped(s.totalTyped + skipped);
        setErrorCount((prev) => prev + skipped);
        setStreak(0);
        setHadError(true);
        setCursor(nextCur);
        updateWpm(s.correctChars, s.totalTyped + skipped);
        if (nextCur >= s.text.length) finishTest(s.correctChars, s.totalTyped + skipped, s.bestStreak);
        return;
      }

      const nextTotal = s.totalTyped + 1;
      let nextCorrect = s.correctChars;
      let nextStreak = s.streak;
      let nextBest = s.bestStreak;

      if (ch === expected) {
        if (s.soundEnabled) soundEngine.playKey();
        nextStates[s.cursor] = 'correct';
        nextCorrect += 1;
        nextStreak += 1;
        if (nextStreak > nextBest) nextBest = nextStreak;
        if (nextStreak === 10 || nextStreak === 25 || nextStreak === 45) {
          triggerStreakPop();
          pushToast(`${nextStreak}x Streak!`);
        }
      } else {
        if (s.soundEnabled) soundEngine.playError();
        nextStates[s.cursor] = 'error';
        nextStreak = 0;
        setHadError(true);
        setErrorCount((prev) => prev + 1);
        const rawKey = expected.toLowerCase();
        setRunMissedMap((prev) => ({ ...prev, [rawKey]: (prev[rawKey] ?? 0) + 1 }));
      }

      const nextCur = s.cursor + 1;
      setCharStates(nextStates);
      setCorrectChars(nextCorrect);
      setTotalTyped(nextTotal);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setCursor(nextCur);
      updateWpm(nextCorrect, nextTotal);

      if (nextCur >= s.text.length) finishTest(nextCorrect, nextTotal, nextBest);
    },
    [finishTest, pushToast, startTimer, triggerStreakPop, updateWpm]
  );

  const handleBackspace = useCallback(() => {
    const s = stateRef.current;
    if (s.finished || s.cursor <= lockedCursorRef.current) return;
    const targetIdx = s.cursor - 1;
    const nextStates = s.charStates.slice();
    const prevState = nextStates[targetIdx];
    nextStates[targetIdx] = 'pending';
    const nextCorrect = prevState === 'correct' ? Math.max(0, s.correctChars - 1) : s.correctChars;
    setCharStates(nextStates);
    setCorrectChars(nextCorrect);
    setCursor(targetIdx);
    updateWpm(nextCorrect, s.totalTyped);
  }, [updateWpm]);

  const topWeakKeys = useMemo<WeakKeyStat[]>(() => {
    return Object.entries(weakKeyCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([rawKey, count]) => ({ rawKey, label: formatKeyLabel(rawKey), count }));
  }, [weakKeyCounts]);

  const topMissedThisRun = useMemo<WeakKeyStat[]>(() => {
    return Object.entries(runMissedMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([rawKey, count]) => ({ rawKey, label: formatKeyLabel(rawKey), count }));
  }, [runMissedMap]);

  const buildPassage = useCallback(
    (
      targetMode: TestMode,
      nextIdx: number,
      opts?: { punct?: boolean; nums?: boolean; custom?: string; drillKeys?: string[] }
    ) => {
      if (targetMode === 'words') {
        return generateWordPassage(32, {
          punctuation: opts?.punct ?? stateRef.current.punctuationEnabled,
          numbers: opts?.nums ?? stateRef.current.numbersEnabled,
        });
      }
      if (targetMode === 'custom') {
        const raw = (opts?.custom ?? stateRef.current.customText).replace(/\s+/g, ' ').trim();
        return raw.length >= 5 ? raw : PASSAGES.sprint[0];
      }
      if (targetMode === 'drill') {
        return generateWeakKeyDrillPassage(opts?.drillKeys ?? [], 24);
      }
      const list = PASSAGES[targetMode];
      return list[nextIdx % list.length];
    },
    []
  );

  const reset = useCallback(
    (
      nextPassage: boolean,
      overrideDuration?: TestDuration,
      overrideMode?: TestMode,
      overrideOpts?: { punct?: boolean; nums?: boolean; custom?: string; drillKeys?: string[] }
    ) => {
      stopTimers();
      const targetMode = overrideMode ?? stateRef.current.mode;
      const targetDuration = overrideDuration ?? stateRef.current.duration;
      const baseLen =
        targetMode === 'sprint' || targetMode === 'quotes' || targetMode === 'code'
          ? PASSAGES[targetMode].length
          : 1;
      const nextIdx = nextPassage
        ? (passageIdx + 1) % baseLen
        : overrideMode !== undefined
          ? 0
          : passageIdx % baseLen;

      const nextText = buildPassage(targetMode, nextIdx, overrideOpts);
      setMode(targetMode);
      setDuration(targetDuration);
      setPassageIdx(nextIdx);
      setText(nextText);
      setCharStates(new Array<CharStatus>(nextText.length).fill('pending'));
      setCursor(0);
      lockedCursorRef.current = 0;
      startTimeRef.current = 0;
      setCorrectChars(0);
      setTotalTyped(0);
      setErrorCount(0);
      setRunMissedMap({});
      setStreak(0);
      setBestStreak(0);
      setPeakWpm(0);
      setLiveWpm(0);
      setRawWpmLive(0);
      setWpmSamples([]);
      setTimeLeft(targetDuration);
      setStarted(false);
      setFinished(false);
      setHadError(false);
      setToasts([]);
    },
    [buildPassage, passageIdx, stopTimers]
  );

  const startWeakKeyDrill = useCallback(() => {
    const keys = topWeakKeys.map((k) => k.rawKey);
    setActiveScreen('sprint');
    reset(false, duration, 'drill', { drillKeys: keys });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [duration, reset, topWeakKeys]);

  const toggleDemo = useCallback(() => {
    if (demoRunning) {
      stopTimers();
      return;
    }
    reset(false);
    setActiveScreen((prev) => (prev === 'results' ? 'sprint' : prev));
    setDemoRunning(true);
    demoRef.current = setInterval(() => {
      const s = stateRef.current;
      if (s.cursor >= s.text.length || s.finished) {
        stopTimers();
        return;
      }
      handleCharInput(s.text[s.cursor]);
    }, 90);
  }, [demoRunning, handleCharInput, reset, stopTimers]);

  useEffect(() => () => stopTimers(), [stopTimers]);

  useEffect(() => {
    if (autoFocus) {
      const timer = setTimeout(() => stageRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [autoFocus]);

  // Update centered gliding caret geometry
  const updateTrackPosition = useCallback(() => {
    const wrapperEl = wrapperRef.current;
    const trackEl = trackRef.current;
    if (!wrapperEl || !trackEl) return;
    const clampedIdx = Math.max(0, Math.min(cursor, text.length - 1));
    const targetSpan = charRefs.current[clampedIdx];
    if (!targetSpan) return;
    const atEnd = cursor >= text.length;
    const activeX = atEnd ? targetSpan.offsetLeft + targetSpan.offsetWidth : targetSpan.offsetLeft;
    const halfWidth = wrapperEl.clientWidth / 2;
    const trackWidth = trackEl.scrollWidth;
    setTrackOffsetX(Math.round(activeX * 10) / 10);
    setCaretHeight(Math.max(24, Math.round(targetSpan.offsetHeight - 6)));
    setCaretWidth(Math.max(10, Math.round(targetSpan.offsetWidth || 14)));
    setHasOverflowLeft(activeX > halfWidth - 8);
    setHasOverflowRight(trackWidth - activeX > halfWidth + 4);
  }, [cursor, text]);

  useEffect(() => {
    updateTrackPosition();
  }, [updateTrackPosition, activeScreen, zenMode, caretStyle]);

  useEffect(() => {
    window.addEventListener('resize', updateTrackPosition);
    return () => window.removeEventListener('resize', updateTrackPosition);
  }, [updateTrackPosition]);

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (zenMode) setZenMode(false);
      else reset(false);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Tab') return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      handleBackspace();
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      handleCharInput(' ');
      return;
    }
    if (e.key.length === 1) {
      e.preventDefault();
      handleCharInput(e.key);
    }
  };

  const handleMobileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    e.target.value = '';
    if (!val) return;
    for (const ch of val) handleCharInput(ch);
  };

  const openCustomModal = () => {
    setCustomDraft(customText);
    setCustomModalOpen(true);
  };

  const saveCustomPassage = () => {
    const cleaned = customDraft.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 5) return;
    setCustomText(cleaned);
    try {
      localStorage.setItem(STORAGE_KEYS.customText, JSON.stringify(cleaned));
    } catch {
      // ignore
    }
    setCustomModalOpen(false);
    setActiveScreen('sprint');
    reset(false, duration, 'custom', { custom: cleaned });
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.history);
    } catch {
      // ignore
    }
  };

  const clearWeakKeys = () => {
    setWeakKeyCounts({});
    try {
      localStorage.removeItem(STORAGE_KEYS.weakKeys);
    } catch {
      // ignore
    }
  };

  const getBestResultForPreset = useCallback(
    (d: TestDuration, m: TestMode): { result: SprintResult; hasSaved: boolean } => {
      const key = getPresetKey(d, m);
      const saved = history
        .filter((r) => r.presetKey === key)
        .sort((a, b) => b.netWpm - a.netWpm)[0];
      if (saved) return { result: saved, hasSaved: true };
      return { result: getDefaultPresetResult(d, m), hasSaved: false };
    },
    [history]
  );

  const accuracy = totalTyped > 0 ? Math.round((correctChars / totalTyped) * 100) : 100;
  const wordsCompleted = text
    .slice(0, cursor)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const multiplier = getComboMultiplier(streak);
  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, (duration - timeLeft) / duration)) : 0;
  const paceDelta = liveWpm - targetWpm;
  const paceDeltaText = !started
    ? `Target ${targetWpm} WPM`
    : paceDelta >= 0
      ? `+${paceDelta} vs target`
      : `${paceDelta} vs target`;

  // Dynamic WPM Arc Gauge tick
  const gaugeDashOffset = (
    GAUGE_ARC_LENGTH -
    (Math.min(MAX_GAUGE_WPM, Math.max(0, liveWpm)) / MAX_GAUGE_WPM) * GAUGE_ARC_LENGTH
  ).toFixed(1);
  const targetRatio = Math.min(1, Math.max(0, targetWpm / MAX_GAUGE_WPM));
  const targetAngle = Math.PI * (1 - targetRatio);
  const tickCoords = {
    x1: Math.round((90 + 62 * Math.cos(targetAngle)) * 10) / 10,
    y1: Math.round((90 - 62 * Math.sin(targetAngle)) * 10) / 10,
    x2: Math.round((90 + 78 * Math.cos(targetAngle)) * 10) / 10,
    y2: Math.round((90 - 78 * Math.sin(targetAngle)) * 10) / 10,
  };

  const currentResult = getBestResultForPreset(duration, mode).result;
  const sessionBestWpm = history.length > 0 ? Math.max(...history.map((h) => h.netWpm)) : 0;
  const sessionAvgWpm =
    history.length > 0
      ? Math.round(history.reduce((sum, h) => sum + h.netWpm, 0) / history.length)
      : 0;
  const historyTrend = useMemo(() => history.slice(0, 15).reverse().map((r) => r.netWpm), [history]);
  const historySparkPath = useMemo(() => {
    if (historyTrend.length < 2) return '';
    const maxV = Math.max(10, ...historyTrend);
    const minV = Math.max(0, Math.min(...historyTrend) - 10);
    const range = Math.max(10, maxV - minV);
    const step = 360 / Math.max(1, historyTrend.length - 1);
    return historyTrend
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * step).toFixed(1)} ${(46 - ((v - minV) / range) * 40).toFixed(1)}`)
      .join(' ');
  }, [historyTrend]);

  const subtitle =
    activeScreen === 'sprint'
      ? 'Precision Speed Challenges'
      : activeScreen === 'tracker'
        ? 'Live WPM Tracker'
        : 'Results Summary';

  // Scoped TapForge theme palette
  const t = isDark
    ? {
        shell: 'bg-[#12131A] text-[#E3E1EB] border-[#444653]',
        card: 'bg-[#0D0E14] border-[#444653]',
        cardLow: 'bg-[#1A1B22]',
        pillGroup: 'bg-[#1E1F26] border-[#444653]',
        navActive: 'bg-[#282A31] text-[#B8C4FF]',
        primary: 'bg-[#B8C4FF] text-[#002584] border-[#B8C4FF]',
        primaryText: 'text-[#B8C4FF]',
        primaryBg: 'bg-[#B8C4FF]',
        muted: 'text-[#C4C5D5]',
        outlineBtn: 'bg-[#0D0E14] text-[#E3E1EB] border-[#444653] hover:bg-[#1A1B22]',
        targetPill: 'bg-[#653E00] text-[#FFDDB8]',
        fadeFrom: 'from-[#0D0E14]',
        trackStroke: 'rgba(238,237,247,0.18)',
        gaugeColor: '#B8C4FF',
        successText: 'text-[#34D399]',
        errorPill: 'bg-[#93000A] text-[#FFDAD6]',
        errorClass: 'text-[#FFB4AB] bg-[#93000A] rounded-sm',
        divider: 'border-[#444653]',
      }
    : {
        shell: 'bg-[#F7F9FC] text-[#1A1B22] border-[#C4C5D5]',
        card: 'bg-[#FFFFFF] border-[#C4C5D5]',
        cardLow: 'bg-[#F4F2FC]',
        pillGroup: 'bg-[#EEEDF7] border-[#C4C5D5]',
        navActive: 'bg-[#FFFFFF] text-[#00288E] shadow-sm',
        primary: 'bg-[#00288E] text-[#FFFFFF] border-[#00288E]',
        primaryText: 'text-[#00288E]',
        primaryBg: 'bg-[#00288E]',
        muted: 'text-[#444653]',
        outlineBtn: 'bg-[#FFFFFF] text-[#1A1B22] border-[#C4C5D5] hover:bg-[#F4F2FC]',
        targetPill: 'bg-[#FFEEDE] text-[#653E00]',
        fadeFrom: 'from-[#FFFFFF]',
        trackStroke: '#EEEDF7',
        gaugeColor: '#00288E',
        successText: 'text-[#047857]',
        errorPill: 'bg-[#FFDAD6] text-[#93000A]',
        errorClass: 'text-[#BA1A1A] bg-[#FFDAD6] rounded-sm',
        divider: 'border-[#C4C5D5]',
      };

  const renderCaret = () => {
    const idleCls = !started || finished ? 'tf-caret-idle' : '';
    if (caretStyle === 'block') {
      return (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-[2px] -translate-y-1/2 rounded-sm opacity-35 ${t.primaryBg} ${idleCls}`}
          style={{ width: `${caretWidth}px`, height: `${caretHeight}px` }}
        />
      );
    }
    if (caretStyle === 'underline') {
      return (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 z-20 h-[3px] -translate-x-[2px] rounded-full ${t.primaryBg} ${idleCls}`}
          style={{ width: `${caretWidth}px`, bottom: '10px' }}
        />
      );
    }
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 z-20 w-[3px] -translate-x-1.5 -translate-y-1/2 rounded-full ${t.primaryBg} ${idleCls}`}
        style={{ height: `${caretHeight}px` }}
      />
    );
  };

  const renderTypingStage = (showInlineStreak: boolean, idleHint: string, activeHint: string) => (
    <section aria-label="Typing passage stage" className="relative">
      <div
        ref={stageRef}
        tabIndex={0}
        role="textbox"
        aria-label="Typing test area. Click and start typing to begin."
        onFocus={() => setStageFocused(true)}
        onBlur={() => setStageFocused(false)}
        onKeyDown={handleStageKeyDown}
        onClick={() => {
          stageRef.current?.focus();
          mobileInputRef.current?.focus();
        }}
        className={`relative cursor-text overflow-hidden rounded-xl border p-6 transition-shadow focus:outline-none focus:ring-2 sm:p-8 ${
          isDark ? 'focus:ring-[#B8C4FF]' : 'focus:ring-[#00288E]'
        } ${t.card}`}
      >
        <div className={`absolute inset-x-0 top-0 h-1 ${isDark ? 'bg-[#1E1F26]' : 'bg-[#EEEDF7]'}`}>
          <div
            className={`h-full origin-left transition-transform duration-100 ${t.primaryBg}`}
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                hadError ? t.errorPill : 'bg-[#D1FAE5] text-[#065F46]'
              }`}
            >
              {finished ? 'Completed' : hadError ? 'Keep Focus' : started ? 'Clean Flow' : 'Ready'}
            </span>
            <span className={`text-xs ${t.muted}`}>
              {started && !finished
                ? activeHint
                : stageFocused
                  ? idleHint
                  : 'Click here to focus & type, or tap Watch Demo'}
            </span>
          </div>

          <div className={`flex items-center gap-3 font-mono text-xs tabular-nums ${t.muted}`}>
            {zenMode && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZenMode(false);
                }}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${t.outlineBtn}`}
              >
                <EyeOff className="h-3 w-3" />
                Exit Zen
              </button>
            )}
            {showInlineStreak && (
              <span>
                Streak{' '}
                <strong className={isDark ? 'text-[#E3E1EB]' : 'text-[#1A1B22]'}>{streak}</strong>
              </span>
            )}
            <span>
              {cursor} / {text.length}
            </span>
          </div>
        </div>

        <div className="pointer-events-none absolute right-5 top-11 z-20 flex flex-col items-end gap-1">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="tf-float-toast rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[11px] font-bold text-[#2A1700] shadow-sm"
            >
              {toast.label}
            </div>
          ))}
        </div>

        <div ref={wrapperRef} className="relative w-full select-none overflow-hidden py-3">
          {renderCaret()}

          {hasOverflowLeft && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r ${t.fadeFrom} to-transparent`}
            />
          )}

          <div
            ref={trackRef}
            className={`relative left-1/2 inline-block whitespace-pre font-mono text-xl leading-relaxed tracking-wide transition-transform duration-75 ease-out will-change-transform sm:text-[28px] ${t.muted}`}
            style={{ transform: `translate3d(${-trackOffsetX}px, 0, 0)` }}
          >
            {text.split('').map((ch, idx) => {
              const st = charStates[idx] ?? 'pending';
              const isJustTyped = idx === cursor - 1;
              let cls = '';
              if (st === 'correct') cls = isJustTyped ? `${t.successText} tf-char-pop` : t.successText;
              else if (st === 'error') cls = isJustTyped ? `${t.errorClass} tf-char-shake` : t.errorClass;
              return (
                <span
                  key={idx}
                  ref={(el) => {
                    charRefs.current[idx] = el;
                  }}
                  className={cls}
                >
                  {ch}
                </span>
              );
            })}
          </div>

          {hasOverflowRight && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l ${t.fadeFrom} to-transparent`}
            />
          )}
        </div>

        <input
          ref={mobileInputRef}
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Mobile typing input"
          onChange={handleMobileInput}
          className="sr-only"
        />
      </div>

      {finished && (
        <div
          className={`tf-surface-enter mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5 ${t.card} ${
            isDark ? 'border-[#B8C4FF]' : 'border-[#00288E]'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#F59E0B]" aria-hidden="true" />
              <h4 className="font-display text-lg font-bold">Sprint Complete</h4>
            </div>
            <p className={`text-xs sm:text-sm ${t.muted}`}>
              You hit {currentResult.netWpm} WPM (peak {currentResult.peakWpm}) with{' '}
              {currentResult.accuracyText} accuracy and a {currentResult.bestStreak}-keystroke streak.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveScreen('results')}
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-lg border px-4 text-xs font-semibold ${t.outlineBtn}`}
            >
              View Results
            </button>
            <button
              type="button"
              onClick={() => reset(true)}
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-lg border px-4 text-xs font-semibold ${t.primary}`}
            >
              Next Challenge
            </button>
          </div>
        </div>
      )}
    </section>
  );

  return (
    <div className={`flex flex-col gap-6 rounded-2xl border p-5 transition-colors duration-200 sm:p-7 ${t.shell}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveScreen('sprint')}
            aria-label="Go to TapForge Sprint Arena"
            className={`flex h-10 w-10 items-center justify-center rounded-lg border shadow-sm transition-opacity hover:opacity-90 ${t.primary}`}
          >
            {activeScreen === 'sprint' ? <Keyboard className="h-5 w-5" /> : <Gauge className="h-5 w-5" />}
          </button>
          <div>
            <p className="font-display text-lg font-bold leading-none">TapForge</p>
            <p className={`mt-0.5 text-xs font-medium ${t.muted}`}>{subtitle}</p>
          </div>
        </div>

        <nav aria-label="TapForge views" className="order-3 flex w-full justify-center md:order-2 md:w-auto">
          <div className={`inline-flex items-center gap-1 rounded-full border p-1 ${t.pillGroup}`}>
            {(
              [
                { id: 'sprint', label: 'Sprint Arena' },
                { id: 'tracker', label: 'Live Tracker' },
                { id: 'results', label: 'Results' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`h-8 whitespace-nowrap shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  activeScreen === item.id ? t.navActive : `${t.muted} hover:opacity-80`
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="order-2 flex flex-wrap items-center gap-2 md:order-3">
          {dailyStreak.count > 0 && (
            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${t.pillGroup}`}>
              <Calendar className={`h-3.5 w-3.5 ${t.primaryText}`} />
              {dailyStreak.count}d
            </span>
          )}
          <span className={`hidden items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums sm:inline-flex ${t.targetPill}`}>
            <Flag className="h-3.5 w-3.5" />
            Target {targetWpm} WPM
          </span>
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#F59E0B] px-2.5 py-1 text-xs font-bold tabular-nums text-[#2A1700] ${
              streakPopActive ? 'tf-streak-pop' : ''
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Combo x{multiplier}
          </span>
          {activeScreen !== 'results' && (
            <button
              type="button"
              onClick={toggleDemo}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 text-xs font-semibold ${t.outlineBtn}`}
            >
              {demoRunning ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {demoRunning ? 'Stop Demo' : 'Watch Demo'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? 'Switch TapForge to light theme' : 'Switch TapForge to dark theme'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${t.outlineBtn}`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Screen 1: Sprint Arena */}
      {activeScreen === 'sprint' && (
        <div className="flex flex-col gap-5">
          {!zenMode && (
            <>
              <div className="flex flex-col items-center gap-1.5 text-center">
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Test your typing skills
                </h2>
                <p className={`max-w-lg text-sm ${t.muted}`}>
                  Measure your speed, sharpen your accuracy, and keep your streak alive across timed sprints.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className={`rounded-xl border px-4 py-3 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${t.muted}`}>WPM</span>
                    <Gauge className={`h-4 w-4 ${t.primaryText}`} />
                  </div>
                  <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${t.primaryText}`}>{liveWpm}</p>
                </div>
                <div className={`rounded-xl border px-4 py-3 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${t.muted}`}>ACCURACY</span>
                    <CheckCircle2 className="h-4 w-4 text-[#047857]" />
                  </div>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums">{accuracy}%</p>
                </div>
                <div className={`rounded-xl border px-4 py-3 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${t.muted}`}>STREAK</span>
                    <Flame className="h-4 w-4 text-[#F59E0B]" />
                  </div>
                  <p className="mt-1 flex items-baseline gap-1.5 font-display text-3xl font-bold tabular-nums">
                    {streak}
                    <span className="text-xs font-semibold text-[#F59E0B]">x{multiplier}</span>
                  </p>
                </div>
                <div className={`rounded-xl border px-4 py-3 ${t.card}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${t.muted}`}>TIME LEFT</span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        finished ? t.primaryBg : started ? 'bg-[#047857]' : isDark ? 'bg-[#444653]' : 'bg-[#C4C5D5]'
                      }`}
                    />
                  </div>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums">{timeLeft}s</p>
                </div>
              </div>
            </>
          )}

          {renderTypingStage(false, 'Start typing or tap Watch Demo', 'Sprint active — keep the streak alive')}

          {!zenMode && (
            <>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => detailsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-opacity hover:opacity-80 ${t.muted}`}
                >
                  Scroll for weak keys &amp; controls
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Sprint Insights + Focus Controls */}
              <div ref={detailsRef} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Weak Keys & Practice */}
                <article className={`flex flex-col gap-4 rounded-xl border p-5 ${t.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Target className={`h-4 w-4 ${t.primaryText}`} />
                      <h3 className="font-display text-sm font-bold">Weak Keys &amp; Practice</h3>
                    </div>
                    {topWeakKeys.length > 0 && (
                      <button
                        type="button"
                        onClick={clearWeakKeys}
                        className={`text-xs font-semibold hover:underline ${t.muted}`}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className={`rounded-lg px-3 py-2 ${t.cardLow}`}>
                      <p className={`text-[11px] font-semibold ${t.muted}`}>Daily Streak</p>
                      <p className="font-display text-xl font-bold tabular-nums">{dailyStreak.count}d</p>
                    </div>
                    <div className={`rounded-lg px-3 py-2 ${t.cardLow}`}>
                      <p className={`text-[11px] font-semibold ${t.muted}`}>Runs Logged</p>
                      <p className="font-display text-xl font-bold tabular-nums">{history.length}</p>
                    </div>
                    <div className={`rounded-lg px-3 py-2 ${t.cardLow}`}>
                      <p className={`text-[11px] font-semibold ${t.muted}`}>Best WPM</p>
                      <p className={`font-display text-xl font-bold tabular-nums ${t.primaryText}`}>
                        {sessionBestWpm}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className={`text-xs font-semibold ${t.muted}`}>Most Missed Keys</p>
                    {topWeakKeys.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {topWeakKeys.map((item) => (
                          <span
                            key={item.rawKey}
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${t.errorPill}`}
                          >
                            {item.label} <span className="opacity-75">×{item.count}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className={`text-xs ${t.muted}`}>
                        Finish a sprint to track missed keys and unlock targeted drills.
                      </p>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={startWeakKeyDrill}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-4 text-xs font-semibold ${t.primary}`}
                    >
                      <Target className="h-3.5 w-3.5" />
                      Drill Weak Keys
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveScreen('results')}
                      className={`text-xs font-semibold hover:underline ${t.primaryText}`}
                    >
                      View Full Log
                    </button>
                  </div>
                </article>

                {/* Focus & Feel Controls */}
                <article className={`flex flex-col gap-4 rounded-xl border p-5 ${t.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className={`h-4 w-4 ${t.primaryText}`} />
                      <h3 className="font-display text-sm font-bold">Focus &amp; Feel</h3>
                    </div>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>Saved locally</span>
                  </div>

                  <div className="space-y-1.5">
                    <span className={`text-xs font-semibold ${t.muted}`}>Target WPM</span>
                    <div className={`grid grid-cols-4 gap-1 rounded-lg border p-1 ${t.pillGroup}`}>
                      {TARGET_WPM_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setTargetWpm(opt)}
                          className={`h-8 rounded-md text-xs font-bold tabular-nums transition-colors ${
                            targetWpm === opt ? t.primary : `${t.muted} hover:opacity-80`
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className={`text-xs font-semibold ${t.muted}`}>Caret Style</span>
                    <div className={`grid grid-cols-3 gap-1 rounded-lg border p-1 ${t.pillGroup}`}>
                      {(
                        [
                          { value: 'line', label: 'Line' },
                          { value: 'block', label: 'Block' },
                          { value: 'underline', label: 'Underline' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setCaretStyle(opt.value)}
                          className={`h-8 rounded-md text-xs font-bold transition-colors ${
                            caretStyle === opt.value ? t.primary : `${t.muted} hover:opacity-80`
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSoundEnabled((p) => !p)}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
                        soundEnabled ? `${t.targetPill} border-transparent` : t.outlineBtn
                      }`}
                    >
                      {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                      {soundEnabled ? 'Sound On' : 'Sound Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setZenMode((p) => !p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${
                        zenMode ? t.primary : t.outlineBtn
                      }`}
                    >
                      {zenMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {zenMode ? 'Exit Zen' : 'Zen Mode'}
                    </button>
                  </div>

                  <div className={`mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] font-medium ${t.divider} ${t.muted}`}>
                    <span>
                      <kbd className={`mr-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${t.cardLow} ${t.divider}`}>
                        Space
                      </kbd>
                      next word
                    </span>
                    <span>
                      <kbd className={`mr-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${t.cardLow} ${t.divider}`}>
                        Bksp
                      </kbd>
                      edit word
                    </span>
                    <span>
                      <kbd className={`mr-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${t.cardLow} ${t.divider}`}>
                        Esc
                      </kbd>
                      restart
                    </span>
                  </div>
                </article>
              </div>
            </>
          )}
        </div>
      )}

      {/* Screen 2: Live Tracker */}
      {activeScreen === 'tracker' && (
        <div className="flex flex-col gap-5">
          {!zenMode && (
            <>
              <div className="flex flex-col items-center gap-1.5 text-center">
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Test your typing skills
                </h2>
                <p className={`max-w-lg text-sm ${t.muted}`}>
                  Track your live WPM pace against your {targetWpm} WPM target with real-time precision.
                </p>
              </div>

              <div className={`flex flex-col items-center justify-between gap-6 rounded-xl border p-5 md:flex-row ${t.card}`}>
                <div className="flex items-center gap-4">
                  <div className="relative flex flex-col items-center justify-center">
                    <svg viewBox="0 0 180 105" className="h-28 w-44 overflow-visible" aria-hidden="true">
                      <path
                        d="M 20 90 A 70 70 0 0 1 160 90"
                        fill="none"
                        stroke={t.trackStroke}
                        strokeWidth="12"
                        strokeLinecap="round"
                      />
                      <line
                        x1={tickCoords.x1}
                        y1={tickCoords.y1}
                        x2={tickCoords.x2}
                        y2={tickCoords.y2}
                        stroke="#F59E0B"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 20 90 A 70 70 0 0 1 160 90"
                        fill="none"
                        stroke={t.gaugeColor}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={GAUGE_ARC_LENGTH}
                        strokeDashoffset={gaugeDashOffset}
                        style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.2, 0, 0, 1)' }}
                      />
                    </svg>
                    <div className="-mt-10 flex flex-col items-center">
                      <span className={`font-display text-4xl font-bold tabular-nums leading-none ${t.primaryText}`}>
                        {liveWpm}
                      </span>
                      <span className={`mt-1 text-[11px] font-semibold ${t.muted}`}>LIVE WPM</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-start gap-1.5">
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${t.pillGroup} ${t.muted}`}>
                      {getSpeedTier(liveWpm, targetWpm)}
                    </span>
                    <span className={`text-xs ${t.muted}`}>Target pace: {targetWpm} WPM</span>
                  </div>
                </div>

                <div className="grid w-full grid-cols-3 gap-3 md:w-auto md:min-w-[330px]">
                  <div className={`flex flex-col items-center rounded-xl p-4 ${t.cardLow}`}>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>PEAK</span>
                    <span className="mt-1 font-display text-2xl font-bold tabular-nums">{peakWpm}</span>
                  </div>
                  <div className={`flex flex-col items-center rounded-xl p-4 ${t.cardLow}`}>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>ACCURACY</span>
                    <span className={`mt-1 font-display text-2xl font-bold tabular-nums ${t.successText}`}>
                      {accuracy}%
                    </span>
                  </div>
                  <div className={`flex flex-col items-center rounded-xl p-4 ${t.cardLow}`}>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>TIME</span>
                    <span className="mt-1 font-display text-2xl font-bold tabular-nums">{timeLeft}s</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {renderTypingStage(true, 'Smooth caret tracks every keystroke', 'Live WPM updates every beat')}

          {!zenMode && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <article className={`rounded-xl border p-5 ${t.card}`}>
                <PaceChart samples={wpmSamples} targetWpm={targetWpm} isDark={isDark} />
              </article>

              <article className={`flex flex-col gap-4 rounded-xl border p-5 ${t.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gauge className={`h-4 w-4 ${t.primaryText}`} />
                    <h3 className="font-display text-sm font-bold">Live Run Breakdown</h3>
                  </div>
                  <span className={`text-xs font-semibold tabular-nums ${t.muted}`}>{paceDeltaText}</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className={`flex flex-col items-center rounded-lg p-3 ${t.cardLow}`}>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>WORDS</span>
                    <span className="mt-1 font-display text-xl font-bold tabular-nums">{wordsCompleted}</span>
                  </div>
                  <div className={`flex flex-col items-center rounded-lg p-3 ${t.cardLow}`}>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>RAW WPM</span>
                    <span className={`mt-1 font-display text-xl font-bold tabular-nums ${t.primaryText}`}>
                      {rawWpmLive}
                    </span>
                  </div>
                  <div className={`flex flex-col items-center rounded-lg p-3 ${t.cardLow}`}>
                    <span className={`text-[11px] font-semibold ${t.muted}`}>ERRORS</span>
                    <span
                      className={`mt-1 font-display text-xl font-bold tabular-nums ${
                        errorCount > 0 ? 'text-[#FF8FA3]' : t.successText
                      }`}
                    >
                      {errorCount}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className={`text-xs font-semibold ${t.muted}`}>Missed Keys This Run</span>
                  {topMissedThisRun.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {topMissedThisRun.map((item) => (
                        <span
                          key={item.rawKey}
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${t.errorPill}`}
                        >
                          {item.label} <span className="opacity-75">×{item.count}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className={`text-xs ${t.muted}`}>Clean run so far — zero missed keys.</p>
                  )}
                </div>

                <div className="mt-auto flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={startWeakKeyDrill}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold ${t.outlineBtn}`}
                  >
                    <Target className="h-3.5 w-3.5" />
                    Drill Weak Keys
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZenMode(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex items-center gap-1 text-xs font-semibold hover:opacity-80 ${t.muted}`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Zen Mode
                  </button>
                </div>
              </article>
            </div>
          )}
        </div>
      )}

      {/* Screen 3: Results Summary */}
      {activeScreen === 'results' && (
        <div className="tf-surface-enter flex flex-col gap-5">
          <div className={`grid grid-cols-1 gap-5 rounded-xl border p-6 lg:grid-cols-12 ${t.card}`}>
            <div className="flex flex-col justify-between gap-4 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    currentResult.targetCleared ? 'bg-[#D1FAE5] text-[#065F46]' : t.targetPill
                  }`}
                >
                  {currentResult.badgeText}
                </span>
                <span className={`font-mono text-xs tabular-nums ${t.muted}`}>{currentResult.label}</span>
              </div>

              <div className="flex items-center gap-4">
                <span className={`font-display text-5xl font-bold tabular-nums leading-none ${t.primaryText}`}>
                  {currentResult.netWpm}
                </span>
                <div>
                  <p className="font-display text-lg font-bold">Net WPM</p>
                  <p className={`text-xs font-semibold tabular-nums ${t.successText}`}>
                    {currentResult.targetDeltaText}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className={`rounded-lg p-3 ${t.cardLow}`}>
                  <p className={`text-[11px] font-semibold ${t.muted}`}>Accuracy</p>
                  <p className={`font-display text-xl font-bold tabular-nums ${t.successText}`}>
                    {currentResult.accuracyText}
                  </p>
                </div>
                <div className={`rounded-lg p-3 ${t.cardLow}`}>
                  <p className={`text-[11px] font-semibold ${t.muted}`}>Raw Speed</p>
                  <p className="font-display text-xl font-bold tabular-nums">{currentResult.rawWpm}</p>
                </div>
                <div className={`rounded-lg p-3 ${t.cardLow}`}>
                  <p className={`text-[11px] font-semibold ${t.muted}`}>Best Streak</p>
                  <p className="font-display text-xl font-bold tabular-nums">{currentResult.bestStreak}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveScreen('sprint')}
                  className={`inline-flex h-9 items-center rounded-lg border px-4 text-xs font-semibold ${t.outlineBtn}`}
                >
                  Open Sprint Arena
                </button>
                <button
                  type="button"
                  onClick={() => {
                    reset(true);
                    setActiveScreen('sprint');
                  }}
                  className={`inline-flex h-9 items-center rounded-lg border px-4 text-xs font-semibold ${t.primary}`}
                >
                  Next Challenge
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 lg:col-span-7">
              <PaceChart samples={currentResult.wpmSamples} targetWpm={targetWpm} isDark={isDark} />
              <div className="grid grid-cols-3 gap-2.5">
                {currentResult.splits.map((s) => (
                  <div key={s.label} className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold tabular-nums ${t.cardLow}`}>
                    <span className={t.muted}>{s.label}</span>
                    <span className={t.primaryText}>{s.wpm} WPM</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Personal Bests by Preset */}
            <section className={`flex flex-col gap-3 rounded-xl border p-5 lg:col-span-6 ${t.card}`}>
              <h3 className="font-display text-sm font-bold">Personal Bests by Preset</h3>
              <div className="flex flex-col gap-2">
                {FEATURED_PRESETS.map((preset) => {
                  const { result: rowStats, hasSaved } = getBestResultForPreset(preset.duration, preset.mode);
                  const isSelected = duration === preset.duration && mode === preset.mode;
                  return (
                    <button
                      key={preset.presetKey}
                      type="button"
                      onClick={() => {
                        setDuration(preset.duration);
                        setMode(preset.mode);
                      }}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold tabular-nums transition-colors ${
                        isSelected
                          ? `${t.cardLow} ${isDark ? 'border-[#B8C4FF]' : 'border-[#00288E]'}`
                          : `${t.outlineBtn}`
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {preset.label}
                        {!hasSaved && <span className={`text-[10px] font-normal ${t.muted}`}>Sample</span>}
                      </span>
                      <span className="flex items-center gap-4">
                        <span className={t.primaryText}>{rowStats.netWpm} WPM</span>
                        <span className={`w-12 text-right ${t.muted}`}>{rowStats.accuracyText}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Run History & Weak Keys */}
            <section className={`flex flex-col gap-3 rounded-xl border p-5 lg:col-span-6 ${t.card}`}>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-display text-sm font-bold">
                  <Calendar className={`h-4 w-4 ${t.primaryText}`} />
                  Run History ({history.length})
                </h3>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className={`inline-flex items-center gap-1 text-xs font-semibold hover:text-[#FF8FA3] ${t.muted}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>

              {historyTrend.length >= 2 && (
                <div className={`rounded-lg px-3 py-2 ${t.cardLow}`}>
                  <div className={`mb-1 flex items-center justify-between text-[11px] font-semibold tabular-nums ${t.muted}`}>
                    <span>WPM Over Time</span>
                    <span>
                      Avg {sessionAvgWpm} · Best {sessionBestWpm}
                    </span>
                  </div>
                  <svg viewBox="0 0 360 52" className="h-12 w-full overflow-visible" preserveAspectRatio="none">
                    <path
                      d={historySparkPath}
                      fill="none"
                      stroke={t.gaugeColor}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}

              {history.length > 0 ? (
                <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto pr-1">
                  {history.map((run, idx) => (
                    <div
                      key={`${run.completedAt ?? idx}-${idx}`}
                      className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums ${t.cardLow}`}
                    >
                      <span>{run.label}</span>
                      <span className="flex items-center gap-3">
                        <strong className={t.primaryText}>{run.netWpm} WPM</strong>
                        <span className={t.successText}>{run.accuracyText}</span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`rounded-lg p-4 text-center text-xs ${t.cardLow} ${t.muted}`}>
                  No completed runs logged yet. Finish a sprint to build your history and WPM-over-time chart.
                </div>
              )}

              <div className={`mt-auto flex flex-col gap-2 border-t pt-3 ${t.divider}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold ${t.muted}`}>Weak Keys to Drill</span>
                  <button
                    type="button"
                    onClick={startWeakKeyDrill}
                    className={`inline-flex items-center gap-1 text-xs font-semibold hover:underline ${t.primaryText}`}
                  >
                    <Target className="h-3.5 w-3.5" />
                    Drill Weak Keys
                  </button>
                </div>
                {topWeakKeys.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {topWeakKeys.map((item) => (
                      <span
                        key={item.rawKey}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs tabular-nums ${t.errorPill}`}
                      >
                        {item.label} ×{item.count}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className={`text-xs ${t.muted}`}>No missed keys recorded yet.</span>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Footer Dock */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${t.divider}`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className={`inline-flex items-center gap-1 rounded-full border p-1 ${t.pillGroup}`}>
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => reset(false, d, mode)}
                className={`h-8 whitespace-nowrap shrink-0 rounded-full px-3 text-xs font-bold tabular-nums transition-colors ${
                  duration === d ? t.primary : `${t.muted} hover:opacity-80`
                }`}
              >
                {d}s
              </button>
            ))}
          </div>

          <div className={`inline-flex flex-wrap items-center gap-1 rounded-full border p-1 ${t.pillGroup}`}>
            {(
              [
                { id: 'sprint', label: 'Sprint', icon: <Bolt className="h-3.5 w-3.5" /> },
                { id: 'words', label: 'Words', icon: <Shuffle className="h-3.5 w-3.5" /> },
                { id: 'quotes', label: 'Quotes', icon: <Quote className="h-3.5 w-3.5" /> },
                { id: 'code', label: 'Code', icon: <Code2 className="h-3.5 w-3.5" /> },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => reset(false, duration, m.id)}
                className={`inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-full px-3 text-xs font-bold transition-colors ${
                  mode === m.id ? t.primary : `${t.muted} hover:opacity-80`
                }`}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
            <button
              type="button"
              onClick={openCustomModal}
              className={`inline-flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-full px-3 text-xs font-bold transition-colors ${
                mode === 'custom' ? t.primary : `${t.muted} hover:opacity-80`
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Custom
            </button>
            {mode === 'drill' && (
              <span className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F59E0B] px-3 text-xs font-bold text-[#2A1700]">
                <Target className="h-3.5 w-3.5" />
                Drill
              </span>
            )}
          </div>

          {mode === 'words' && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !punctuationEnabled;
                  setPunctuationEnabled(next);
                  reset(false, duration, 'words', { punct: next, nums: numbersEnabled });
                }}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                  punctuationEnabled ? `${t.targetPill} border-transparent` : t.outlineBtn
                }`}
              >
                <Type className="h-3.5 w-3.5" />
                Punctuation
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !numbersEnabled;
                  setNumbersEnabled(next);
                  reset(false, duration, 'words', { punct: punctuationEnabled, nums: next });
                }}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                  numbersEnabled ? `${t.targetPill} border-transparent` : t.outlineBtn
                }`}
              >
                <Hash className="h-3.5 w-3.5" />
                Numbers
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            reset(activeScreen === 'results');
            if (activeScreen === 'results') setActiveScreen('sprint');
          }}
          className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3.5 text-xs font-semibold ${t.outlineBtn}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {activeScreen === 'results' ? 'New Sprint' : 'Restart Sprint'}
        </button>
      </div>

      {/* Custom Passage Modal */}
      {customModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setCustomModalOpen(false)}
        >
          <div
            className={`tf-surface-enter flex w-full max-w-xl flex-col gap-4 rounded-xl border p-6 shadow-2xl ${t.card}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                  <FileText className={`h-5 w-5 ${t.primaryText}`} />
                  Custom Passage
                </h3>
                <p className={`mt-0.5 text-xs ${t.muted}`}>
                  Paste any article, notes, or code snippet to practice your own text.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                aria-label="Close custom passage dialog"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${t.outlineBtn}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              rows={5}
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              placeholder="Paste or type your custom practice passage here..."
              className={`w-full resize-none rounded-lg border p-3 font-mono text-sm focus:outline-none focus:ring-2 ${
                isDark ? 'focus:ring-[#B8C4FF]' : 'focus:ring-[#00288E]'
              } ${t.cardLow} ${t.divider}`}
            />

            <div className={`flex items-center justify-between text-xs tabular-nums ${t.muted}`}>
              <span>
                {customDraft.trim() ? customDraft.trim().split(/\s+/).length : 0} words ·{' '}
                {customDraft.replace(/\s+/g, ' ').trim().length} chars
              </span>
              <span>Line breaks collapse into spaces</span>
            </div>

            <div className={`flex justify-end gap-2 border-t pt-3 ${t.divider}`}>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className={`inline-flex h-9 items-center rounded-lg border px-4 text-xs font-semibold ${t.outlineBtn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={customDraft.replace(/\s+/g, ' ').trim().length < 5}
                onClick={saveCustomPassage}
                className={`inline-flex h-9 items-center rounded-lg border px-4 text-xs font-semibold disabled:opacity-45 ${t.primary}`}
              >
                Start Typing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
