import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Timer, X } from 'lucide-react';
import { TYPING_PASSAGES } from '../data/resumeData';

interface TypingTestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DURATIONS = [30, 60, 120];

export const TypingTestModal: React.FC<TypingTestModalProps> = ({ isOpen, onClose }) => {
  const [duration, setDuration] = useState<number>(60);
  const [passageIdx, setPassageIdx] = useState<number>(0);
  const [input, setInput] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [started, setStarted] = useState<boolean>(false);
  const [finished, setFinished] = useState<boolean>(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const passage = TYPING_PASSAGES[passageIdx];

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
      clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !started || finished) return;
    if (timeLeft <= 0) {
      setFinished(true);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, started, finished, timeLeft]);

  const stats = useMemo(() => {
    let correct = 0;
    for (let i = 0; i < input.length; i++) {
      if (input[i] === passage[i]) correct++;
    }
    const elapsedSeconds = Math.max(duration - timeLeft, started ? 1 : 0);
    const wpm =
      elapsedSeconds > 0 ? Math.round((correct / 5) / (elapsedSeconds / 60)) : 0;
    const accuracy =
      input.length > 0 ? Math.round((correct / input.length) * 100) : 100;
    return { correct, total: input.length, wpm, accuracy };
  }, [input, passage, duration, timeLeft, started]);

  if (!isOpen) return null;

  const resetTest = (newDuration = duration, newPassageIdx = passageIdx) => {
    setDuration(newDuration);
    setPassageIdx(newPassageIdx);
    setInput('');
    setTimeLeft(newDuration);
    setStarted(false);
    setFinished(false);
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (finished) return;
    const value = e.target.value;
    if (value.length > passage.length) return;
    if (!started && value.length > 0) {
      setStarted(true);
    }
    setInput(value);
    if (value.length === passage.length) {
      setFinished(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="typing-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#ebb2ff]/35 bg-[#0d1c2d] shadow-2xl shadow-[#ebb2ff]/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <Timer className="h-5 w-5 text-[#ebb2ff]" aria-hidden="true" />
            <div>
              <h2
                id="typing-modal-title"
                className="font-display text-lg font-semibold text-[#d4e4fa]"
              >
                Typing Speed Test
              </h2>
              <p className="font-mono text-xs text-[#c7c6cc]">
                Interactive demo inspired by Adwaitha&apos;s Angular 22 project
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close typing speed test"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#c7c6cc] transition-colors hover:bg-white/10 hover:text-[#d4e4fa]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 rounded-lg bg-[#051424] p-1">
              {DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => resetTest(sec, passageIdx)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                    duration === sec
                      ? 'bg-[#ebb2ff] text-[#320047]'
                      : 'text-[#c7c6cc] hover:text-[#d4e4fa]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#051424] p-1">
              {TYPING_PASSAGES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => resetTest(duration, idx)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    passageIdx === idx
                      ? 'bg-[#1c2b3c] text-[#00dce5]'
                      : 'text-[#c7c6cc] hover:text-[#d4e4fa]'
                  }`}
                >
                  Passage {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-y border-white/10 py-4">
            <div>
              <p className="font-mono text-xs text-[#c7c6cc]">Speed</p>
              <p className="font-display text-3xl font-bold tabular-nums text-[#00dce5]">
                {stats.wpm} <span className="font-mono text-xs font-normal text-[#c7c6cc]">WPM</span>
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-[#c7c6cc]">Accuracy</p>
              <p className="font-display text-3xl font-bold tabular-nums text-[#ebb2ff]">
                {stats.accuracy}%
              </p>
            </div>
            <div>
              <p className="font-mono text-xs text-[#c7c6cc]">Time Remaining</p>
              <p className="font-display text-3xl font-bold tabular-nums text-[#d4e4fa]">
                {timeLeft}s
              </p>
            </div>
          </div>

          <div
            onClick={() => inputRef.current?.focus()}
            className="cursor-text rounded-xl border border-white/10 bg-[#051424] p-5 font-mono text-base leading-relaxed tracking-wide sm:text-lg"
          >
            {passage.split('').map((char, idx) => {
              let cls = 'text-[#77879c]';
              if (idx < input.length) {
                cls =
                  input[idx] === char
                    ? 'text-[#00dce5]'
                    : 'rounded-sm bg-[#ff5c7c]/20 text-[#ff8fa3] underline decoration-[#ff5c7c]';
              } else if (idx === input.length && !finished) {
                cls = 'rounded-sm bg-[#ebb2ff]/25 text-[#f8d8ff]';
              }
              return (
                <span key={idx} className={cls}>
                  {char}
                </span>
              );
            })}
          </div>

          <textarea
            ref={inputRef}
            value={input}
            onChange={handleChange}
            disabled={finished}
            rows={2}
            placeholder={
              finished
                ? 'Test complete — click Restart to try again.'
                : 'Start typing here to begin the countdown timer...'
            }
            aria-label="Typing speed test input"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            className="w-full resize-none rounded-xl border border-white/15 bg-[#122131] px-4 py-3 font-mono text-sm text-[#d4e4fa] placeholder:text-[#8b9bb0] focus:border-[#00dce5] focus:outline-none disabled:opacity-60"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#c7c6cc]">
              {finished
                ? `Completed with ${stats.correct} correct out of ${stats.total} typed characters (${stats.wpm} WPM, ${stats.accuracy}% accuracy).`
                : 'Timer starts automatically on your first keystroke.'}
            </p>
            <button
              type="button"
              onClick={() => resetTest()}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-5 text-sm font-semibold text-[#320047] transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              Restart Test
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
