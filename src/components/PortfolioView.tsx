"use client";

import { PortfolioClassicTemplate } from "@/components/PortfolioClassicTemplate";
import { PortfolioRoberthTemplate } from "@/components/PortfolioRoberthTemplate";
import { PortfolioSebTemplate } from "@/components/PortfolioSebTemplate";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import {
  AboutIcon,
  AchievementsIcon,
  CheckBadgeIcon,
  CompaniesIcon,
  ContactIcon,
  ExpertiseIcon,
  FileTextIcon,
  GlobeIcon,
  JourneyIcon,
  MapPinIcon,
  PhoneIcon,
  ProjectsIcon,
  StatsIcon,
  Template1NavIcon,
  type Template1NavIconId,
  VideoIcon,
} from "@/components/Template1Icons";
import {
  getPortfolioAddonTokens,
  PORTFOLIO_ADDONS,
  type PortfolioAddonThemeTokens,
} from "@/lib/portfolio-addons";
import { EMPTY_PROFILE_DATA, formatDuration } from "@/lib/sample-profile";
import type {
  PortfolioAddon,
  PortfolioTemplate,
  PortfolioTheme,
  ProfileData,
  ProjectItem,
} from "@/types/profile";
import { type ReactNode, useEffect, useState } from "react";

const PORTFOLIO_TEMPLATES: { id: PortfolioTemplate; label: string }[] = [
  { id: "lukas", label: "Template 1" },
  { id: "seb", label: "Template 2" },
  { id: "classic", label: "Template 3" },
  { id: "roberth", label: "Template 4" },
];

const TEMPLATE1_NAV_ITEMS: { id: Template1NavIconId; label: string }[] = [
  { id: "pf-home", label: "Home" },
  { id: "pf-statistics", label: "Statistics" },
  { id: "pf-about", label: "About" },
  { id: "pf-resume", label: "My Journey" },
  { id: "pf-companies", label: "Companies" },
  { id: "pf-skills", label: "My Expertise" },
  { id: "pf-portfolio", label: "Projects" },
  { id: "pf-testimonials", label: "Achievements" },
  { id: "pf-contact", label: "Contact" },
];

interface PortfolioViewProps {
  profile: ProfileData;
  template: PortfolioTemplate;
  theme: PortfolioTheme;
  addon?: PortfolioAddon;
  readOnly?: boolean;
  onTemplateChange: (template: PortfolioTemplate) => void;
  onThemeChange: (theme: PortfolioTheme) => void;
  onAddonChange?: (addon: PortfolioAddon) => void;
  onEditProfile: () => void;
  onOpenResume: () => void;
}

function SectionPill({
  icon,
  label,
  isDark,
  addonTokens,
}: {
  icon: ReactNode;
  label: string;
  isDark: boolean;
  addonTokens?: PortfolioAddonThemeTokens;
}) {
  return (
    <div
      className={`mb-6 inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold tracking-wider transition-colors ${
        addonTokens
          ? addonTokens.pillClass
          : isDark
          ? "border-[#4b4d55] bg-[#161b22]/85 text-[#e6edf3]"
          : "border-[#d4e0dc] bg-white/95 text-[#183638] shadow-[0_2px_10px_rgba(15,45,50,0.04)]"
      }`}
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full ${
          addonTokens
            ? addonTokens.pillIconClass
            : isDark
            ? "bg-[#3c8ef7]/15 text-[#67abff]"
            : "bg-[#176b5b]/12 text-[#176b5b]"
        }`}
      >
        {icon}
      </span>
      <span>{label}</span>
    </div>
  );
}

function AnimatedCount({
  target,
  active,
  suffix = "",
}: {
  target: number;
  active: boolean;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active || target <= 0) return;

    let frame = 0;
    const duration = 950;
    const startedAt = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      }
    };

    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [active, target]);

  return (
    <>
      {target <= 0 ? 0 : active ? display : 0}
      {suffix}
    </>
  );
}

function HeroDesignationReveal({
  text,
  isDark,
  addonTokens,
}: {
  text: string;
  isDark: boolean;
  addonTokens?: PortfolioAddonThemeTokens;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!text) return;
    if (count >= text.length) return;
    const timer = window.setTimeout(() => {
      setCount((c) => Math.min(text.length, c + 1));
    }, 26);
    return () => window.clearTimeout(timer);
  }, [count, text]);

  if (!text) return null;

  return (
    <span className="inline">
      <span
        className={`pf-gradient-text bg-clip-text text-transparent ${
          addonTokens
            ? addonTokens.heroTextGradient
            : isDark
            ? "bg-gradient-to-r from-[#e6edf3] via-[#9fd0ff] to-[#e6edf3]"
            : "bg-gradient-to-r from-[#183638] via-[#176b5b] to-[#183638]"
        }`}
      >
        {text.slice(0, count)}
      </span>
      <span
        aria-hidden="true"
        className={`pf-cursor ml-0.5 inline-block font-light ${
          addonTokens
            ? addonTokens.accentText
            : isDark
            ? "text-[#3c8ef7]"
            : "text-[#176b5b]"
        }`}
      >
        |
      </span>
    </span>
  );
}

function getSkillShortTag(skill: string): string {
  const words = skill
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const single = words[0] || "";
  const capitals = single.slice(1).match(/[A-Z]/);
  if (capitals) {
    return `${single[0]}${capitals[0]}`.toUpperCase();
  }
  return single.slice(0, 2).toUpperCase() || "SK";
}

function EmptySectionBox({
  label,
  isDark,
  onEditProfile,
}: {
  label: string;
  isDark: boolean;
  onEditProfile: () => void;
}) {
  return (
    <div
      className={`pf-empty-box rounded-[20px] border border-dashed p-6 text-center ${
        isDark
          ? "border-[#30363d] bg-[#161b22]/60 text-[#8b949e]"
          : "border-[#cbd5e1] bg-white/70 text-[#64748b]"
      }`}
    >
      <p className="text-sm">{label}</p>
      <button
        type="button"
        onClick={onEditProfile}
        className={`mt-3 cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
          isDark
            ? "border border-[#3c8ef7]/60 text-[#3c8ef7] hover:bg-[#3c8ef7]/10"
            : "border border-[#176b5b] text-[#176b5b] hover:bg-[#176b5b]/10"
        }`}
      >
        + Update in Your Profile
      </button>
    </div>
  );
}

export function PortfolioView({
  profile: rawProfile,
  template,
  theme,
  addon = "default",
  readOnly = false,
  onTemplateChange,
  onThemeChange,
  onEditProfile,
  onOpenResume,
}: PortfolioViewProps) {
  const isDark = theme === "dark";
  const activeAddon = addon;
  const profile = activeAddon === "default" ? rawProfile : EMPTY_PROFILE_DATA;
  const [expandedJourneyId, setExpandedJourneyId] = useState<string>(
    profile.journey[0]?.id ?? ""
  );
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [testimonialPaused, setTestimonialPaused] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );
  const [activeNavId, setActiveNavId] = useState<Template1NavIconId>("pf-home");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({
    "pf-home": true,
  });

  useEffect(() => {
    if (template !== "lukas") return;

    const elements = TEMPLATE1_NAV_ITEMS.map((item) =>
      document.getElementById(item.id)
    ).filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const revealObserver = new IntersectionObserver(
      (entries) => {
        const newlyVisible: string[] = [];
        for (const entry of entries) {
          if (entry.isIntersecting) {
            newlyVisible.push(entry.target.id);
          }
        }
        if (newlyVisible.length > 0) {
          setRevealed((prev) => {
            let changed = false;
            const next = { ...prev };
            for (const id of newlyVisible) {
              if (!next[id]) {
                next[id] = true;
                changed = true;
              }
            }
            return changed ? next : prev;
          });
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    const spyObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          setActiveNavId(visible[0].target.id as Template1NavIconId);
        }
      },
      { threshold: [0.2, 0.5], rootMargin: "-15% 0px -45% 0px" }
    );

    for (const el of elements) {
      revealObserver.observe(el);
      spyObserver.observe(el);
    }

    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct =
        docHeight > 0
          ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100))
          : 0;
      setScrollProgress(pct);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    const rafId = window.requestAnimationFrame(handleScroll);

    return () => {
      revealObserver.disconnect();
      spyObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, [template, activeAddon]);

  useEffect(() => {
    if (
      template !== "lukas" ||
      profile.testimonials.length <= 1 ||
      testimonialPaused
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveTestimonial((i) => (i + 1) % profile.testimonials.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [template, profile.testimonials.length, testimonialPaused]);

  const currentTemplateIdx = Math.max(
    0,
    PORTFOLIO_TEMPLATES.findIndex((t) => t.id === template)
  );
  const currentTemplateMeta = PORTFOLIO_TEMPLATES[currentTemplateIdx];

  function stepTemplate(delta: number) {
    const nextIdx =
      (currentTemplateIdx + delta + PORTFOLIO_TEMPLATES.length) %
      PORTFOLIO_TEMPLATES.length;
    onTemplateChange(PORTFOLIO_TEMPLATES[nextIdx].id);
  }

  const firstName = profile.fullName.trim().split(/\s+/)[0] || "";
  const initials = (profile.fullName || "")
    .trim()
    .split(/\s+/)
    .map((x) => x[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // Group skills into layers of 3 for the isometric stack
  const skillLayers: string[][] = [];
  for (let i = 0; i < profile.skills.length; i += 3) {
    skillLayers.push(profile.skills.slice(i, i + 3));
  }

  function scrollToSection(id: Template1NavIconId) {
    setActiveNavId(id);
    setRevealed((prev) => ({ ...prev, [id]: true }));
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function sectionRevealClass(id: Template1NavIconId) {
    if (readOnly) return "scroll-mt-24";
    return `scroll-mt-24 transition-all duration-700 ease-out ${
      revealed[id] ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
    }`;
  }

  const addonTokens = getPortfolioAddonTokens(activeAddon, isDark, template);
  const { canvasClass, cardBorder, cardSurface, mutedText, accentText, ctaGradient } =
    addonTokens;

  const secondaryVideos = profile.secondaryVideos.filter(
    (v): v is NonNullable<typeof v> => Boolean(v)
  );

  return (
    <div
      className={`min-h-[calc(100vh-61px)] transition-colors duration-300 ${canvasClass}`}
    >
      {/* Top Portfolio Bar: Choose Template + Light/Dark + Profession Style Add-ons */}
      {!readOnly && <div
        className={`border-b px-4 py-3 sm:px-8 ${
          isDark
            ? "border-[#21262d] bg-[#161b22]/90"
            : "border-[#dce6e3] bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3">
          {/* Choose Template Carousel (< Template 1, 2, 3, 4 >) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${accentText}`}
            >
              Choose Template:
            </span>

            <div
              className={`inline-flex items-center gap-1 rounded-full border p-0.5 ${
                isDark
                  ? "border-[#30363d] bg-[#0d1117]"
                  : "border-[#cbdad7] bg-[#eef3f2]"
              }`}
              role="group"
              aria-label="Choose portfolio template"
            >
              <button
                type="button"
                onClick={() => stepTemplate(-1)}
                aria-label="Previous template"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sm font-bold transition ${
                  isDark
                    ? "text-[#e6edf3] hover:bg-[#1f2937]"
                    : "text-[#183638] hover:bg-white"
                }`}
              >
                ‹
              </button>

              <button
                type="button"
                onClick={() => stepTemplate(1)}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition ${addonTokens.topActiveChip}`}
                title="Click to switch to next template"
              >
                {currentTemplateMeta.label}
              </button>

              <button
                type="button"
                onClick={() => stepTemplate(1)}
                aria-label="Next template"
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sm font-bold transition ${
                  isDark
                    ? "text-[#e6edf3] hover:bg-[#1f2937]"
                    : "text-[#183638] hover:bg-white"
                }`}
              >
                ›
              </button>
            </div>

            {/* Direct 1, 2, 3, 4 Quick Selectors */}
            <div className="flex items-center gap-1">
              {PORTFOLIO_TEMPLATES.map((t, idx) => {
                const active = t.id === template;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onTemplateChange(t.id)}
                    aria-label={t.label}
                    title={t.label}
                    className={`h-6 min-w-6 cursor-pointer rounded-full px-2 text-[11px] font-bold transition ${
                      active
                        ? addonTokens.topActiveChip
                        : isDark
                        ? "border border-[#30363d] text-[#8b949e] hover:text-white"
                        : "border border-[#cbdad7] bg-white text-[#5f7471] hover:text-[#183638]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Light / Dark Theme Toggle */}
            <div
              className={`inline-flex rounded-full border p-0.5 ${
                isDark
                  ? "border-[#30363d] bg-[#0d1117]"
                  : "border-[#cbdad7] bg-[#eef3f2]"
              }`}
              role="group"
              aria-label="Portfolio theme switcher"
            >
              <button
                type="button"
                onClick={() => onThemeChange("light")}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                  !isDark
                    ? `${addonTokens.topActiveChip} shadow-sm`
                    : "text-[#8b949e] hover:text-white"
                }`}
              >
                ☀ Light
              </button>
              <button
                type="button"
                onClick={() => onThemeChange("dark")}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isDark
                    ? `${addonTokens.topActiveChip} shadow-sm`
                    : "text-[#5f7471] hover:text-[#183638]"
                }`}
              >
                🌙 Dark
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenResume}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                isDark
                  ? "border-[#4b4d55] text-[#e6edf3] hover:border-white/50"
                  : "border-[#cbdad7] bg-white text-[#183638] hover:border-[#183638]/40"
              }`}
            >
              📄 AI Resume
            </button>

            <button
              type="button"
              onClick={onEditProfile}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold text-white transition ${addonTokens.topActiveChip}`}
            >
              ✏️ Update Profile
            </button>
          </div>
        </div>
      </div>}

      <div
        className="pf-addon-root"
        data-portfolio-addon={activeAddon}
        data-portfolio-theme={theme}
      >
      {activeAddon !== "default" && (
        <section
          aria-label="Domain portfolio theme banner"
          className="px-4 pt-5 sm:px-8"
        >
          <div
            className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 rounded-2xl px-6 py-4 text-white shadow-md"
            style={{ background: addonTokens.bannerGradient }}
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-2xl backdrop-blur-sm">
                {PORTFOLIO_ADDONS.find((a) => a.id === activeAddon)?.icon}
              </span>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">
                  Specialized Domain Portfolio
                </div>
                <div className={`text-lg font-bold sm:text-xl ${addonTokens.headingFont}`}>
                  {PORTFOLIO_ADDONS.find((a) => a.id === activeAddon)?.label} Edition
                </div>
                <div className="text-xs text-white/85">
                  {addonTokens.bannerSubtitle}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className="cursor-pointer rounded-full bg-white/20 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/30"
            >
              + Add {PORTFOLIO_ADDONS.find((a) => a.id === activeAddon)?.label} Details
            </button>
          </div>
        </section>
      )}
      {template === "roberth" ? (
        <PortfolioRoberthTemplate
          profile={profile}
          isDark={isDark}
          onEditProfile={onEditProfile}
          onOpenResume={onOpenResume}
        />
      ) : template === "classic" ? (
        <PortfolioClassicTemplate
          profile={profile}
          isDark={isDark}
          onEditProfile={onEditProfile}
          onOpenResume={onOpenResume}
        />
      ) : template === "seb" ? (
        <PortfolioSebTemplate
          profile={profile}
          isDark={isDark}
          onEditProfile={onEditProfile}
          onOpenResume={onOpenResume}
        />
      ) : (
      <>
      <div className="relative overflow-x-clip">
        {/* Live Scroll Reading Progress Bar */}
        <div className="sticky top-0 z-20 h-[3px] w-full bg-transparent">
          <div
            className={`h-full transition-[width] duration-150 ease-out ${addonTokens.progressGradient}`}
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Drifting Ambient Background Glow Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className={`pf-orb-a absolute -left-24 top-20 h-80 w-80 rounded-full blur-[90px] ${addonTokens.orbA}`}
          />
          <div
            className={`pf-orb-b absolute -right-24 top-[42%] h-96 w-96 rounded-full blur-[110px] ${addonTokens.orbB}`}
          />
        </div>

      {/* Main lukasbreuer.de Three-Column Structure: Sticky Profile Card + Content + Floating Navigator */}
      <div className="relative mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:flex lg:items-start lg:gap-6 xl:gap-10 2xl:gap-14">
        {/* LEFT STICKY PROFILE CARD (#website-profile) */}
        <aside
          className={`pf-animate-fade-up mx-auto w-full max-w-[440px] shrink-0 border p-7 transition-shadow duration-300 hover:shadow-xl lg:sticky lg:top-24 lg:mx-0 lg:w-[290px] xl:w-[330px] 2xl:w-[370px] xl:p-8 ${addonTokens.cardRadius} ${addonTokens.sidebarExtra} ${cardBorder} ${cardSurface}`}
        >
          <div className="text-center">
            {activeAddon !== "default" && (
              <div
                className={`mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${addonTokens.badgeBgText}`}
              >
                <span>
                  {PORTFOLIO_ADDONS.find((a) => a.id === activeAddon)?.icon}
                </span>
                <span>
                  {PORTFOLIO_ADDONS.find((a) => a.id === activeAddon)?.label}{" "}
                  Style
                </span>
              </div>
            )}
            <h1
              className={`text-2xl font-bold tracking-tight ${addonTokens.headingFont}`}
            >
              {profile.fullName.trim() || (
                <span className={mutedText}>Your Name</span>
              )}
            </h1>
            {profile.designation.trim() && (
              <p className={`mt-1 text-xs font-medium ${accentText}`}>
                {profile.designation}
              </p>
            )}
          </div>

          {/* Portrait (#website-profile-picture) */}
          <div
            className={`group relative my-7 flex aspect-square w-full items-center justify-center overflow-hidden ${addonTokens.portraitShape} ${addonTokens.portraitBg}`}
          >
            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={profile.fullName || "Profile portrait"}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
            ) : initials ? (
              <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-full text-3xl font-extrabold transition-transform duration-300 group-hover:scale-105 ${addonTokens.initialsChip}`}
                >
                  {initials}
                </div>
                <span className={`text-xs ${mutedText}`}>
                  Upload portrait in Your Profile
                </span>
              </div>
            ) : (
              <div className={`p-6 text-center text-xs ${mutedText}`}>
                No photo added
              </div>
            )}
          </div>

          {/* Location & Email */}
          <div className="mb-6 space-y-2 text-center text-sm font-medium">
            <p
              className={`inline-flex items-center justify-center gap-1.5 ${
                profile.location.trim() ? "" : mutedText
              }`}
            >
              <MapPinIcon className={`h-4 w-4 shrink-0 ${accentText}`} />
              <span>{profile.location.trim() || "Location not added"}</span>
            </p>
            <p
              className={`flex items-center justify-center gap-1.5 break-all ${
                profile.email.trim() ? "" : mutedText
              }`}
            >
              <ContactIcon className={`h-4 w-4 shrink-0 ${accentText}`} />
              <span>{profile.email.trim() || "Email not added"}</span>
            </p>
          </div>

          {/* Circular Social Icon Row (.website-profile-link) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {profile.website.trim() && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Website"
                title="Website"
                className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-200 hover:-translate-y-1 ${addonTokens.socialHover}`}
              >
                <GlobeIcon className="h-[18px] w-[18px]" />
              </a>
            )}
            {profile.email.trim() && (
              <a
                href={`mailto:${profile.email}`}
                aria-label="Email"
                title="Send Email"
                className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-200 hover:-translate-y-1 ${addonTokens.socialHover}`}
              >
                <ContactIcon className="h-[18px] w-[18px]" />
              </a>
            )}
          </div>

          {/* Primary Pill CTA Button (#website-profile-contact) */}
          <button
            type="button"
            onClick={() => scrollToSection("pf-contact")}
            className={`pf-shimmer-btn mt-8 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3.5 text-center text-sm font-semibold tracking-wide text-white transition-all duration-300 hover:-translate-y-0.5 ${ctaGradient}`}
          >
            <ContactIcon className="h-4 w-4" />
            <span>CONTACT ME</span>
          </button>
        </aside>

        {/* CENTER PORTFOLIO CONTENT (#website-content) */}
        <div className="mx-auto mt-10 w-full min-w-0 max-w-[750px] flex-1 space-y-20 lg:mt-4">
          {/* 1. HOME HERO */}
          <section id="pf-home" className="pf-animate-fade-up scroll-mt-24 pt-2">
            {firstName || profile.designation.trim() ? (
              <>
                <h2
                  className={`text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl xl:text-[62px] ${addonTokens.headingFont}`}
                >
                  <span className="pf-word-pop inline-block">
                    Hi there, I&apos;m
                  </span>{" "}
                  <span
                    style={{ animationDelay: "120ms" }}
                    className="pf-word-pop relative inline-block transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <span
                      className={`pf-gradient-text bg-clip-text text-transparent ${addonTokens.heroGradient}`}
                    >
                      {firstName || "there"}
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 220 14"
                      fill="none"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full overflow-visible"
                    >
                      <path
                        d="M3 10C58 2 142 2 217 9"
                        stroke={addonTokens.accentHex}
                        strokeWidth="4"
                        strokeLinecap="round"
                        className="pf-stroke-draw"
                      />
                    </svg>
                  </span>
                  {profile.designation.trim() && (
                    <>
                      <span
                        style={{ animationDelay: "220ms" }}
                        className="pf-word-pop inline-block"
                      >
                        ,&nbsp;
                      </span>
                      <HeroDesignationReveal
                        key={profile.designation.trim()}
                        text={profile.designation.trim()}
                        isDark={isDark}
                        addonTokens={addonTokens}
                      />
                    </>
                  )}
                </h2>
                {profile.summary.trim() ? (
                  <p
                    style={{ animationDelay: "280ms" }}
                    className={`pf-animate-fade-up mt-6 text-base leading-relaxed ${mutedText}`}
                  >
                    {profile.summary}
                  </p>
                ) : (
                  <p
                    style={{ animationDelay: "280ms" }}
                    className={`pf-animate-fade-up mt-6 text-sm italic ${mutedText}`}
                  >
                    Add a short professional summary in Your Profile to introduce
                    yourself here.
                  </p>
                )}
              </>
            ) : (
              <EmptySectionBox
                label="Your portfolio hero is currently empty. Add your Full Name, Designation, and Summary in Your Profile."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}

            {/* Video Resume Showcase (1 Primary max 3m + 2 Secondary max 5m) */}
            <div className="mt-10">
              <div className="mb-4 flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wider ${cardBorder} ${
                    isDark
                      ? "bg-[#161b22]/85 text-[#d3d7df]"
                      : "bg-white text-[#183638] shadow-[0_2px_10px_rgba(15,45,50,0.04)]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full ${
                      isDark
                        ? "bg-[#3c8ef7]/15 text-[#67abff]"
                        : "bg-[#176b5b]/12 text-[#176b5b]"
                    }`}
                  >
                    <VideoIcon className="h-3.5 w-3.5" />
                  </span>
                  <span>VIDEO RESUME</span>
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-flex h-3 items-end gap-0.5"
                  >
                    {[0, 0.2, 0.4, 0.1].map((delay, idx) => (
                      <span
                        key={idx}
                        style={{ animationDelay: `${delay}s` }}
                        className={`pf-eq-bar w-[2.5px] rounded-full ${
                          idx % 2 === 0 ? "h-3" : "h-2"
                        } ${isDark ? "bg-[#3c8ef7]" : "bg-[#176b5b]"}`}
                      />
                    ))}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className={`group inline-flex cursor-pointer items-center gap-1 text-xs font-semibold hover:underline ${accentText}`}
                >
                  <span>Manage videos</span>
                  <span className="transition-transform duration-200 group-hover:translate-x-1">
                    →
                  </span>
                </button>
              </div>

              {profile.primaryVideo || secondaryVideos.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  {/* Primary Video (max 3 mins) */}
                  <div className="md:col-span-7">
                    {profile.primaryVideo ? (
                      <div
                        className={`overflow-hidden rounded-[20px] border p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${cardBorder} ${cardSurface}`}
                      >
                        {profile.primaryVideo.objectUrl ? (
                          <video
                            src={profile.primaryVideo.objectUrl}
                            controls
                            className="aspect-video w-full rounded-xl bg-black object-contain"
                          />
                        ) : (
                          <SampleVideoPlayer
                            variant="primary"
                            title={profile.primaryVideo.title}
                            subtitle={profile.primaryVideo.caption}
                            totalSeconds={25}
                            compact
                          />
                        )}
                        <div className="mt-2.5 flex items-center justify-between px-1">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold">
                              {profile.primaryVideo.title}
                            </div>
                            <div className={`truncate text-xs ${mutedText}`}>
                              Primary Video · Max 3 min
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              isDark
                                ? "bg-[#3c8ef7]/15 text-[#3c8ef7]"
                                : "bg-[#e8f5ef] text-[#176b5b]"
                            }`}
                          >
                            {formatDuration(profile.primaryVideo.durationSeconds)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <EmptySectionBox
                        label="No primary video uploaded (max 3 mins)."
                        isDark={isDark}
                        onEditProfile={onEditProfile}
                      />
                    )}
                  </div>

                  {/* Secondary Videos (up to 2, max 5 mins each) */}
                  <div className="space-y-4 md:col-span-5">
                    {secondaryVideos.length > 0 ? (
                      secondaryVideos.map((vid, idx) => (
                        <div
                          key={vid.id}
                          className={`overflow-hidden rounded-[18px] border p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${cardBorder} ${cardSurface}`}
                        >
                          {vid.objectUrl ? (
                            <video
                              src={vid.objectUrl}
                              controls
                              className="aspect-video w-full rounded-lg bg-black object-contain"
                            />
                          ) : (
                            <SampleVideoPlayer
                              variant={idx === 0 ? "secondary1" : "secondary2"}
                              title={vid.title}
                              subtitle={vid.caption}
                              totalSeconds={20}
                              compact
                            />
                          )}
                          <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold">
                                {vid.title}
                              </div>
                              <div className={`text-[11px] ${mutedText}`}>
                                Secondary #{idx + 1} · Max 5 min
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isDark
                                  ? "bg-[#3c8ef7]/15 text-[#3c8ef7]"
                                  : "bg-[#e8f5ef] text-[#176b5b]"
                              }`}
                            >
                              {formatDuration(vid.durationSeconds)}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptySectionBox
                        label="No secondary videos uploaded (up to 2 videos, max 5 mins each)."
                        isDark={isDark}
                        onEditProfile={onEditProfile}
                      />
                    )}
                  </div>
                </div>
              ) : (
                <EmptySectionBox
                  label="No video resumes added yet. Upload 1 primary video (max 3 mins) and up to 2 secondary videos (max 5 mins each)."
                  isDark={isDark}
                  onEditProfile={onEditProfile}
                />
              )}
            </div>
          </section>

          {/* 2. STATISTICS */}
          <section
            id="pf-statistics"
            className={sectionRevealClass("pf-statistics")}
          >
            <SectionPill
              icon={<StatsIcon className="h-3.5 w-3.5" />}
              label="STATISTICS"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-10 text-3xl font-bold sm:text-4xl">
              A few <span className={accentText}>numbers</span>
            </h2>
            <div className="grid grid-cols-3 text-center">
              <div className="group flex flex-col items-center px-2 transition-transform duration-300 hover:-translate-y-1 sm:px-5">
                <span
                  className={`text-3xl font-semibold tabular-nums transition-transform duration-300 group-hover:scale-105 sm:text-5xl ${accentText}`}
                >
                  <AnimatedCount
                    target={profile.yearsCount || 0}
                    active={Boolean(revealed["pf-statistics"])}
                    suffix="+"
                  />
                </span>
                <span className={`mt-1 text-xs sm:text-sm ${mutedText}`}>
                  Years of experience
                </span>
                <span
                  className={`mt-3 h-1 w-12 origin-left rounded-full transition-transform duration-1000 ease-out ${
                    revealed["pf-statistics"] ? "scale-x-100" : "scale-x-0"
                  } ${isDark ? "bg-[#3c8ef7]/70" : "bg-[#176b5b]/70"}`}
                />
              </div>
              <div
                className={`group flex flex-col items-center border-l px-2 transition-transform duration-300 hover:-translate-y-1 sm:px-5 ${cardBorder}`}
              >
                <span
                  className={`text-3xl font-semibold tabular-nums transition-transform duration-300 group-hover:scale-105 sm:text-5xl ${accentText}`}
                >
                  <AnimatedCount
                    target={profile.projects.length}
                    active={Boolean(revealed["pf-statistics"])}
                  />
                </span>
                <span className={`mt-1 text-xs sm:text-sm ${mutedText}`}>
                  Featured projects
                </span>
                <span
                  className={`mt-3 h-1 w-12 origin-left rounded-full transition-transform duration-1000 delay-150 ease-out ${
                    revealed["pf-statistics"] ? "scale-x-100" : "scale-x-0"
                  } ${isDark ? "bg-[#3c8ef7]/70" : "bg-[#176b5b]/70"}`}
                />
              </div>
              <div
                className={`group flex flex-col items-center border-l px-2 transition-transform duration-300 hover:-translate-y-1 sm:px-5 ${cardBorder}`}
              >
                <span
                  className={`text-3xl font-semibold tabular-nums transition-transform duration-300 group-hover:scale-105 sm:text-5xl ${accentText}`}
                >
                  <AnimatedCount
                    target={profile.skills.length}
                    active={Boolean(revealed["pf-statistics"])}
                  />
                </span>
                <span className={`mt-1 text-xs sm:text-sm ${mutedText}`}>
                  Core skills
                </span>
                <span
                  className={`mt-3 h-1 w-12 origin-left rounded-full transition-transform duration-1000 delay-300 ease-out ${
                    revealed["pf-statistics"] ? "scale-x-100" : "scale-x-0"
                  } ${isDark ? "bg-[#3c8ef7]/70" : "bg-[#176b5b]/70"}`}
                />
              </div>
            </div>
          </section>

          {/* 3. ABOUT ME */}
          <section id="pf-about" className={sectionRevealClass("pf-about")}>
            <SectionPill
              icon={<AboutIcon className="h-3.5 w-3.5" />}
              label="ABOUT ME"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              A bit <span className={accentText}>about me</span>
            </h2>
            {profile.aboutExtended.trim() || profile.summary.trim() ? (
              <div className="relative pl-5">
                <span
                  aria-hidden="true"
                  className={`absolute bottom-1 left-0 top-1 w-[3px] origin-top rounded-full transition-transform duration-1000 ease-out ${
                    revealed["pf-about"] ? "scale-y-100" : "scale-y-0"
                  } ${
                    isDark
                      ? "bg-gradient-to-b from-[#3c8ef7] via-[#7cc0ff] to-transparent"
                      : "bg-gradient-to-b from-[#176b5b] via-[#27a88e] to-transparent"
                  }`}
                />
                <div className={`space-y-4 text-base leading-relaxed ${mutedText}`}>
                  {(profile.aboutExtended.trim() || profile.summary)
                    .split("\n\n")
                    .map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                </div>
              </div>
            ) : (
              <EmptySectionBox
                label="About Me is empty. Fill your Professional Summary or Bio in Your Profile."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}
          </section>

          {/* 4. MY JOURNEY / RESUME TIMELINE */}
          <section id="pf-resume" className={sectionRevealClass("pf-resume")}>
            <SectionPill
              icon={<JourneyIcon className="h-3.5 w-3.5" />}
              label="MY JOURNEY"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              Education &amp; <span className={accentText}>Experience</span>
            </h2>

            {profile.journey.length > 0 ? (
              <div className="relative p-4">
                {/* Vertical Spine with Traveling Light Pulse */}
                <div
                  className={`absolute bottom-6 left-[27px] top-7 w-[2px] overflow-hidden ${
                    isDark ? "bg-[#4b4d55]" : "bg-[#cbd5e1]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pf-spine-beam absolute left-0 h-14 w-full rounded-full ${
                      isDark
                        ? "bg-gradient-to-b from-transparent via-[#3c8ef7] to-transparent"
                        : "bg-gradient-to-b from-transparent via-[#176b5b] to-transparent"
                    }`}
                  />
                </div>
                <div className="space-y-8">
                  {profile.journey.map((entry) => {
                    const expanded = expandedJourneyId === entry.id;
                    return (
                      <div key={entry.id} className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedJourneyId(expanded ? "" : entry.id)
                          }
                          className="group flex w-full cursor-pointer items-start gap-6 text-left"
                        >
                          {/* Marker */}
                          <span
                            className={`relative z-10 mt-1.5 h-4 w-4 shrink-0 rounded-full border-2 transition-all duration-300 ${
                              isDark
                                ? "border-[#0d1117]"
                                : "border-[#f4f7f6]"
                            } ${
                              expanded || entry.active
                                ? isDark
                                  ? "bg-[#3c8ef7] ring-2 ring-[#3c8ef7] shadow-[0_0_16px_rgba(60,142,247,0.85)]"
                                  : "bg-[#176b5b] ring-2 ring-[#176b5b] shadow-[0_0_14px_rgba(23,107,91,0.5)]"
                                : isDark
                                ? "bg-[#4b4d55] ring-2 ring-[#4b4d55] group-hover:bg-[#3c8ef7] group-hover:ring-[#3c8ef7]"
                                : "bg-[#94a3b8] ring-2 ring-[#94a3b8] group-hover:bg-[#176b5b] group-hover:ring-[#176b5b]"
                            }`}
                          >
                            {entry.active && (
                              <span
                                className={`absolute -inset-1.5 animate-ping rounded-full opacity-40 ${
                                  isDark ? "bg-[#3c8ef7]" : "bg-[#176b5b]"
                                }`}
                              />
                            )}
                          </span>

                          <div className="flex-1 transition-transform duration-200 group-hover:translate-x-0.5">
                            <span
                              className={`block text-sm font-medium transition-colors ${
                                expanded ? accentText : mutedText
                              }`}
                            >
                              {entry.period}
                            </span>
                            <h3 className="mt-0.5 text-xl font-bold sm:text-2xl">
                              {entry.title}
                            </h3>
                            <p className={`text-sm font-medium ${mutedText}`}>
                              {entry.organization}
                            </p>
                          </div>

                          <span
                            className={`mt-3 flex h-7 w-7 items-center justify-center rounded-full border text-xs transition-all duration-300 ${cardBorder} ${
                              expanded
                                ? `rotate-180 ${accentText}`
                                : `${mutedText} group-hover:border-current`
                            }`}
                          >
                            ▾
                          </span>
                        </button>

                        {entry.description && (
                          <div
                            className={`grid pl-10 transition-all duration-300 ease-out ${
                              expanded
                                ? "grid-rows-[1fr] pt-3 opacity-100"
                                : "grid-rows-[0fr] pt-0 opacity-0"
                            }`}
                          >
                            <div
                              className={`overflow-hidden text-sm leading-relaxed ${mutedText}`}
                            >
                              {entry.description}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <EmptySectionBox
                label="No journey entries added yet. Add experience or education milestones in Your Profile."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}
          </section>

          {/* 5. COMPANIES */}
          <section
            id="pf-companies"
            className={sectionRevealClass("pf-companies")}
          >
            <SectionPill
              icon={<CompaniesIcon className="h-3.5 w-3.5" />}
              label="ORGANIZATIONS"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              Organizations I have{" "}
              <span className={accentText}>worked with</span>
            </h2>

            {profile.companies.length > 0 ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {profile.companies.map((company, idx) => (
                    <div
                      key={`${company}-${idx}`}
                      style={{ transitionDelay: `${Math.min(idx, 7) * 45}ms` }}
                      className={`flex h-24 items-center justify-center rounded-[20px] border p-4 text-center text-sm font-semibold transition-all duration-300 hover:-translate-y-1.5 hover:shadow-md ${cardBorder} ${
                        isDark
                          ? "bg-[#161b22]/70 text-[#c9d1d9] hover:border-[#3c8ef7] hover:bg-[#3c8ef7]/10"
                          : "bg-white text-[#183638] hover:border-[#176b5b] hover:bg-[#eaf5f1]"
                      }`}
                    >
                      {company}
                    </div>
                  ))}
                </div>

                {/* Continuous Kinetic Marquee Ribbon */}
                <div
                  className={`pf-marquee-wrap overflow-hidden rounded-full border py-2 ${cardBorder} ${
                    isDark ? "bg-[#161b22]/60" : "bg-white/80"
                  }`}
                >
                  <div className="pf-marquee-track items-center gap-6 px-3">
                    {[...profile.companies, ...profile.companies].map(
                      (company, idx) => (
                        <span
                          key={`${company}-marq-${idx}`}
                          className={`inline-flex items-center gap-2 whitespace-nowrap text-xs font-semibold ${mutedText}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isDark ? "bg-[#3c8ef7]" : "bg-[#176b5b]"
                            }`}
                          />
                          <span>{company}</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <EmptySectionBox
                label="No organizations listed yet."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}
          </section>

          {/* 6. MY EXPERTISE / SKILLS (Continuous 3D Levitating Isometric Stack) */}
          <section id="pf-skills" className={sectionRevealClass("pf-skills")}>
            <SectionPill
              icon={<ExpertiseIcon className="h-3.5 w-3.5" />}
              label="MY EXPERTISE"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              My <span className={accentText}>expertise</span> &amp; skill stack
            </h2>

            {skillLayers.length > 0 ? (
              <div className="space-y-3 py-3 sm:space-y-4 sm:py-4">
                {skillLayers.map((layer, layerIdx) => (
                  <div
                    key={layerIdx}
                    className="group flex min-h-[72px] items-center gap-4 sm:min-h-[84px] sm:gap-12"
                  >
                    {/* Continuously Floating Isometric 3D Tilted Plate */}
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center sm:block sm:h-24 sm:w-24">
                      <div
                        style={{ animationDelay: `${layerIdx * 0.45}s` }}
                        className={`pf-iso-plate h-12 w-12 rounded-[13px] border transition-colors duration-300 sm:h-24 sm:w-24 sm:rounded-[20px] ${
                          isDark
                            ? "border-[#4b4d55] bg-[#1b2430] shadow-[6px_6px_0_#2a313c] group-hover:border-[#3c8ef7] group-hover:bg-[#1a2a42] group-hover:shadow-[8px_8px_0_#1b5fd1] sm:shadow-[10px_10px_0_#2a313c] sm:group-hover:shadow-[12px_12px_0_#1b5fd1]"
                            : "border-[#cbdad7] bg-[#e6f2ef] shadow-[6px_6px_0_#cfe2dc] group-hover:border-[#176b5b] group-hover:bg-[#d8eee7] group-hover:shadow-[8px_8px_0_#176b5b] sm:shadow-[10px_10px_0_#cfe2dc] sm:group-hover:shadow-[12px_12px_0_#176b5b]"
                        }`}
                      />
                    </div>

                    {/* Mobile 3-Column Icon + Label Grid (matches lukasbreuer.de mobile) */}
                    <div className="grid flex-1 grid-cols-3 gap-x-2 gap-y-2.5 sm:hidden">
                      {layer.map((skill) => (
                        <div
                          key={skill}
                          className="flex flex-col items-center gap-1 text-center"
                        >
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border text-[11px] font-extrabold tracking-tight shadow-sm transition-transform duration-200 active:scale-95 ${cardBorder} ${
                              isDark
                                ? "bg-gradient-to-br from-[#1b2738] to-[#121822] text-[#7cb5ff]"
                                : "bg-gradient-to-br from-[#e8f5ef] to-white text-[#176b5b]"
                            }`}
                          >
                            {getSkillShortTag(skill)}
                          </span>
                          <span
                            className={`line-clamp-2 w-full break-words text-[10px] font-medium leading-tight ${mutedText}`}
                          >
                            {skill}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Skill Pills (unchanged) */}
                    <div className="hidden sm:flex sm:flex-wrap sm:gap-3">
                      {layer.map((skill, skillIdx) => (
                        <span
                          key={skill}
                          style={{
                            transitionDelay: `${skillIdx * 35}ms`,
                          }}
                          className={`rounded-2xl border px-4 py-2 text-sm font-semibold transition-all duration-200 hover:-translate-y-1 hover:scale-[1.04] hover:shadow-md sm:text-base ${cardBorder} ${
                            isDark
                              ? "bg-[#161b22] text-[#e6edf3] group-hover:border-[#3c8ef7]/60"
                              : "bg-white text-[#183638] group-hover:border-[#176b5b]"
                          }`}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptySectionBox
                label="No skills or expertise added yet. Add skills in Your Profile."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}
          </section>

          {/* 7. MY PROJECTS (Bento Grid matching lukasbreuer.de) */}
          <section
            id="pf-portfolio"
            className={sectionRevealClass("pf-portfolio")}
          >
            <SectionPill
              icon={<ProjectsIcon className="h-3.5 w-3.5" />}
              label="PORTFOLIO"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              My featured <span className={accentText}>projects</span>
            </h2>

            {profile.projects.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-6">
                {profile.projects.map((proj, idx) => {
                  const spanClass =
                    idx === 0
                      ? "sm:col-span-3 sm:row-span-2"
                      : idx === 1
                      ? "sm:col-span-3"
                      : idx === 2
                      ? "sm:col-span-3"
                      : "sm:col-span-3";
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => setSelectedProject(proj)}
                      className={`group flex cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] border text-left transition-all duration-300 hover:-translate-y-1.5 ${spanClass} ${cardBorder} ${cardSurface} ${
                        isDark
                          ? "hover:border-[#3c8ef7] hover:shadow-[0_0_28px_rgba(60,142,247,0.28)]"
                          : "hover:border-[#176b5b] hover:shadow-xl"
                      }`}
                    >
                      <div
                        className={`flex min-h-[140px] w-full flex-col justify-between border-b p-5 transition-colors ${cardBorder} ${
                          isDark
                            ? "bg-gradient-to-br from-[#161e28] to-[#0f1622] group-hover:from-[#182436] group-hover:to-[#10192b]"
                            : "bg-gradient-to-br from-[#eaf5f1] to-[#f8fbfa] group-hover:from-[#dff2ec] group-hover:to-white"
                        }`}
                      >
                        <div className="flex flex-wrap gap-1.5">
                          {proj.tags.map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-transform duration-200 group-hover:scale-[1.03] ${
                                isDark
                                  ? "bg-[#3c8ef7]/15 text-[#7cb5ff]"
                                  : "bg-[#176b5b]/10 text-[#176b5b]"
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <div
                          className={`mt-4 inline-flex items-center gap-1.5 text-xs font-semibold ${accentText}`}
                        >
                          <span>View case study</span>
                          <span className="transition-transform duration-200 group-hover:translate-x-1.5">
                            →
                          </span>
                        </div>
                      </div>

                      <div className="p-5">
                        <h3 className="text-lg font-bold transition-colors group-hover:opacity-90">
                          {proj.title}
                        </h3>
                        <p className={`mt-1 text-sm ${mutedText}`}>
                          {proj.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptySectionBox
                label="No projects added yet. Add projects in Your Profile to showcase them here."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}
          </section>

          {/* 8. ACHIEVEMENTS & TESTIMONIALS */}
          <section
            id="pf-testimonials"
            className={sectionRevealClass("pf-testimonials")}
          >
            <SectionPill
              icon={<AchievementsIcon className="h-3.5 w-3.5" />}
              label="ACHIEVEMENTS & TESTIMONIALS"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              Milestones &amp; <span className={accentText}>feedback</span>
            </h2>

            {profile.achievements.length > 0 && (
              <div
                className={`mb-6 rounded-[24px] border p-6 transition-shadow duration-300 hover:shadow-md ${cardBorder} ${cardSurface}`}
              >
                <h3 className="mb-3 text-base font-bold">Key Achievements</h3>
                <ul className="space-y-2.5 text-sm">
                  {profile.achievements.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 transition-transform duration-200 hover:translate-x-1"
                    >
                      <CheckBadgeIcon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${accentText}`}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {profile.testimonials.length > 0 ? (
              <div
                onMouseEnter={() => setTestimonialPaused(true)}
                onMouseLeave={() => setTestimonialPaused(false)}
                className={`relative rounded-[24px] border p-7 transition-shadow duration-300 hover:shadow-lg sm:p-10 ${cardBorder} ${cardSurface}`}
              >
                {(() => {
                  const safeIndex =
                    activeTestimonial % profile.testimonials.length;
                  const t = profile.testimonials[safeIndex];
                  return (
                    <>
                      <div key={safeIndex} className="pf-animate-fade-up">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold ${
                              isDark
                                ? "bg-[#3c8ef7]/20 text-[#3c8ef7]"
                                : "bg-[#e8f5ef] text-[#176b5b]"
                            }`}
                          >
                            {t.author
                              .split(" ")
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join("")}
                          </div>
                          <div>
                            <div className="font-bold">{t.author}</div>
                            <div className={`text-xs ${mutedText}`}>
                              {t.role}
                            </div>
                          </div>
                        </div>
                        <blockquote className="mt-5 text-base leading-relaxed sm:text-lg">
                          &ldquo;{t.quote}&rdquo;
                        </blockquote>
                      </div>

                      {profile.testimonials.length > 1 && (
                        <div className="mt-6 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-1.5">
                            {profile.testimonials.map((item, idx) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setActiveTestimonial(idx)}
                                aria-label={`View testimonial ${idx + 1}`}
                                className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
                                  idx === safeIndex
                                    ? `w-6 ${
                                        isDark
                                          ? "bg-[#3c8ef7]"
                                          : "bg-[#176b5b]"
                                      }`
                                    : `w-2 ${
                                        isDark
                                          ? "bg-[#30363d] hover:bg-[#4b5563]"
                                          : "bg-[#cbd5e1] hover:bg-[#94a3b8]"
                                      }`
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTestimonial(
                                  (safeIndex -
                                    1 +
                                    profile.testimonials.length) %
                                    profile.testimonials.length
                                )
                              }
                              className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition hover:scale-105 ${cardBorder}`}
                              aria-label="Previous testimonial"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTestimonial(
                                  (safeIndex + 1) % profile.testimonials.length
                                )
                              }
                              className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition hover:scale-105 ${cardBorder}`}
                              aria-label="Next testimonial"
                            >
                              ›
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : profile.achievements.length === 0 ? (
              <EmptySectionBox
                label="No achievements or testimonials added yet."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            ) : null}
          </section>

          {/* 9. CONTACT */}
          <section
            id="pf-contact"
            className={`${sectionRevealClass("pf-contact")} pb-24 lg:pb-10`}
          >
            <SectionPill
              icon={<ContactIcon className="h-3.5 w-3.5" />}
              label="CONTACT"
              isDark={isDark}
              addonTokens={addonTokens}
            />
            <h2 className="mb-8 text-3xl font-bold sm:text-4xl">
              Let&apos;s <span className={accentText}>work together</span>
            </h2>

            <div
              className={`rounded-[24px] border p-8 text-center transition-shadow duration-300 hover:shadow-lg sm:p-12 ${cardBorder}`}
              style={{
                background: isDark
                  ? "radial-gradient(ellipse at 50% 130%, rgba(60, 142, 247, 0.18), transparent 62%)"
                  : "radial-gradient(ellipse at 50% 130%, rgba(23, 107, 91, 0.14), transparent 62%)",
              }}
            >
              <p className={`mx-auto max-w-lg text-sm sm:text-base ${mutedText}`}>
                Have a project in mind, looking to collaborate, or want to
                discuss opportunities? Reach out directly or view my AI resume.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {profile.email.trim() ? (
                  <a
                    href={`mailto:${profile.email}`}
                    className={`pf-shimmer-btn inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 ${ctaGradient}`}
                  >
                    <ContactIcon className="h-4 w-4" />
                    <span>GET IN TOUCH</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className={`pf-shimmer-btn cursor-pointer rounded-full px-8 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 ${ctaGradient}`}
                  >
                    + Add Contact Email
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenResume}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-6 py-3.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 ${cardBorder} ${
                    isDark
                      ? "bg-[#161b22] text-white hover:border-[#3c8ef7]"
                      : "bg-white text-[#183638] hover:border-[#176b5b]"
                  }`}
                >
                  <FileTextIcon className={`h-4 w-4 ${accentText}`} />
                  <span>View Resume</span>
                </button>
              </div>

              {(profile.phone.trim() || profile.website.trim()) && (
                <div
                  className={`mt-6 flex flex-wrap items-center justify-center gap-5 text-xs ${mutedText}`}
                >
                  {profile.phone.trim() && (
                    <span className="inline-flex items-center gap-1.5">
                      <PhoneIcon className={`h-3.5 w-3.5 ${accentText}`} />
                      <span>{profile.phone}</span>
                    </span>
                  )}
                  {profile.website.trim() && (
                    <span className="inline-flex items-center gap-1.5">
                      <GlobeIcon className={`h-3.5 w-3.5 ${accentText}`} />
                      <span>{profile.website}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            <footer
              className={`mt-12 border-t pt-8 text-center text-xs ${cardBorder} ${mutedText}`}
            >
              © <b>{profile.fullName.trim() || "JOBSIN-360 Member"}</b>. All
              Rights Reserved.
            </footer>
          </section>
        </div>

        {/* RIGHT FLOATING PILL NAVIGATOR (#website-navigator from lukasbreuer.de) */}
        <nav
          aria-label="Portfolio sections"
          className={`sticky top-28 hidden shrink-0 flex-col items-center gap-1.5 rounded-full border p-2 backdrop-blur-md transition-shadow duration-300 lg:flex ${
            isDark
              ? "border-[#30363d] bg-[#121822]/90 shadow-[0_14px_40px_rgba(0,0,0,0.5)]"
              : "border-[#d4e0dc] bg-white/95 shadow-[0_14px_38px_rgba(15,45,50,0.1)]"
          }`}
        >
          {TEMPLATE1_NAV_ITEMS.map((item) => {
            const active = activeNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={active ? "location" : undefined}
                onClick={() => scrollToSection(item.id)}
                className={`group relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all duration-300 ${
                  active
                    ? `${isDark ? "pf-nav-pulse-dark" : "pf-nav-pulse"} scale-105 ${addonTokens.topActiveChip}`
                    : isDark
                    ? "text-[#8b949e] hover:scale-110 hover:bg-[#1e293b] hover:text-[#67abff]"
                    : "text-[#5f7471] hover:scale-110 hover:bg-[#e8f5ef] hover:text-[#176b5b]"
                }`}
              >
                <Template1NavIcon
                  id={item.id}
                  className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110"
                />
                {/* Floating Label Tooltip */}
                <span
                  className={`pointer-events-none absolute right-[calc(100%+12px)] z-30 translate-x-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold opacity-0 shadow-lg transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 ${
                    isDark
                      ? "border-[#30363d] bg-[#161b22] text-[#e6edf3]"
                      : "border-[#d4e0dc] bg-white text-[#183638]"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}

          <div
            className={`mt-1 border-t pt-1.5 text-[10px] font-bold tabular-nums ${cardBorder} ${accentText}`}
            title="Scroll progress"
          >
            {Math.round(scrollProgress)}%
          </div>
        </nav>
      </div>

      {/* MOBILE / TABLET FLOATING BOTTOM NAVIGATOR (< lg) */}
      <nav
        aria-label="Mobile portfolio sections"
        className={`fixed bottom-3.5 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border px-2 py-1.5 backdrop-blur-md lg:hidden ${
          isDark
            ? "border-[#30363d] bg-[#121822]/95 shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
            : "border-[#d4e0dc] bg-white/95 shadow-[0_12px_32px_rgba(15,45,50,0.16)]"
        }`}
      >
        {TEMPLATE1_NAV_ITEMS.map((item) => {
          const active = activeNavId === item.id;
          return (
            <button
              key={`mob-${item.id}`}
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-current={active ? "location" : undefined}
              onClick={() => scrollToSection(item.id)}
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-300 ${
                active
                  ? `scale-105 ${addonTokens.topActiveChip}`
                  : isDark
                  ? "text-[#8b949e] hover:bg-[#1e293b] hover:text-[#67abff]"
                  : "text-[#5f7471] hover:bg-[#e8f5ef] hover:text-[#176b5b]"
              }`}
            >
              <Template1NavIcon id={item.id} className="h-4 w-4" />
            </button>
          );
        })}
      </nav>
      </div>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProject(null);
          }}
        >
          <div
            className={`pf-animate-scale-in w-full max-w-xl rounded-[24px] border p-7 shadow-2xl ${cardBorder} ${cardSurface} ${
              isDark ? "text-[#e6edf3]" : "text-[#183638]"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold">{selectedProject.title}</h3>
                <p className={`mt-1 text-sm ${mutedText}`}>
                  {selectedProject.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${cardBorder}`}
                aria-label="Close project details"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {selectedProject.tags.map((t) => (
                <span
                  key={t}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    isDark
                      ? "bg-white text-black"
                      : "bg-[#e8f5ef] text-[#176b5b]"
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>

            <p className={`mt-5 text-sm leading-relaxed ${mutedText}`}>
              {selectedProject.description}
            </p>

            <div className="mt-6 flex justify-end gap-3">
              {selectedProject.link && (
                <a
                  href={selectedProject.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`rounded-full px-5 py-2 text-xs font-semibold text-white ${ctaGradient}`}
                >
                  Visit website ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className={`cursor-pointer rounded-full border px-5 py-2 text-xs font-semibold ${cardBorder}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
      </div>
    </div>
  );
}
