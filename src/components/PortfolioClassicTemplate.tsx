"use client";

import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { formatDuration } from "@/lib/sample-profile";
import { ProfileData, ProjectItem, VideoEntry } from "@/types/profile";
import { useMemo, useState } from "react";

interface PortfolioClassicTemplateProps {
  profile: ProfileData;
  isDark: boolean;
  onEditProfile: () => void;
  onOpenResume: () => void;
}

const NAV_ITEMS = [
  { id: "is-home", label: "Home" },
  { id: "is-about", label: "About" },
  { id: "is-projects", label: "Projects" },
  { id: "is-videos", label: "Videos" },
  { id: "is-achievements", label: "Achievements" },
  { id: "is-contact", label: "Contact" },
];

export function PortfolioClassicTemplate({
  profile,
  isDark,
  onEditProfile,
  onOpenResume,
}: PortfolioClassicTemplateProps) {
  const [activeSection, setActiveSection] = useState("is-home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  const initials = useMemo(() => {
    const clean = profile.fullName.trim();
    if (!clean) return "U";
    return clean
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }, [profile.fullName]);

  const titleParts = useMemo(() => {
    const raw = profile.designation.trim();
    if (!raw) return { main: "", highlight: "" };
    const words = raw.split(/\s+/);
    if (words.length <= 1) return { main: "", highlight: raw };
    const splitIndex = Math.max(1, Math.ceil(words.length / 2));
    return {
      main: words.slice(0, splitIndex).join(" ") + " ",
      highlight: words.slice(splitIndex).join(" "),
    };
  }, [profile.designation]);

  const careerGoals = useMemo(() => {
    const items: string[] = [];
    if (profile.desiredRole.trim()) {
      items.push(`Target Role: ${profile.desiredRole}`);
    }
    if (profile.preferredIndustry.trim()) {
      items.push(`Focus Industry: ${profile.preferredIndustry}`);
    }
    if (profile.jobType.trim() || profile.workMode.trim()) {
      items.push(
        `Engagement: ${[profile.jobType, profile.workMode]
          .filter(Boolean)
          .join(" • ")}`
      );
    }
    if (profile.preferredLocation.trim()) {
      items.push(`Preferred Location: ${profile.preferredLocation}`);
    }
    if (profile.availability.trim()) {
      items.push(`Availability: ${profile.availability}`);
    }
    return items;
  }, [profile]);

  function scrollTo(id: string) {
    setActiveSection(id);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Color tokens derived directly from israelsoto.dev light & dark themes
  const headingColor = isDark ? "text-white" : "text-[#020617]";
  const sectionSubHeading = isDark ? "text-[#60a5fa]" : "text-[#1e293b]";
  const bodyText = isDark ? "text-[#d1d5db]" : "text-[#4b5563]";
  const mutedText = isDark ? "text-[#9ca3af]" : "text-[#6b7280]";
  const accentText = isDark ? "text-[#60a5fa]" : "text-[#2563eb]";
  const cardBg = isDark ? "bg-[#111827]" : "bg-white";
  const cardBorder = isDark ? "border-[#374151]" : "border-[#e5e7eb]";

  const emptyBox = `rounded-xl border border-dashed p-5 text-center ${
    isDark
      ? "border-[#374151] bg-[#1f2937]/60 text-[#9ca3af]"
      : "border-[#cbd5e1] bg-[#f8fafc] text-[#64748b]"
  }`;

  const renderVideoSlot = (
    video: VideoEntry | null,
    slotLabel: string,
    maxNote: string,
    variant: "primary" | "secondary1" | "secondary2"
  ) => {
    if (!video) {
      return (
        <div
          className={`flex flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center ${
            isDark
              ? "border-[#374151] bg-[#1f2937]/50 text-[#9ca3af]"
              : "border-[#cbd5e1] bg-[#f8fafc] text-[#64748b]"
          }`}
        >
          <span className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#2563eb]/15 text-[#2563eb]">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </span>
          <p className={`text-sm font-semibold ${headingColor}`}>{slotLabel}</p>
          <p className={`mt-1 text-xs ${mutedText}`}>{maxNote}</p>
          <button
            type="button"
            onClick={onEditProfile}
            className="mt-3 cursor-pointer rounded-lg bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            Upload Video
          </button>
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col overflow-hidden rounded-2xl border shadow-lg transition-all duration-300 hover:shadow-xl ${cardBg} ${cardBorder}`}
      >
        <div className="bg-black">
          {video.objectUrl ? (
            <video
              src={video.objectUrl}
              controls
              className="aspect-video w-full bg-black object-contain"
            />
          ) : (
            <SampleVideoPlayer
              variant={variant}
              title={video.title}
              subtitle={video.caption}
              totalSeconds={video.durationSeconds}
              compact={variant !== "primary"}
            />
          )}
        </div>
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isDark
                    ? "bg-[#1e3a8a]/70 text-[#bfdbfe]"
                    : "bg-[#dbeafe] text-[#1e40af]"
                }`}
              >
                {slotLabel}
              </span>
              <span className={`text-xs font-medium ${mutedText}`}>
                {formatDuration(video.durationSeconds)} /{" "}
                {formatDuration(video.maxDurationSeconds)} max
              </span>
            </div>
            <h4 className={`text-lg font-bold ${headingColor}`}>
              {video.title}
            </h4>
            {video.caption && (
              <p className={`mt-1 text-sm leading-relaxed ${bodyText}`}>
                {video.caption}
              </p>
            )}
          </div>
          {video.isSample && (
            <p className={`mt-3 text-[11px] ${mutedText}`}>
              Sample preview • Replace anytime in Your Profile
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`min-h-screen overflow-x-hidden font-sans transition-colors duration-300 ${
        isDark ? "bg-[#111827] text-[#f3f4f6]" : "bg-white text-[#111827]"
      }`}
    >
      {/* 1. FIXED-STYLE STICKY NAVBAR (Desktop Horizontal + Mobile Hamburger Drawer) */}
      <nav
        className={`sticky top-0 z-30 w-full border-b backdrop-blur-sm ${
          isDark
            ? "border-[#1f2937] bg-[#111827]/95"
            : "border-[#e5e7eb] bg-white/95"
        }`}
      >
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={() => scrollTo("is-home")}
              className={`cursor-pointer truncate text-lg font-bold tracking-tight sm:text-xl ${
                isDark ? "text-[#60a5fa]" : "text-[#1e293b]"
              }`}
            >
              {profile.fullName.trim() || "Portfolio"}
            </button>

            {/* Desktop Links */}
            <div className="hidden items-center space-x-6 md:flex lg:space-x-8">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollTo(item.id)}
                    className={`cursor-pointer text-sm font-medium transition-colors duration-200 ${
                      isActive
                        ? accentText
                        : isDark
                        ? "text-[#d1d5db] hover:text-[#60a5fa]"
                        : "text-[#4b5563] hover:text-[#2563eb]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onEditProfile}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  isDark
                    ? "bg-[#1f2937] text-[#e5e7eb] hover:bg-[#374151]"
                    : "bg-[#f3f4f6] text-[#1f2937] hover:bg-[#e5e7eb]"
                }`}
              >
                Edit Profile
              </button>
            </div>

            {/* Mobile Hamburger Button */}
            <div className="flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={onEditProfile}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  isDark
                    ? "bg-[#1f2937] text-[#e5e7eb]"
                    : "bg-[#f3f4f6] text-[#1f2937]"
                }`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileMenuOpen}
                className={`cursor-pointer rounded-lg p-2 ${
                  isDark
                    ? "text-[#d1d5db] hover:bg-[#1f2937]"
                    : "text-[#4b5563] hover:bg-[#f3f4f6]"
                }`}
              >
                {mobileMenuOpen ? (
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Dropdown Drawer */}
          {mobileMenuOpen && (
            <div
              className={`absolute left-0 right-0 top-full border-b shadow-lg md:hidden ${
                isDark
                  ? "border-[#1f2937] bg-[#111827]"
                  : "border-[#e5e7eb] bg-white"
              }`}
            >
              <div className="space-y-1.5 px-4 py-3">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollTo(item.id)}
                      className={`block w-full cursor-pointer rounded-lg px-4 py-2 text-left text-sm font-medium transition-colors duration-200 ${
                        isActive
                          ? isDark
                            ? "bg-[#172554] text-[#60a5fa]"
                            : "bg-[#eff6ff] text-[#2563eb]"
                          : isDark
                          ? "text-[#d1d5db] hover:bg-[#1f2937] hover:text-[#60a5fa]"
                          : "text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#2563eb]"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* 2. HERO SECTION (Banner + Overlapping Avatar + 2-Col Title/CTAs & Showcase Card) */}
      <section
        id="is-home"
        className={`scroll-mt-16 bg-gradient-to-br py-12 sm:py-16 lg:py-20 ${
          isDark
            ? "from-[#111827] to-[#1f2937]"
            : "from-[#f5fbff] to-[#eff6ff]"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Top Banner + Overlapping Profile Photo */}
          <div className="relative mb-10">
            <div className="relative h-36 w-full overflow-hidden rounded-2xl shadow-xl sm:h-52">
              <div
                className="h-full w-full"
                style={{
                  background: isDark
                    ? "linear-gradient(125deg, #0b1220 0%, #172554 48%, #0f172a 100%)"
                    : "linear-gradient(125deg, #0f172a 0%, #1e3a8a 52%, #2563eb 100%)",
                }}
              />
              {/* Subtle architectural grid lines */}
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)",
                  backgroundSize: "36px 36px",
                }}
              />
              <div className="absolute bottom-3 right-4 hidden items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90 backdrop-blur-md sm:inline-flex">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {profile.desiredRole || profile.workExperienceType}
              </div>
            </div>

            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={profile.fullName || "Profile"}
                className="absolute left-3 top-4 h-16 w-16 rounded-full border-4 border-white object-cover shadow-lg sm:left-4 sm:h-20 sm:w-20"
              />
            ) : (
              <div className="absolute left-3 top-4 flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-[#2563eb] text-lg font-bold text-white shadow-lg sm:left-4 sm:h-20 sm:w-20 sm:text-xl">
                {initials}
              </div>
            )}
          </div>

          {/* 2-Column Hero Grid */}
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
            {/* Left Copy */}
            <div>
              <p
                className={`mb-3 text-sm font-semibold uppercase tracking-wider ${accentText}`}
              >
                {profile.fullName.trim() || "Candidate Portfolio"}
                {profile.location.trim() ? ` • ${profile.location}` : ""}
              </p>

              {profile.designation.trim() ? (
                <h1
                  className={`mb-6 text-3xl font-bold leading-tight sm:text-4xl lg:text-6xl ${headingColor}`}
                >
                  {titleParts.main}
                  <span className={accentText}>{titleParts.highlight}</span>
                </h1>
              ) : (
                <h1
                  className={`mb-6 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl ${mutedText}`}
                >
                  Add your headline in Your Profile
                </h1>
              )}

              <p
                className={`mb-8 text-lg leading-relaxed sm:text-xl ${bodyText}`}
              >
                {profile.summary.trim() ||
                  "Complete your professional summary in Your Profile to showcase your expertise, strengths, and career goals."}
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                <button
                  type="button"
                  onClick={() => scrollTo("is-projects")}
                  className="cursor-pointer rounded-lg bg-[#2563eb] px-8 py-3 text-center font-semibold text-white transition-all duration-200 hover:bg-[#1d4ed8] sm:hover:scale-105"
                >
                  View My Work
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo("is-contact")}
                  className={`cursor-pointer rounded-lg border-2 px-8 py-3 text-center font-semibold transition-all duration-200 sm:hover:scale-105 ${
                    isDark
                      ? "border-[#60a5fa] text-[#60a5fa] hover:bg-[#60a5fa] hover:text-white"
                      : "border-[#1e293b] text-[#1e293b] hover:bg-[#1e293b] hover:text-white"
                  }`}
                >
                  Get In Touch
                </button>
              </div>
            </div>

            {/* Right Visual Card + Pulsing Availability Pill */}
            <div className="relative pb-6 lg:pb-0">
              <div
                className={`overflow-hidden rounded-2xl border shadow-2xl ${
                  isDark
                    ? "border-[#374151] bg-[#0f172a]"
                    : "border-[#dbeafe] bg-[#0f172a]"
                }`}
              >
                {/* Fake IDE / Snapshot Top Bar */}
                <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    profile.config.ts
                  </span>
                </div>

                {/* Snapshot Content */}
                <div className="space-y-4 p-5 sm:p-6">
                  <div className="flex items-center gap-4">
                    {profile.photoDataUrl ? (
                      <img
                        src={profile.photoDataUrl}
                        alt={profile.fullName || "Avatar"}
                        className="h-14 w-14 shrink-0 rounded-xl border border-white/20 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#2563eb]/20 text-lg font-bold text-[#60a5fa]">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-white">
                        {profile.fullName.trim() || "Your Name"}
                      </p>
                      <p className="truncate text-xs text-blue-300">
                        {profile.designation.trim() || "Role / Designation"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {profile.currentCompany.trim() || "Open to roles"}
                      </p>
                    </div>
                  </div>

                  {/* Quick Highlight Stats */}
                  <div className="grid grid-cols-3 gap-2.5 border-t border-white/10 pt-4 text-center">
                    <div className="rounded-lg bg-white/5 px-2 py-2.5">
                      <p className="text-sm font-bold text-white sm:text-base">
                        {profile.totalExperience || `${profile.yearsCount} yrs`}
                      </p>
                      <p className="text-[11px] text-slate-400">Experience</p>
                    </div>
                    <div className="rounded-lg bg-white/5 px-2 py-2.5">
                      <p className="text-sm font-bold text-white sm:text-base">
                        {profile.projects.length}
                      </p>
                      <p className="text-[11px] text-slate-400">Projects</p>
                    </div>
                    <div className="rounded-lg bg-white/5 px-2 py-2.5">
                      <p className="text-sm font-bold text-white sm:text-base">
                        {profile.skills.length}
                      </p>
                      <p className="text-[11px] text-slate-400">Skills</p>
                    </div>
                  </div>

                  <div className="rounded-lg bg-white/5 px-3.5 py-2.5 font-mono text-xs text-blue-200">
                    <span className="text-slate-400">$ qualification: </span>
                    {profile.qualification.trim() || "Update in Profile"}
                  </div>
                </div>
              </div>

              {/* Pulsing Green Dot Status Card (safe mobile inset so no overflow) */}
              <div
                className={`absolute bottom-0 right-2 rounded-xl border p-3.5 shadow-lg sm:-bottom-5 sm:right-4 sm:p-5 ${cardBg} ${cardBorder}`}
              >
                <div className="flex items-center space-x-2.5">
                  <div className="h-3 w-3 shrink-0 animate-pulse rounded-full bg-[#22c55e]" />
                  <span
                    className={`text-xs font-medium sm:text-sm ${
                      isDark ? "text-[#d1d5db]" : "text-[#374151]"
                    }`}
                  >
                    {profile.availability.trim() || "Available for new projects"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ABOUT ME SECTION (My Journey & Career Goals | Skills & Technologies) */}
      <section
        id="is-about"
        className={`scroll-mt-16 py-16 sm:py-20 ${
          isDark ? "bg-[#111827]" : "bg-white"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center sm:mb-16">
            <h2
              className={`mb-4 text-3xl font-bold lg:text-5xl ${headingColor}`}
            >
              About Me
            </h2>
            <p
              className={`mx-auto max-w-3xl text-lg leading-relaxed sm:text-xl ${bodyText}`}
            >
              {profile.aboutExtended.trim() ||
                profile.summary.trim() ||
                "Share your background, engineering philosophy, and career story in Your Profile."}
            </p>
          </div>

          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
            {/* Left Column: My Journey & Career Goals */}
            <div>
              <h3 className={`mb-6 text-2xl font-bold ${sectionSubHeading}`}>
                My Journey
              </h3>

              {profile.journey.length > 0 ? (
                <div className="mb-8 space-y-4">
                  {profile.journey.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 transition-colors duration-200 ${
                        isDark
                          ? "border-[#374151] bg-[#1f2937]/70"
                          : "border-[#e5e7eb] bg-[#f9fafb]"
                      }`}
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.active
                              ? "bg-[#2563eb] text-white"
                              : isDark
                              ? "bg-[#1e3a8a] text-[#bfdbfe]"
                              : "bg-[#dbeafe] text-[#1e40af]"
                          }`}
                        >
                          {item.period || "Timeline"}
                        </span>
                        {item.organization && (
                          <span className={`text-xs font-medium ${mutedText}`}>
                            {item.organization}
                          </span>
                        )}
                      </div>
                      <h4 className={`text-base font-bold ${headingColor}`}>
                        {item.title}
                      </h4>
                      {item.description && (
                        <p className={`mt-1.5 text-sm leading-relaxed ${bodyText}`}>
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`mb-8 ${emptyBox}`}>
                  <p className="text-sm font-medium">No journey milestones added yet.</p>
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className={`mt-2 cursor-pointer text-xs font-semibold hover:underline ${accentText}`}
                  >
                    + Add Experience &amp; Education
                  </button>
                </div>
              )}

              {/* Companies Pill Strip */}
              {profile.companies.length > 0 && (
                <div className="mb-8">
                  <h4
                    className={`mb-3 text-sm font-semibold uppercase tracking-wider ${mutedText}`}
                  >
                    Teams &amp; Organizations
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {profile.companies.map((c) => (
                      <span
                        key={c}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                          isDark
                            ? "border-[#374151] bg-[#1f2937] text-[#d1d5db]"
                            : "border-[#e5e7eb] bg-[#f9fafb] text-[#374151]"
                        }`}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <h4 className={`mb-4 text-xl font-semibold ${sectionSubHeading}`}>
                Career Goals &amp; Preferences
              </h4>
              {careerGoals.length > 0 ? (
                <ul className={`space-y-2.5 ${bodyText}`}>
                  {careerGoals.map((goal, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-base">
                      <svg
                        className="mt-1 h-4 w-4 shrink-0 text-[#2563eb]"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      <span>{goal}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`text-sm ${mutedText}`}>
                  Add job preferences in Your Profile to display your career goals.
                </p>
              )}
            </div>

            {/* Right Column: Skills & Technologies */}
            <div>
              <h3 className={`mb-6 text-2xl font-bold ${sectionSubHeading}`}>
                Skills &amp; Technologies
              </h3>

              {profile.skills.length > 0 ? (
                <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {profile.skills.map((skill) => (
                    <div
                      key={skill}
                      className={`rounded-lg border px-4 py-2.5 transition-colors duration-200 ${
                        isDark
                          ? "border-[#374151] bg-[#1f2937] hover:border-[#3b82f6]"
                          : "border-[#e5e7eb] bg-[#f9fafb] hover:border-[#93c5fd]"
                      }`}
                    >
                      <span
                        className={`block break-words text-sm font-medium ${
                          isDark ? "text-[#d1d5db]" : "text-[#374151]"
                        }`}
                      >
                        {skill}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`mb-8 ${emptyBox}`}>
                  <p className="text-sm font-medium">No skills listed yet.</p>
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className={`mt-2 cursor-pointer text-xs font-semibold hover:underline ${accentText}`}
                  >
                    + Add Technical Skills
                  </button>
                </div>
              )}

              {/* Profile Highlights Grid */}
              <h4
                className={`mb-3 text-lg font-semibold ${
                  isDark ? "text-[#93c5fd]" : "text-[#334155]"
                }`}
              >
                Professional Snapshot
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                  className={`rounded-lg border p-3.5 ${
                    isDark
                      ? "border-[#374151] bg-[#1f2937]"
                      : "border-[#e5e7eb] bg-[#f9fafb]"
                  }`}
                >
                  <p className={`text-xs ${mutedText}`}>Qualification</p>
                  <p className={`mt-0.5 text-sm font-semibold ${headingColor}`}>
                    {profile.qualification.trim() || "Not specified"}
                  </p>
                </div>
                <div
                  className={`rounded-lg border p-3.5 ${
                    isDark
                      ? "border-[#374151] bg-[#1f2937]"
                      : "border-[#e5e7eb] bg-[#f9fafb]"
                  }`}
                >
                  <p className={`text-xs ${mutedText}`}>Experience Level</p>
                  <p className={`mt-0.5 text-sm font-semibold ${headingColor}`}>
                    {profile.workExperienceType}{" "}
                    {profile.totalExperience ? `(${profile.totalExperience})` : ""}
                  </p>
                </div>
                {profile.expectedSalary.trim() && (
                  <div
                    className={`rounded-lg border p-3.5 sm:col-span-2 ${
                      isDark
                        ? "border-[#374151] bg-[#1f2937]"
                        : "border-[#e5e7eb] bg-[#f9fafb]"
                    }`}
                  >
                    <p className={`text-xs ${mutedText}`}>
                      Expected Compensation
                    </p>
                    <p className={`mt-0.5 text-sm font-semibold ${headingColor}`}>
                      {profile.expectedSalary}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED PROJECTS SECTION (lg:grid-cols-2 Cards) */}
      <section
        id="is-projects"
        className={`scroll-mt-16 py-16 sm:py-20 ${
          isDark ? "bg-[#1f2937]" : "bg-[#f9fafb]"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center sm:mb-16">
            <h2
              className={`mb-4 text-3xl font-bold lg:text-5xl ${headingColor}`}
            >
              Featured Projects
            </h2>
            <p
              className={`mx-auto max-w-3xl text-lg sm:text-xl ${bodyText}`}
            >
              A showcase of my recent work, architecture highlights, and shipped
              products.
            </p>
          </div>

          {profile.projects.length > 0 ? (
            <div className="grid gap-8 md:grid-cols-2">
              {profile.projects.map((project, idx) => {
                const pillStyle =
                  idx % 3 === 0
                    ? isDark
                      ? "bg-[#1e3a8a] text-[#bfdbfe]"
                      : "bg-[#dbeafe] text-[#1e40af]"
                    : idx % 3 === 1
                    ? isDark
                      ? "bg-[#14532d] text-[#bbf7d0]"
                      : "bg-[#dcfce7] text-[#166534]"
                    : isDark
                    ? "bg-[#581c87] text-[#e9d5ff]"
                    : "bg-[#f3e8ff] text-[#6b21a8]";

                return (
                  <div
                    key={project.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${cardBg} ${cardBorder}`}
                  >
                    {/* Card Visual Header (matches h-48 cover block) */}
                    <div
                      className="relative flex h-44 w-full flex-col justify-between p-5 sm:h-48"
                      style={{
                        background:
                          idx % 2 === 0
                            ? "linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%)"
                            : "linear-gradient(135deg, #111827 0%, #0284c7 100%)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                          Project 0{idx + 1}
                        </span>
                        {project.link && (
                          <a
                            href={project.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${project.title}`}
                            className="rounded-lg bg-white/15 p-2 text-white transition hover:bg-white/25"
                          >
                            <svg
                              className="h-4 w-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6m4-3h6v6m-11 5L21 3"
                              />
                            </svg>
                          </a>
                        )}
                      </div>
                      <div>
                        <p className="font-mono text-xs text-blue-200">
                          {project.subtitle || "Featured Case Study"}
                        </p>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <h3 className={`mb-3 text-2xl font-bold ${headingColor}`}>
                          {project.title}
                        </h3>
                        <p className={`mb-4 leading-relaxed ${bodyText}`}>
                          {project.description}
                        </p>
                        {project.tags.length > 0 && (
                          <div className="mb-5 flex flex-wrap gap-2">
                            {project.tags.map((tag) => (
                              <span
                                key={tag}
                                className={`rounded-full px-3 py-1 text-xs font-medium sm:text-sm ${pillStyle}`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <span className={`text-sm ${mutedText}`}>
                          {project.subtitle || "Completed"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="cursor-pointer rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-[#1d4ed8]"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={emptyBox}>
              <p className="text-sm font-medium">No projects added yet.</p>
              <button
                type="button"
                onClick={onEditProfile}
                className={`mt-2 cursor-pointer text-xs font-semibold hover:underline ${accentText}`}
              >
                + Add Featured Projects in Your Profile
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 5. MY VIDEOS SECTION (All 3 Slots Playable: 1 Primary <=3m + 2 Secondary <=5m) */}
      <section
        id="is-videos"
        className={`scroll-mt-16 py-16 sm:py-20 ${
          isDark ? "bg-[#111827]" : "bg-white"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center sm:mb-14">
            <h2
              className={`mb-4 text-3xl font-bold lg:text-5xl ${headingColor}`}
            >
              My Videos
            </h2>
            <p
              className={`mx-auto max-w-3xl text-lg sm:text-xl ${bodyText}`}
            >
              1 Primary video resume (max 3 min) &amp; 2 Secondary showcase
              videos (max 5 min each).
            </p>
          </div>

          <div className="space-y-6">
            {/* Primary Slot */}
            <div>
              {renderVideoSlot(
                profile.primaryVideo,
                "Primary Video Resume",
                "Max duration: 3 minutes",
                "primary"
              )}
            </div>

            {/* Two Secondary Slots */}
            <div className="grid gap-6 md:grid-cols-2">
              {renderVideoSlot(
                profile.secondaryVideos[0],
                "Secondary Video 1",
                "Max duration: 5 minutes",
                "secondary1"
              )}
              {renderVideoSlot(
                profile.secondaryVideos[1],
                "Secondary Video 2",
                "Max duration: 5 minutes",
                "secondary2"
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. ACHIEVEMENTS & TESTIMONIALS SECTION */}
      <section
        id="is-achievements"
        className={`scroll-mt-16 py-16 sm:py-20 ${
          isDark ? "bg-[#1f2937]" : "bg-[#f9fafb]"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center sm:mb-14">
            <h2
              className={`mb-4 text-3xl font-bold lg:text-5xl ${headingColor}`}
            >
              Achievements &amp; Recognition
            </h2>
            <p
              className={`mx-auto max-w-3xl text-lg sm:text-xl ${bodyText}`}
            >
              Key milestones, measurable impact, and colleague endorsements.
            </p>
          </div>

          {profile.achievements.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {profile.achievements.map((item, idx) => (
                <div
                  key={`${item}-${idx}`}
                  className={`rounded-xl border p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${cardBg} ${cardBorder}`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-base ${
                        isDark
                          ? "bg-[#1e3a8a]/70 text-[#93c5fd]"
                          : "bg-[#dbeafe] text-[#2563eb]"
                      }`}
                    >
                      ★
                    </span>
                    <span className={`font-mono text-xs ${mutedText}`}>
                      #0{idx + 1}
                    </span>
                  </div>
                  <p className={`text-sm font-medium leading-relaxed sm:text-base ${bodyText}`}>
                    {item}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className={emptyBox}>
              <p className="text-sm font-medium">No achievements listed yet.</p>
              <button
                type="button"
                onClick={onEditProfile}
                className={`mt-2 cursor-pointer text-xs font-semibold hover:underline ${accentText}`}
              >
                + Add Achievements in Your Profile
              </button>
            </div>
          )}

          {profile.testimonials.length > 0 && (
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {profile.testimonials.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl border p-6 shadow-sm ${cardBg} ${cardBorder}`}
                >
                  <p className={`mb-4 italic leading-relaxed ${bodyText}`}>
                    “{t.quote}”
                  </p>
                  <div>
                    <p className={`font-bold ${headingColor}`}>{t.author}</p>
                    <p className={`text-xs ${mutedText}`}>{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. CONTACT & RESUME SECTION */}
      <section
        id="is-contact"
        className={`scroll-mt-16 bg-gradient-to-br py-16 sm:py-20 ${
          isDark
            ? "from-[#1f2937] to-[#111827]"
            : "from-[#f5fbff] to-[#eff6ff]"
        }`}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center sm:mb-14">
            <h2
              className={`mb-4 text-3xl font-bold lg:text-5xl ${headingColor}`}
            >
              Let&apos;s Work Together
            </h2>
            <p className={`mx-auto max-w-2xl text-lg sm:text-xl ${bodyText}`}>
              Always open to new opportunities, collaborations, and impactful
              engineering work.
            </p>
          </div>

          <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-12">
            {/* Left: Contact Channels */}
            <div>
              <h3 className={`mb-6 text-2xl font-bold ${sectionSubHeading}`}>
                Get In Touch
              </h3>
              <div className="space-y-5">
                {profile.email.trim() && (
                  <div className="flex items-center space-x-4">
                    <div
                      className={`shrink-0 rounded-lg p-3 ${
                        isDark
                          ? "bg-[#1e3a8a] text-[#93c5fd]"
                          : "bg-[#dbeafe] text-[#2563eb]"
                      }`}
                    >
                      <svg
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <rect width="20" height="16" x="2" y="4" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className={`font-medium ${sectionSubHeading}`}>
                        Email
                      </div>
                      <a
                        href={`mailto:${profile.email}`}
                        className={`block truncate hover:underline ${bodyText}`}
                      >
                        {profile.email}
                      </a>
                    </div>
                  </div>
                )}

                {profile.location.trim() && (
                  <div className="flex items-center space-x-4">
                    <div
                      className={`shrink-0 rounded-lg p-3 ${
                        isDark
                          ? "bg-[#1e3a8a] text-[#93c5fd]"
                          : "bg-[#dbeafe] text-[#2563eb]"
                      }`}
                    >
                      <svg
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                    </div>
                    <div>
                      <div className={`font-medium ${sectionSubHeading}`}>
                        Location
                      </div>
                      <div className={bodyText}>{profile.location}</div>
                    </div>
                  </div>
                )}

                {!profile.email.trim() && !profile.location.trim() && (
                  <div className={emptyBox}>
                    <p className="text-sm font-medium">
                      No contact details added yet.
                    </p>
                    <button
                      type="button"
                      onClick={onEditProfile}
                      className={`mt-2 cursor-pointer text-xs font-semibold hover:underline ${accentText}`}
                    >
                      + Add Contact Details
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Resume Card + Direct Profile Actions */}
            <div
              className={`rounded-2xl border p-6 shadow-lg sm:p-8 ${
                isDark
                  ? "border-[#374151] bg-[#1f2937]"
                  : "border-[#e5e7eb] bg-white"
              }`}
            >
              <h3 className={`mb-3 text-2xl font-bold ${sectionSubHeading}`}>
                Resume &amp; Profile
              </h3>
              <p className={`mb-6 leading-relaxed ${bodyText}`}>
                Preview your AI-generated resume synced live from your profile,
                or update any section of this portfolio template.
              </p>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={onOpenResume}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" x2="12" y1="15" y2="3" />
                  </svg>
                  <span>View AI Resume</span>
                </button>

                <button
                  type="button"
                  onClick={onEditProfile}
                  className={`inline-flex w-full cursor-pointer items-center justify-center rounded-lg border px-5 py-3 text-sm font-semibold transition ${
                    isDark
                      ? "border-[#4b5563] text-[#e5e7eb] hover:bg-[#374151]"
                      : "border-[#cbd5e1] text-[#1e293b] hover:bg-[#f8fafc]"
                  }`}
                >
                  Edit Portfolio in Your Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FOOTER (Dark Navy Footer matching israelsoto.dev) */}
      <footer
        className={`py-12 text-white ${
          isDark ? "bg-[#030712]" : "bg-[#020617]"
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="text-center md:text-left">
              <div className="mb-1 text-2xl font-bold">
                {profile.fullName.trim() || "Portfolio"}
              </div>
              <p className="text-sm text-[#d1d5db]">
                {profile.designation.trim() || "Professional Portfolio"}{" "}
                {profile.currentCompany.trim()
                  ? `| ${profile.currentCompany}`
                  : ""}
              </p>
            </div>

            <div className="flex items-center space-x-6">
              {profile.email.trim() && (
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="Email"
                  className="text-[#d1d5db] transition-colors duration-200 hover:text-[#60a5fa]"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {profile.location.trim() && (
            <div className="mt-6 text-center text-sm text-[#9ca3af]">
              <strong>Location:</strong> {profile.location}
            </div>
          )}

          <div className="mt-8 border-t border-[#374151] pt-8 text-center text-sm text-[#9ca3af]">
            © {new Date().getFullYear()}{" "}
            {profile.fullName.trim() || "Candidate Portfolio"}. Synced live with
            Your Profile.
          </div>
        </div>
      </footer>

      {/* Project Details Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${cardBg} ${cardBorder}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-4">
              <div>
                <p className={`text-xs font-semibold uppercase ${accentText}`}>
                  {selectedProject.subtitle || "Project Details"}
                </p>
                <h3 className={`mt-1 text-2xl font-bold ${headingColor}`}>
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className={`cursor-pointer rounded-lg p-1.5 ${
                  isDark
                    ? "text-[#9ca3af] hover:bg-[#1f2937]"
                    : "text-[#6b7280] hover:bg-[#f3f4f6]"
                }`}
              >
                ✕
              </button>
            </div>

            <p className={`mb-5 text-sm leading-relaxed sm:text-base ${bodyText}`}>
              {selectedProject.description}
            </p>

            {selectedProject.tags.length > 0 && (
              <div className="mb-6 flex flex-wrap gap-2">
                {selectedProject.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      isDark
                        ? "bg-[#1e3a8a] text-[#bfdbfe]"
                        : "bg-[#dbeafe] text-[#1e40af]"
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3">
              {selectedProject.link && (
                <a
                  href={selectedProject.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
                >
                  Open Live / Repo ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-semibold ${cardBorder} ${headingColor}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
