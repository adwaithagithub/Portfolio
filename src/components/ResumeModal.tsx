import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileText, X } from 'lucide-react';
import {
  EDUCATION,
  EXPERIENCE,
  FEATURED_WORK,
  PROFILE,
  RESUME_PDF_URL,
  SKILL_GROUPS,
} from '../data/resumeData';

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ResumeModal: React.FC<ResumeModalProps> = ({ isOpen, onClose }) => {
  const [viewMode, setViewMode] = useState<'formatted' | 'pdf'>('formatted');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const typingProject = FEATURED_WORK.find((w) => w.id === 'typing-speed-test');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0d1c2d] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-[#00dce5]" aria-hidden="true" />
            <h2
              id="resume-modal-title"
              className="font-display text-lg font-semibold text-[#d4e4fa]"
            >
              Resume — {PROFILE.name}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg bg-[#051424] p-1">
              <button
                type="button"
                onClick={() => setViewMode('formatted')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'formatted'
                    ? 'bg-[#1c2b3c] text-[#d4e4fa]'
                    : 'text-[#c7c6cc] hover:text-[#d4e4fa]'
                }`}
              >
                Formatted
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pdf')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'pdf'
                    ? 'bg-[#1c2b3c] text-[#d4e4fa]'
                    : 'text-[#c7c6cc] hover:text-[#d4e4fa]'
                }`}
              >
                Original PDF
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-3 text-xs font-medium text-[#d4e4fa] transition-colors hover:border-[#00dce5]/60 hover:text-[#00dce5]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Email'}
            </button>

            <a
              href={RESUME_PDF_URL}
              download="Adwaitha_J_Chandran_Resume.pdf"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-3.5 text-xs font-semibold text-[#320047] transition-opacity hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume dialog"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#c7c6cc] transition-colors hover:bg-white/10 hover:text-[#d4e4fa]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#051424]">
          {viewMode === 'pdf' ? (
            <div className="h-[72vh] w-full bg-[#122131]">
              <iframe
                src={RESUME_PDF_URL}
                title="Adwaitha J Chandran Resume PDF"
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-8 p-6 sm:p-10">
              <div className="border-b border-white/10 pb-6">
                <h3 className="font-display text-3xl font-bold tracking-tight text-[#d4e4fa]">
                  {PROFILE.name}
                </h3>
                <p className="mt-1 text-base font-medium text-[#00dce5]">{PROFILE.title}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-[#c7c6cc]">
                  <span>{PROFILE.location}</span>
                  <span aria-hidden="true">·</span>
                  <a href={PROFILE.phoneHref} className="hover:text-[#d4e4fa]">
                    {PROFILE.phone}
                  </a>
                  <span aria-hidden="true">·</span>
                  <a href={PROFILE.emailHref} className="hover:text-[#d4e4fa]">
                    {PROFILE.email}
                  </a>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-[#ebb2ff]">
                  <a
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                  >
                    {PROFILE.linkedinLabel}
                  </a>
                  <span className="text-[#c7c6cc]" aria-hidden="true">
                    ·
                  </span>
                  <a
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                  >
                    {PROFILE.githubLabel}
                  </a>
                </div>
              </div>

              <section className="space-y-2">
                <h4 className="font-display text-sm font-semibold tracking-wide text-[#00dce5]">
                  Professional Summary
                </h4>
                <p className="text-sm leading-relaxed text-[#c7c6cc]">{PROFILE.summary}</p>
              </section>

              <section className="space-y-3">
                <h4 className="font-display text-sm font-semibold tracking-wide text-[#00dce5]">
                  Technical Skills
                </h4>
                <div className="space-y-2.5 text-sm leading-relaxed">
                  {SKILL_GROUPS.map((group) => (
                    <p key={group.id} className="text-[#c7c6cc]">
                      <span className="font-semibold text-[#d4e4fa]">{group.title}: </span>
                      {group.items.join(', ')}
                    </p>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="font-display text-sm font-semibold tracking-wide text-[#00dce5]">
                  Professional Experience
                </h4>
                {EXPERIENCE.map((exp) => (
                  <div key={exp.company} className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h5 className="font-display text-base font-semibold text-[#d4e4fa]">
                        {exp.role}, {exp.company}
                      </h5>
                      <span className="font-mono text-xs text-[#ebb2ff]">{exp.period}</span>
                    </div>
                    <ul className="space-y-2 pl-4 text-sm leading-relaxed text-[#c7c6cc] list-disc">
                      {exp.highlights.map((item, idx) => (
                        <li key={idx}>{item.text}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>

              {typingProject && (
                <section className="space-y-3">
                  <h4 className="font-display text-sm font-semibold tracking-wide text-[#00dce5]">
                    Projects
                  </h4>
                  <div className="space-y-2">
                    <p className="font-display text-base font-semibold text-[#d4e4fa]">
                      {typingProject.title}{' '}
                      <span className="font-mono text-xs font-normal text-[#c7c6cc]">
                        | {typingProject.stack.join(', ')}
                      </span>
                    </p>
                    <ul className="space-y-1.5 pl-4 text-sm leading-relaxed text-[#c7c6cc] list-disc">
                      {typingProject.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              )}

              <section className="space-y-2 border-t border-white/10 pt-6">
                <h4 className="font-display text-sm font-semibold tracking-wide text-[#00dce5]">
                  Education
                </h4>
                <p className="font-display text-base font-semibold text-[#d4e4fa]">
                  {EDUCATION.fullDegree}
                </p>
                <p className="text-sm text-[#c7c6cc]">
                  {EDUCATION.institution} · Graduated {EDUCATION.graduationYear}
                </p>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
