import React, { useEffect, useState } from 'react';
import { Check, Copy, Mail, Phone, Send, X } from 'lucide-react';
import { PROFILE } from '../data/resumeData';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOPICS = ['Full-Time Role', 'Interview Request', 'Collaboration'];

export const ContactModal: React.FC<ContactModalProps> = ({ isOpen, onClose }) => {
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [submitted, setSubmitted] = useState(false);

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

  const copyText = async (value: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setCopiedField(null);
    }
  };

  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    `${topic} — from ${name || 'Portfolio Visitor'}`
  )}&body=${encodeURIComponent(
    `${message}\n\nSender: ${name || 'Not provided'}\nReply to: ${senderEmail || 'Not provided'}`
  )}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0d1c2d] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2
              id="contact-modal-title"
              className="font-display text-lg font-semibold text-[#d4e4fa]"
            >
              Contact {PROFILE.name}
            </h2>
            <p className="text-xs text-[#c7c6cc]">{PROFILE.location}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#c7c6cc] transition-colors hover:bg-white/10 hover:text-[#d4e4fa]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => copyText(PROFILE.email, 'email')}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#051424] px-4 py-3 text-left transition-colors hover:border-[#00dce5]/50"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-mono text-[11px] text-[#00dce5]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Email
                </p>
                <p className="mt-0.5 truncate text-xs text-[#d4e4fa]">{PROFILE.email}</p>
              </div>
              {copiedField === 'email' ? (
                <Check className="h-4 w-4 shrink-0 text-[#00dce5]" />
              ) : (
                <Copy className="h-4 w-4 shrink-0 text-[#c7c6cc]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => copyText(PROFILE.phone, 'phone')}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#051424] px-4 py-3 text-left transition-colors hover:border-[#ebb2ff]/50"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-mono text-[11px] text-[#ebb2ff]">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Phone
                </p>
                <p className="mt-0.5 truncate font-mono text-xs tabular-nums text-[#d4e4fa]">
                  {PROFILE.phone}
                </p>
              </div>
              {copiedField === 'phone' ? (
                <Check className="h-4 w-4 shrink-0 text-[#ebb2ff]" />
              ) : (
                <Copy className="h-4 w-4 shrink-0 text-[#c7c6cc]" />
              )}
            </button>
          </div>

          {submitted ? (
            <div className="space-y-4 rounded-xl border border-[#00dce5]/30 bg-[#051424] p-5">
              <p className="font-display text-base font-semibold text-[#00dce5]">
                Message draft ready
              </p>
              <p className="text-sm leading-relaxed text-[#c7c6cc]">
                Your inquiry for <strong className="text-[#d4e4fa]">{topic}</strong> is ready to
                send via your default email client to {PROFILE.email}.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={mailtoHref}
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-5 text-sm font-semibold text-[#320047] transition-opacity hover:opacity-90"
                >
                  <Send className="h-4 w-4" />
                  Open Email Client
                </a>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="inline-flex h-10 items-center whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-4 text-sm text-[#d4e4fa] transition-colors hover:bg-white/5"
                >
                  Edit Message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      topic === t
                        ? 'bg-[#ebb2ff] text-[#320047]'
                        : 'bg-[#051424] text-[#c7c6cc] hover:text-[#d4e4fa]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#c7c6cc]">Your Name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="h-10 w-full rounded-lg border border-white/15 bg-[#051424] px-3 text-sm text-[#d4e4fa] placeholder:text-[#7c8c9f] focus:border-[#00dce5] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#c7c6cc]">Your Email</span>
                  <input
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="h-10 w-full rounded-lg border border-white/15 bg-[#051424] px-3 text-sm text-[#d4e4fa] placeholder:text-[#7c8c9f] focus:border-[#00dce5] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#c7c6cc]">Message</span>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share role details, project scope, or preferred interview times..."
                  className="w-full resize-none rounded-lg border border-white/15 bg-[#051424] px-3 py-2.5 text-sm text-[#d4e4fa] placeholder:text-[#7c8c9f] focus:border-[#00dce5] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 items-center whitespace-nowrap shrink-0 rounded-lg px-4 text-sm text-[#c7c6cc] transition-colors hover:text-[#d4e4fa]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-5 text-sm font-semibold text-[#320047] transition-opacity hover:opacity-90"
                >
                  <Send className="h-4 w-4" />
                  Prepare Email
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
