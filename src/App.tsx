import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  Github,
  GraduationCap,
  Layers,
  Linkedin,
  Mail,
  Menu,
  Play,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import {
  EDUCATION,
  EXPERIENCE,
  FEATURED_WORK,
  IMPACT_METRICS,
  PROFILE,
  RESUME_PDF_URL,
  SKILL_GROUPS,
  SkillGroup,
  WorkItem,
} from './data/resumeData';
import { HeroAtmosphere } from './components/HeroAtmosphere';
import { TiltGlassCard } from './components/TiltGlassCard';
import { TapForgeApp } from './components/TapForgeApp';
import { SettleFlowApp } from './components/SettleFlowApp';
import { ResumeModal } from './components/ResumeModal';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { ContactModal } from './components/ContactModal';

const NAV_LINKS = [
  { id: 'skills', label: 'Skills', href: '#skills' },
  { id: 'experience', label: 'Experience', href: '#experience' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'education', label: 'Education', href: '#education' },
];

function renderSkillIcon(icon: SkillGroup['icon']) {
  switch (icon) {
    case 'layers':
      return <Layers className="h-5 w-5" aria-hidden="true" />;
    case 'cpu':
      return <Cpu className="h-5 w-5" aria-hidden="true" />;
    case 'database':
      return <Database className="h-5 w-5" aria-hidden="true" />;
    case 'wrench':
      return <Wrench className="h-5 w-5" aria-hidden="true" />;
  }
}

function parseHashRoute(): 'portfolio' | 'typing-test' | 'expense-tracker' {
  if (window.location.hash === '#/typing-test') return 'typing-test';
  if (window.location.hash === '#/expense-tracker') return 'expense-tracker';
  return 'portfolio';
}

export default function App() {
  const [route, setRoute] = useState<'portfolio' | 'typing-test' | 'expense-tracker'>(
    parseHashRoute
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const [resumeOpen, setResumeOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      setRoute(parseHashRoute());
    };
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  const openDemoPage = (item: WorkItem) => {
    const target = item.demoRoute === 'expense-tracker' ? 'expense-tracker' : 'typing-test';
    window.location.hash = `#/${target}`;
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToPortfolio = () => {
    window.location.hash = '#projects';
    setRoute('portfolio');
    requestAnimationFrame(() => {
      document.getElementById('projects')?.scrollIntoView({ behavior: 'auto' });
    });
  };

  useEffect(() => {
    if (route !== 'portfolio') return;
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      Boolean
    ) as HTMLElement[];

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [route]);

  const project = FEATURED_WORK[0];

  if (route === 'typing-test') {
    return (
      <div className="min-h-screen bg-[#051424] text-[#d4e4fa]">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#051424]/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
            <button
              type="button"
              onClick={backToPortfolio}
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-2 font-mono text-xs text-[#d4e4fa] transition-colors hover:bg-white/5 hover:text-[#00dce5]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Portfolio
            </button>

            <span className="truncate font-display text-sm font-semibold text-[#d4e4fa] sm:text-base">
              TapForge — Typing Speed Test
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={PROFILE.typingLiveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-3 font-mono text-xs font-semibold text-[#320047] transition-opacity hover:opacity-90"
              >
                <span className="hidden sm:inline">Live App</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={PROFILE.typingRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-3 font-mono text-xs text-[#d4e4fa] transition-colors hover:border-[#00dce5]/60 hover:text-[#00dce5]"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">GitHub Repo</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-6 sm:py-12">
          <TapForgeApp autoFocus />

          {project && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono text-xs text-[#c7c6cc]">
              <span>{project.stack.join(' · ')}</span>
              <span>Built by {PROFILE.name}</span>
            </div>
          )}
        </main>
      </div>
    );
  }

  const expenseProject = FEATURED_WORK.find((w) => w.demoRoute === 'expense-tracker');

  if (route === 'expense-tracker') {
    return (
      <div className="min-h-screen bg-[#051424] text-[#d4e4fa]">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#051424]/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
            <button
              type="button"
              onClick={backToPortfolio}
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-2 font-mono text-xs text-[#d4e4fa] transition-colors hover:bg-white/5 hover:text-[#00dce5]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Portfolio
            </button>

            <span className="truncate font-display text-sm font-semibold text-[#d4e4fa] sm:text-base">
              SettleFlow — Expense Tracker
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={PROFILE.expenseLiveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-3 font-mono text-xs font-semibold text-[#320047] transition-opacity hover:opacity-90"
              >
                <span className="hidden sm:inline">Live App</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={PROFILE.expenseRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-3 font-mono text-xs text-[#d4e4fa] transition-colors hover:border-[#00dce5]/60 hover:text-[#00dce5]"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">GitHub Repo</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1160px] px-4 py-8 sm:px-6 sm:py-10">
          <SettleFlowApp />

          {expenseProject && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono text-xs text-[#c7c6cc]">
              <span>{expenseProject.stack.join(' · ')}</span>
              <span>Built by {PROFILE.name}</span>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#051424] text-[#d4e4fa]">
      {/* Sticky Top Navigation Bar (3-zone contract) */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#051424]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={() => setMobileMenuOpen(false)}
            className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-[#d4e4fa] transition-colors hover:text-[#ebb2ff]"
          >
            {PROFILE.name}
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 font-mono text-[13px] transition-colors ${
                    isActive
                      ? 'border-[#00dce5] text-[#d4e4fa]'
                      : 'border-transparent text-[#c7c6cc] hover:text-[#d4e4fa]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="hidden h-9 items-center whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-4 font-mono text-xs font-semibold text-[#320047] transition-opacity hover:opacity-90 md:inline-flex"
            >
              Contact Me
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#d4e4fa] transition-colors hover:bg-white/10 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-white/10 bg-[#051424]/95 px-6 py-4 backdrop-blur-md md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-11 items-center rounded-lg px-3 font-mono text-sm text-[#c7c6cc] transition-colors hover:bg-white/5 hover:text-[#d4e4fa]"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setContactOpen(true);
                }}
                className="mt-2 inline-flex h-11 items-center justify-center rounded-lg bg-[#ebb2ff] px-4 font-mono text-sm font-semibold text-[#320047]"
              >
                Contact Me
              </button>
            </div>
          </nav>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative flex min-h-[90vh] flex-col justify-center overflow-hidden pt-24 pb-16">
          <HeroAtmosphere />

          <div className="relative z-10 mx-auto w-full max-w-[1200px] px-6">
            <div className="max-w-3xl">
              <p className="mb-5 font-mono text-xs tracking-wide text-[#00dce5] sm:text-sm">
                {PROFILE.title} · {PROFILE.location}
              </p>

              <h1
                className="font-display text-5xl font-bold leading-[1.06] tracking-[-0.03em] text-[#d4e4fa] sm:text-6xl md:text-[76px]"
                style={{ textWrap: 'balance' }}
              >
                {PROFILE.firstName}
                <br />
                <span className="text-[#ebb2ff]">{PROFILE.lastName}</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#c7c6cc] sm:text-xl">
                Front-End Developer specializing in high-performance{' '}
                <span className="font-medium text-[#00dce5]">Angular</span> ecosystems—Standalone
                Components, Signals, modern Control Flow, and scalable TypeScript interfaces.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <a
                  href="#projects"
                  className="inline-flex h-12 items-center gap-2.5 whitespace-nowrap shrink-0 rounded-lg bg-[#ebb2ff] px-6 font-display text-sm font-semibold text-[#320047] shadow-lg shadow-[#ebb2ff]/15 transition-opacity hover:opacity-90 sm:text-base"
                >
                  View My Work
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => setResumeOpen(true)}
                  className="inline-flex h-12 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#ebb2ff]/50 bg-[#051424]/40 px-6 font-display text-sm font-semibold text-[#ebb2ff] backdrop-blur-sm transition-colors hover:border-[#ebb2ff] hover:bg-[#ebb2ff]/10 sm:text-base"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  View Resume
                </button>

                <div className="ml-1 flex items-center gap-2">
                  <a
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub profile"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#051424]/50 text-[#c7c6cc] transition-colors hover:border-[#00dce5]/50 hover:text-[#00dce5]"
                  >
                    <Github className="h-4 w-4" />
                  </a>
                  <a
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn profile"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#051424]/50 text-[#c7c6cc] transition-colors hover:border-[#ebb2ff]/50 hover:text-[#ebb2ff]"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    aria-label="Open contact form"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#051424]/50 text-[#c7c6cc] transition-colors hover:border-[#00dce5]/50 hover:text-[#00dce5]"
                  >
                    <Mail className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Full-width 4-column Impact Strip below hero split */}
            <div className="mt-16 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 md:grid-cols-4 md:gap-8">
              {IMPACT_METRICS.map((metric) => (
                <div key={metric.label} className="space-y-1">
                  <p className="font-display text-2xl font-bold tabular-nums text-[#d4e4fa] sm:text-3xl">
                    {metric.value}
                  </p>
                  <p className="text-sm font-medium text-[#00dce5]">{metric.label}</p>
                  <p className="text-xs text-[#c7c6cc]">{metric.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Technical Skills Section */}
        <section id="skills" className="scroll-mt-20 bg-[#010f1f] py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="mb-14 flex flex-col items-center text-center">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#d4e4fa] sm:text-4xl">
                Technical Arsenal
              </h2>
              <div className="mt-3 h-0.5 w-20 bg-[#00dce5]" aria-hidden="true" />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {SKILL_GROUPS.map((group) => {
                const isTertiary = group.accent === 'tertiary';
                return (
                  <TiltGlassCard
                    key={group.id}
                    className="flex flex-col rounded-2xl p-7 sm:p-8"
                  >
                    <div className="mb-6 flex items-center gap-4">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          isTertiary
                            ? 'bg-[#00dce5]/12 text-[#00dce5]'
                            : 'bg-[#ebb2ff]/12 text-[#ebb2ff]'
                        }`}
                      >
                        {renderSkillIcon(group.icon)}
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#d4e4fa]">
                        {group.title}
                      </h3>
                    </div>

                    <ul className="grid grid-cols-1 gap-y-2.5 text-sm leading-relaxed sm:grid-cols-2 sm:gap-x-6">
                      {group.items.map((skill) => (
                        <li
                          key={skill}
                          className="border-b border-white/[0.06] pb-2 font-mono text-[13px] text-[#c7c6cc]"
                        >
                          {skill}
                        </li>
                      ))}
                    </ul>
                  </TiltGlassCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* Experience & Featured Work Section */}
        <section id="experience" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Professional Experience */}
              <div className="lg:col-span-5">
                <div className="mb-10">
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-[#d4e4fa]">
                    Experience
                  </h2>
                  <div className="mt-3 h-0.5 w-16 bg-[#00dce5]" aria-hidden="true" />
                </div>

                <div className="relative pl-6">
                  <div
                    className="timeline-line absolute bottom-0 left-0 top-1.5 w-[2px]"
                    aria-hidden="true"
                  />
                  {EXPERIENCE.map((exp) => (
                    <article key={exp.company} className="relative space-y-5">
                      <span
                        className="absolute -left-[29px] top-1.5 h-3 w-3 rounded-full bg-[#00dce5] shadow-[0_0_12px_rgba(0,220,229,0.65)]"
                        aria-hidden="true"
                      />

                      <div className="space-y-1">
                        <p className="font-mono text-xs font-medium tracking-wide text-[#00dce5]">
                          {exp.period}
                        </p>
                        <h3 className="font-display text-2xl font-semibold text-[#d4e4fa]">
                          {exp.role}
                        </h3>
                        <p className="text-sm text-[#c7c6cc]">
                          {exp.company} · {exp.location}
                        </p>
                      </div>

                      <ul className="space-y-3.5 text-sm leading-relaxed text-[#c7c6cc]">
                        {exp.highlights.map((item, idx) => (
                          <li key={idx} className="flex gap-3">
                            <span
                              className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#ebb2ff]/70"
                              aria-hidden="true"
                            />
                            <span>
                              {item.text}
                              {item.metric && (
                                <span className="ml-2 font-mono text-xs text-[#ebb2ff]">
                                  ({item.metric})
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>

              {/* Right Column: Projects */}
              <div id="projects" className="scroll-mt-24 lg:col-span-7">
                <div className="mb-10">
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-[#d4e4fa]">
                    Projects
                  </h2>
                  <div className="mt-3 h-0.5 w-16 bg-[#ebb2ff]" aria-hidden="true" />
                </div>

                <div className="flex flex-col gap-6">
                  {FEATURED_WORK.map((item) => {
                    const isTertiary = item.accent === 'tertiary';
                    const handlePrimaryAction = () => {
                      if (item.hasLiveDemo && item.demoRoute) {
                        openDemoPage(item);
                      } else {
                        setSelectedWork(item);
                      }
                    };

                    return (
                      <TiltGlassCard
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={handlePrimaryAction}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handlePrimaryAction();
                          }
                        }}
                        className="group cursor-pointer overflow-hidden rounded-2xl"
                      >
                        <div className="space-y-5 p-7 sm:p-8">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="space-y-1.5">
                              <p
                                className={`font-mono text-xs ${
                                  isTertiary ? 'text-[#00dce5]' : 'text-[#ebb2ff]'
                                }`}
                              >
                                {item.subtitle}
                              </p>
                              <h3
                                className={`font-display text-2xl font-semibold tracking-tight text-[#d4e4fa] transition-colors ${
                                  isTertiary
                                    ? 'group-hover:text-[#00dce5]'
                                    : 'group-hover:text-[#ebb2ff]'
                                }`}
                              >
                                {item.title}
                              </h3>
                            </div>
                            {item.repoUrl && (
                              <a
                                href={item.repoUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`View ${item.title} on GitHub`}
                                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-3 font-mono text-[11px] text-[#c7c6cc] transition-colors hover:border-[#00dce5]/60 hover:text-[#00dce5]"
                              >
                                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                                Repo
                                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                              </a>
                            )}
                          </div>

                          <p className="text-sm leading-relaxed text-[#c7c6cc]">{item.summary}</p>

                          <ul className="space-y-2 text-sm leading-relaxed text-[#c7c6cc]">
                            {item.bullets.map((bullet, idx) => (
                              <li key={idx} className="flex gap-3">
                                <span
                                  className={`mt-2 h-1 w-1 shrink-0 rounded-full ${
                                    isTertiary ? 'bg-[#ebb2ff]' : 'bg-[#00dce5]'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                            <p
                              className={`font-mono text-xs ${
                                isTertiary ? 'text-[#ebb2ff]' : 'text-[#00dce5]'
                              }`}
                            >
                              {item.stack.join(' · ')}
                            </p>

                            <div className="flex flex-wrap items-center gap-2.5">
                              {item.hasLiveDemo ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openDemoPage(item);
                                    }}
                                    className={`inline-flex h-9 items-center gap-2 whitespace-nowrap shrink-0 rounded-lg px-4 text-xs font-semibold transition-opacity hover:opacity-90 ${
                                      isTertiary
                                        ? 'bg-[#00dce5] text-[#003739]'
                                        : 'bg-[#ebb2ff] text-[#320047]'
                                    }`}
                                  >
                                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                    {item.demoLabel ?? 'Open Live Demo'}
                                  </button>
                                  {item.liveUrl && (
                                    <a
                                      href={item.liveUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#00dce5]/40 px-3.5 text-xs font-medium text-[#00dce5] transition-colors hover:border-[#00dce5] hover:bg-[#00dce5]/10"
                                    >
                                      Live Site
                                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                    </a>
                                  )}
                                </>
                              ) : (
                                item.liveUrl && (
                                  <a
                                    href={item.liveUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#00dce5] px-4 text-xs font-semibold text-[#003739] transition-opacity hover:opacity-90"
                                  >
                                    Live Site
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  </a>
                                )
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedWork(item);
                                }}
                                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/15 px-3.5 text-xs font-medium text-[#d4e4fa] transition-colors hover:border-[#00dce5]/60 hover:text-[#00dce5]"
                              >
                                Details
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </TiltGlassCard>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Professional Summary & Education Section */}
        <section id="education" className="scroll-mt-20 bg-[#0d1c2d] py-20 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="grid grid-cols-1 items-stretch gap-8 md:grid-cols-2">
              {/* Core Professional Summary */}
              <TiltGlassCard className="flex flex-col justify-between rounded-2xl p-8 sm:p-10">
                <div>
                  <p className="mb-3 font-mono text-xs tracking-wide text-[#00dce5]">
                    Executive Summary
                  </p>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-[#d4e4fa]">
                    Professional Summary
                  </h2>
                  <p className="mt-5 text-base leading-relaxed text-[#c7c6cc]">
                    {PROFILE.summary}
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#00dce5]/15 text-[#00dce5]">
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-mono text-xs font-medium text-[#d4e4fa]">
                        Frontend Engineering &amp; UI Architecture
                      </p>
                      <p className="text-xs text-[#c7c6cc]">{PROFILE.location}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResumeOpen(true)}
                    className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap shrink-0 font-mono text-xs font-medium text-[#00dce5] transition-opacity hover:opacity-80"
                  >
                    Open Resume
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </TiltGlassCard>

              {/* Education Highlight Card */}
              <TiltGlassCard className="flex flex-col justify-between rounded-2xl border-[#ebb2ff]/35 p-8 shadow-2xl shadow-[#ebb2ff]/10 sm:p-10">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="mb-2 font-mono text-xs tracking-wide text-[#ebb2ff]">
                        Education
                      </p>
                      <h2 className="font-display text-3xl font-semibold tracking-tight text-[#d4e4fa]">
                        {EDUCATION.degree}
                      </h2>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-3xl font-bold tabular-nums text-[#ebb2ff]">
                        {EDUCATION.graduationYear}
                      </p>
                      <p className="font-mono text-xs text-[#c7c6cc]">Class of</p>
                    </div>
                  </div>

                  <div className="mt-7 flex items-start gap-3.5">
                    <GraduationCap
                      className="mt-1 h-5 w-5 shrink-0 text-[#ebb2ff]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display text-lg font-semibold leading-snug text-[#d4e4fa]">
                        {EDUCATION.fullDegree}
                      </p>
                      <p className="mt-1 text-sm text-[#c7c6cc]">{EDUCATION.institution}</p>
                    </div>
                  </div>

                  <ul className="mt-7 space-y-3 rounded-xl bg-white/[0.04] p-5">
                    {EDUCATION.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-3 text-sm text-[#d4e4fa]">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#ebb2ff]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#ebb2ff] px-6 font-display text-base font-semibold text-[#320047] transition-opacity hover:opacity-90"
                >
                  Contact for Interview
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </button>
              </TiltGlassCard>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#010f1f] py-12">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-6 text-center">
          <p className="font-display text-xl font-bold text-[#ebb2ff]">{PROFILE.name}</p>

          <div className="flex flex-wrap justify-center gap-6 font-mono text-xs text-[#c7c6cc]">
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[#ebb2ff]"
            >
              GitHub
            </a>
            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[#ebb2ff]"
            >
              LinkedIn
            </a>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="transition-colors hover:text-[#ebb2ff]"
            >
              Email
            </button>
            <a
              href={RESUME_PDF_URL}
              download="Adwaitha_J_Chandran_Resume.pdf"
              className="transition-colors hover:text-[#ebb2ff]"
            >
              Download Resume
            </a>
          </div>

          <p className="font-mono text-xs text-[#c7c6cc]/75">
            {PROFILE.location} · {PROFILE.phone} · © 2026 {PROFILE.name}
          </p>
        </div>
      </footer>

      {/* Interactive Modals */}
      <ResumeModal isOpen={resumeOpen} onClose={() => setResumeOpen(false)} />
      <ProjectDetailModal
        item={selectedWork}
        allItems={FEATURED_WORK}
        onClose={() => setSelectedWork(null)}
        onSelect={(item) => setSelectedWork(item)}
        onLaunchDemo={openDemoPage}
      />
      <ContactModal isOpen={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
