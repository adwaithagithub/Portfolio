import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { WorkItem } from '../data/resumeData';

interface ProjectDetailModalProps {
  item: WorkItem | null;
  allItems: WorkItem[];
  onClose: () => void;
  onSelect: (item: WorkItem) => void;
  onLaunchDemo: (item: WorkItem) => void;
}

export const ProjectDetailModal: React.FC<ProjectDetailModalProps> = ({
  item,
  allItems,
  onClose,
  onSelect,
  onLaunchDemo,
}) => {
  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const currentIdx = allItems.findIndex((i) => i.id === item.id);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && currentIdx >= 0) {
        onSelect(allItems[(currentIdx + 1) % allItems.length]);
      }
      if (e.key === 'ArrowLeft' && currentIdx >= 0) {
        onSelect(allItems[(currentIdx - 1 + allItems.length) % allItems.length]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [item, allItems, onClose, onSelect]);

  if (!item) return null;

  const currentIdx = allItems.findIndex((i) => i.id === item.id);
  const goPrev = () => onSelect(allItems[(currentIdx - 1 + allItems.length) % allItems.length]);
  const goNext = () => onSelect(allItems[(currentIdx + 1) % allItems.length]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-detail-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0d1c2d] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <span className="font-mono text-xs text-[#00dce5]">{item.subtitle}</span>
          <div className="flex items-center gap-1">
            {allItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous project"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#c7c6cc] transition-colors hover:bg-white/10 hover:text-[#d4e4fa]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next project"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#c7c6cc] transition-colors hover:bg-white/10 hover:text-[#d4e4fa]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="ml-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#c7c6cc] transition-colors hover:bg-white/10 hover:text-[#d4e4fa]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          {item.image && (
            <div className="relative h-56 overflow-hidden rounded-xl border border-white/10 bg-[#051424] sm:h-64">
              <img
                src={item.image}
                alt={item.imageAlt || item.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#051424]/75 via-transparent to-transparent" />
            </div>
          )}

          <div className="space-y-3">
            <h2
              id="project-detail-title"
              className="font-display text-2xl font-bold tracking-tight text-[#d4e4fa] sm:text-3xl"
            >
              {item.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#c7c6cc] sm:text-base">{item.context}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-white/10 py-4 font-mono text-xs">
            <span className="text-[#ebb2ff]">Outcome: {item.impact}</span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="text-[#00dce5]">{item.stack.join(' · ')}</span>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#d4e4fa]">
              Key Contributions
            </h3>
            <ul className="space-y-2.5 pl-4 text-sm leading-relaxed text-[#c7c6cc] list-disc">
              {item.bullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
          </div>

          {(item.hasLiveDemo || item.liveUrl || item.repoUrl) && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {item.hasLiveDemo && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLaunchDemo(item);
                  }}
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-6 text-sm font-semibold text-[#320047] transition-opacity hover:opacity-90"
                >
                  <Play className="h-4 w-4" />
                  {item.demoLabel ? `${item.demoLabel} Page` : 'Open Live Demo'}
                </button>
              )}
              {item.liveUrl && (
                <a
                  href={item.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#00dce5]/40 px-5 text-sm font-medium text-[#00dce5] transition-colors hover:border-[#00dce5] hover:bg-[#00dce5]/10"
                >
                  Open Live Site
                </a>
              )}
              {item.repoUrl && (
                <a
                  href={item.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-5 text-sm font-medium text-[#d4e4fa] transition-colors hover:border-[#00dce5]/60 hover:text-[#00dce5]"
                >
                  View Repo on GitHub
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
