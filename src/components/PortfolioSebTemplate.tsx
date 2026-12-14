"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ProfileData, ProjectItem, VideoEntry } from "@/types/profile";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { formatDuration } from "@/lib/sample-profile";

interface PortfolioSebTemplateProps {
  profile: ProfileData;
  isDark: boolean;
  onEditProfile: () => void;
  onOpenResume: () => void;
}

const NAV_LINKS = [
  { id: "sb-home", label: "Home" },
  { id: "sb-about", label: "About Me" },
  { id: "sb-skills", label: "Skills" },
  { id: "sb-videos", label: "Videos" },
  { id: "sb-projects", label: "Projects" },
  { id: "sb-contact", label: "Contact" },
];

function SectionHeader({
  title,
  isDark,
}: {
  title: string;
  isDark: boolean;
}) {
  return (
    <div className="relative mb-12 flex flex-col items-center text-center sm:mb-14">
      <span
        aria-hidden="true"
        className={`pointer-events-none select-none bg-clip-text text-5xl font-extrabold tracking-tight text-transparent opacity-10 sm:text-7xl ${
          isDark
            ? "bg-gradient-to-t from-transparent to-white"
            : "bg-gradient-to-t from-transparent to-[#0e2431]"
        }`}
      >
        {title}
      </span>
      <h2
        className={`relative -mt-7 text-3xl font-bold sm:-mt-10 sm:text-4xl ${
          isDark ? "text-white" : "text-[#0e2431]"
        }`}
      >
        {title}
        <span className="mt-1.5 ml-auto block h-[5px] w-[70px] rounded-full bg-[#990011]" />
      </h2>
    </div>
  );
}

export function PortfolioSebTemplate({
  profile,
  isDark,
  onEditProfile,
  onOpenResume,
}: PortfolioSebTemplateProps) {
  const [activeNav, setActiveNav] = useState("sb-home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );

  // Cycling role text for sitesbyseb typing-cursor headline
  const rotatingTitles = useMemo(() => {
    const list = [
      profile.designation.trim(),
      profile.desiredRole.trim(),
      profile.workExperienceType
        ? `${profile.workExperienceType} Professional`
        : "",
    ].filter(Boolean);
    return list.length > 0 ? list : ["Add Role in Your Profile"];
  }, [profile.designation, profile.desiredRole, profile.workExperienceType]);

  const [roleIdx, setRoleIdx] = useState(0);

  useEffect(() => {
    if (rotatingTitles.length <= 1) return;
    const timer = window.setInterval(() => {
      setRoleIdx((i) => (i + 1) % rotatingTitles.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [rotatingTitles.length]);

  const initials = useMemo(() => {
    const clean = profile.fullName.trim();
    if (!clean) return "U";
    return clean
      .split(/\s+/)
      .map((x) => x[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }, [profile.fullName]);

  const firstName = profile.fullName.trim().split(/\s+/)[0] || "";

  function scrollTo(id: string) {
    setActiveNav(id);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Exact sitesbyseb.com light & dark theme palette
  const pageBg = isDark
    ? "bg-[#11213c] text-white"
    : "bg-[#FCF6F5] text-[#0e2431]";
  const cardBg = isDark ? "bg-[#132347]" : "bg-white";
  const modalBg = isDark ? "bg-[#102048]" : "bg-white";
  const mutedText = isDark ? "text-[#a9afc3]" : "text-[#6b6b6b]";
  const lineBorder = isDark ? "border-[#454f6b]" : "border-[#d7d7d7]";
  const headingColor = isDark ? "text-white" : "text-[#0e2431]";

  const emptyBox = `rounded-xl border border-dashed p-6 text-center ${
    isDark
      ? "border-[#454f6b] bg-[#132347]/70 text-[#a9afc3]"
      : "border-[#d7d7d7] bg-white/80 text-[#777]"
  }`;

  const renderVideoSlot = (
    video: VideoEntry | null,
    label: string,
    maxText: string,
    variant: "primary" | "secondary1" | "secondary2"
  ) => {
    if (!video) {
      return (
        <div
          className={`flex flex-col items-center justify-center rounded-xl border border-b-[3px] border-dashed p-6 text-center ${
            isDark
              ? "border-[#454f6b] border-b-[#990011] bg-[#132347]/70 text-[#a9afc3]"
              : "border-[#d7d7d7] border-b-[#990011] bg-white text-[#777]"
          }`}
        >
          <p className={`text-sm font-semibold ${headingColor}`}>{label}</p>
          <p className={`mt-1 text-xs ${mutedText}`}>{maxText}</p>
          <button
            type="button"
            onClick={onEditProfile}
            className="mt-3 cursor-pointer rounded-lg bg-[#990011] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#b30015]"
          >
            Upload Video
          </button>
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col overflow-hidden rounded-xl border border-b-[3px] shadow-[0_0_20px_rgba(0,0,0,0.1)] transition-transform duration-300 hover:scale-[1.01] ${cardBg} ${lineBorder} border-b-[#990011]`}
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
              <span className="rounded bg-[#990011] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {label}
              </span>
              <span className={`text-xs font-medium ${mutedText}`}>
                {formatDuration(video.durationSeconds)} /{" "}
                {formatDuration(video.maxDurationSeconds)} max
              </span>
            </div>
            <h4 className={`text-base font-bold ${headingColor}`}>
              {video.title}
            </h4>
            {video.caption && (
              <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>
                {video.caption}
              </p>
            )}
          </div>
          {video.isSample && (
            <p className={`mt-2.5 text-[11px] ${mutedText}`}>
              Sample preview • Upload your own in Your Profile
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-300 ${pageBg}`}
      style={{ fontFamily: "'Poppins', var(--font-sans), sans-serif" }}
    >
      {/* Floating Crimson Scroll-to-Top Button */}
      <button
        type="button"
        onClick={() => scrollTo("sb-home")}
        aria-label="Scroll to top"
        title="Back to top"
        className="fixed bottom-5 right-5 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-[4px] bg-[#990011] text-base font-bold text-white shadow-lg transition hover:bg-[#b30015]"
      >
        ↑
      </button>

      {/* 1. STICKY FROSTED HEADER */}
      <header
        className={`sticky top-0 z-30 w-full border-b backdrop-blur-xl transition ${
          isDark
            ? "border-[#454f6b]/50 bg-[#11213c]/85 shadow-[0_0_20px_rgba(0,0,0,0.25)]"
            : "border-[#d7d7d7]/70 bg-[#FCF6F5]/85 shadow-[0_0_20px_rgba(0,0,0,0.06)]"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1250px] items-center justify-between px-5 sm:h-[74px]">
          <button
            type="button"
            onClick={() => scrollTo("sb-home")}
            className={`cursor-pointer truncate text-lg font-bold tracking-tight sm:text-xl ${headingColor}`}
          >
            {profile.fullName.trim() || "Portfolio"}
            <span className="text-[#990011]">.</span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 lg:flex">
            {NAV_LINKS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  className={`cursor-pointer text-sm font-medium transition-colors ${
                    active
                      ? "text-[#990011]"
                      : isDark
                      ? "text-white hover:text-[#990011]"
                      : "text-[#0e2431] hover:text-[#990011]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onEditProfile}
              className="cursor-pointer rounded-lg bg-[#990011] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#b30015]"
            >
              Update Profile
            </button>
          </nav>

          {/* Mobile Hamburger Trigger */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={onEditProfile}
              className="cursor-pointer rounded-lg bg-[#990011] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className={`cursor-pointer rounded-lg border p-2 ${lineBorder} ${headingColor}`}
            >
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
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Frosted Modal Menu (matches .navigation.active .nav-items) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5 backdrop-blur-md lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className={`relative flex w-full max-w-[440px] flex-col items-center gap-4 rounded-xl p-8 shadow-2xl ${modalBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-3 cursor-pointer rounded-lg p-2 text-lg font-bold text-[#990011]"
            >
              ✕
            </button>

            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className={`w-full cursor-pointer rounded-lg py-2.5 text-center text-base font-medium transition ${
                  activeNav === item.id
                    ? "bg-[#990011]/10 text-[#990011]"
                    : headingColor
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. HERO SECTION (.home) */}
      <section
        id="sb-home"
        className="relative mx-auto flex min-h-[78vh] max-w-[1250px] scroll-mt-20 flex-col justify-center px-5 py-12 sm:px-8 sm:py-16"
      >
        <div className="flex flex-col-reverse items-center justify-between gap-10 md:flex-row">
          {/* Left Vertical Social Icons + Center Info */}
          <div className="flex w-full flex-col gap-6 md:flex-row md:items-center md:gap-10">
            {/* Vertical Social Rail (horizontal on mobile, vertical on md+) */}
            <div className="flex items-center justify-center gap-5 md:flex-col md:justify-start">
              {profile.email.trim() && (
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="Email"
                  className="text-xl text-[#990011] transition hover:text-[#b30015]"
                >
                  <svg
                    className="h-5 w-5"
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

            {/* Hero Info */}
            <div className="flex-1 text-center md:text-left">
              <h1
                className={`text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl ${headingColor}`}
              >
                {profile.fullName.trim()
                  ? `Hi, I'm ${profile.fullName}`
                  : "Add Your Name in Your Profile"}
              </h1>

              <h3 className="mt-2 min-h-[36px] text-xl font-semibold text-[#990011] sm:text-2xl">
                <span>{rotatingTitles[roleIdx % rotatingTitles.length]}</span>
                <span className="ml-0.5 inline-block animate-pulse border-r-2 border-[#777] pl-0.5">
                  &nbsp;
                </span>
              </h3>

              <p
                className={`mx-auto mt-3 max-w-md text-sm leading-relaxed sm:text-base md:mx-0 ${mutedText}`}
              >
                {profile.summary.trim() ||
                  "Complete your summary in Your Profile to showcase your expertise and career focus."}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                <button
                  type="button"
                  onClick={() => scrollTo("sb-contact")}
                  className="cursor-pointer rounded-[10px] bg-[#990011] px-6 py-3.5 text-sm font-medium tracking-wide text-white transition hover:bg-[#b30015]"
                >
                  Contact Me →
                </button>
                <button
                  type="button"
                  onClick={() => scrollTo("sb-projects")}
                  className="cursor-pointer rounded-[10px] bg-[#990011] px-6 py-3.5 text-sm font-medium tracking-wide text-white transition hover:bg-[#b30015]"
                >
                  View Projects
                </button>
              </div>
            </div>
          </div>

          {/* Right Portrait Image (.home-img) */}
          <div className="flex shrink-0 justify-center">
            <div className="relative h-56 w-56 overflow-hidden rounded-[40px] border-b-4 border-[#990011] shadow-xl sm:h-72 sm:w-72 lg:h-80 lg:w-80">
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.fullName || "Portrait"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`flex h-full w-full flex-col items-center justify-center ${
                    isDark ? "bg-[#132347]" : "bg-white"
                  }`}
                >
                  <span className="text-5xl font-bold text-[#990011]">
                    {initials}
                  </span>
                  <span className={`mt-2 text-xs ${mutedText}`}>
                    Upload photo in Profile
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Scroll Down Hint */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => scrollTo("sb-about")}
            className={`inline-flex cursor-pointer items-center gap-2 text-sm font-medium ${headingColor}`}
          >
            <span>Scroll Down</span>
            <span className="animate-bounce text-[#990011]">↓</span>
          </button>
        </div>
      </section>

      {/* 3. ABOUT ME SECTION (.about) */}
      <section
        id="sb-about"
        className="mx-auto max-w-[1150px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20"
      >
        <SectionHeader title="About Me" isDark={isDark} />

        <div className="grid items-center gap-10 lg:grid-cols-2">
          {/* Left Portrait / Card */}
          <div className="mx-auto w-full max-w-[460px]">
            <div
              className={`overflow-hidden rounded-[12px] border shadow-[0_0_20px_rgba(0,0,0,0.1)] ${cardBg} ${lineBorder}`}
            >
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.fullName || "About photo"}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center p-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#990011]/15 text-3xl font-bold text-[#990011]">
                    {initials}
                  </div>
                  <p className={`mt-3 text-xs ${mutedText}`}>
                    Profile image will appear here once uploaded
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Bio & 3 Metric Blocks (.professional-list) */}
          <div>
            <div className={`border-b-2 pb-6 ${lineBorder}`}>
              <h3 className={`text-2xl font-semibold sm:text-3xl ${headingColor}`}>
                {firstName ? `My name is ${firstName}` : "My Profile"}
              </h3>
              <h4 className={`mt-2 text-lg font-semibold sm:text-xl ${headingColor}`}>
                A{" "}
                <span className="text-[#990011]">
                  {profile.designation.trim() || "Professional"}
                </span>{" "}
                {profile.location.trim() ? (
                  <>
                    based in{" "}
                    <span className="text-[#990011]">{profile.location}</span>
                  </>
                ) : null}
              </h4>
              <p className={`mt-4 text-sm leading-relaxed sm:text-base ${mutedText}`}>
                {profile.aboutExtended.trim() ||
                  profile.summary.trim() ||
                  "Add an extended biography in Your Profile to share your story, domain expertise, and motivation."}
              </p>
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-4 sm:gap-7">
              <li className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
                <h3 className={`text-2xl font-bold sm:text-4xl ${headingColor}`}>
                  {profile.yearsCount || 0}+
                </h3>
                <span className={`text-xs leading-tight sm:text-sm ${mutedText}`}>
                  Years
                  <br />
                  Experience
                </span>
              </li>
              <li className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
                <h3 className={`text-2xl font-bold sm:text-4xl ${headingColor}`}>
                  {profile.projects.length}
                </h3>
                <span className={`text-xs leading-tight sm:text-sm ${mutedText}`}>
                  Shipped
                  <br />
                  Projects
                </span>
              </li>
              <li className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
                <h3 className={`text-2xl font-bold sm:text-4xl ${headingColor}`}>
                  {profile.achievements.length}
                </h3>
                <span className={`text-xs leading-tight sm:text-sm ${mutedText}`}>
                  Key
                  <br />
                  Achievements
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. SKILLS, JOURNEY & ACHIEVEMENTS SECTION (.skills) */}
      <section
        id="sb-skills"
        className="mx-auto max-w-[1150px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20"
      >
        <SectionHeader title="Skills" isDark={isDark} />

        <div className="mb-10 max-w-2xl">
          <h3 className={`text-2xl font-semibold ${headingColor}`}>
            Experience, Skills &amp; Achievements
          </h3>
          <p className={`mt-2 text-sm leading-relaxed sm:text-base ${mutedText}`}>
            {profile.qualification.trim()
              ? `Qualification: ${profile.qualification} • ${profile.workExperienceType}`
              : "Overview of academic milestones, technical skills, and notable recognition."}
          </p>
        </div>

        {/* 3-Column Crimson-Underlined Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Column 1: Journey & Education */}
          <div>
            <h4 className="mb-4">
              <span className="inline-block rounded bg-[#990011] px-4 py-1 text-sm font-normal text-white">
                Journey &amp; Timeline
              </span>
            </h4>
            {profile.journey.length > 0 ? (
              <ul className="space-y-4">
                {profile.journey.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-md border-b-[3px] border-[#990011] p-5 shadow-[0_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-[1.02] ${cardBg}`}
                  >
                    <span className={`block text-xs ${mutedText}`}>
                      {item.period || "Timeline"}
                    </span>
                    <p className={`mt-1 text-sm font-semibold ${headingColor}`}>
                      {item.title}
                    </p>
                    {item.organization && (
                      <p className={`mt-0.5 text-xs ${mutedText}`}>
                        — {item.organization}
                      </p>
                    )}
                    {item.description && (
                      <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
                        {item.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className={emptyBox}>
                <p className="text-xs">No timeline items yet.</p>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="mt-2 cursor-pointer text-xs font-semibold text-[#990011] hover:underline"
                >
                  + Update in Your Profile
                </button>
              </div>
            )}
          </div>

          {/* Column 2: Computer Skills with Crimson Bars */}
          <div>
            <h4 className="mb-4">
              <span className="inline-block rounded bg-[#990011] px-4 py-1 text-sm font-normal text-white">
                Technical Skills
              </span>
            </h4>
            {profile.skills.length > 0 ? (
              <ul className="space-y-3">
                {profile.skills.map((skill, idx) => {
                  const pct = Math.max(68, 92 - idx * 4);
                  return (
                    <li
                      key={skill}
                      className={`rounded-md p-4 shadow-[0_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-[1.02] ${cardBg}`}
                    >
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className={`font-medium ${headingColor}`}>
                          {skill}
                        </span>
                        <span className={`text-xs font-medium ${mutedText}`}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-[7px] w-full overflow-hidden rounded bg-[#c5cadf]">
                        <div
                          className="h-full rounded bg-[#990011]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className={emptyBox}>
                <p className="text-xs">No skills listed yet.</p>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="mt-2 cursor-pointer text-xs font-semibold text-[#990011] hover:underline"
                >
                  + Update in Your Profile
                </button>
              </div>
            )}
          </div>

          {/* Column 3: Achievements */}
          <div className="md:col-span-2 lg:col-span-1">
            <h4 className="mb-4">
              <span className="inline-block rounded bg-[#990011] px-4 py-1 text-sm font-normal text-white">
                Achievements
              </span>
            </h4>
            {profile.achievements.length > 0 ? (
              <ul className="space-y-4">
                {profile.achievements.map((ach, idx) => (
                  <li
                    key={`${ach}-${idx}`}
                    className={`rounded-md border-b-[3px] border-[#990011] p-5 shadow-[0_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-[1.02] ${cardBg}`}
                  >
                    <span className="block text-xs font-semibold text-[#990011]">
                      Highlight #0{idx + 1}
                    </span>
                    <p className={`mt-1 text-sm leading-relaxed ${headingColor}`}>
                      {ach}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={emptyBox}>
                <p className="text-xs">No achievements listed yet.</p>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="mt-2 cursor-pointer text-xs font-semibold text-[#990011] hover:underline"
                >
                  + Update in Your Profile
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Companies & Resume CTA */}
        <div className="mt-12">
          <h3 className={`mb-4 text-2xl font-semibold ${headingColor}`}>
            Organizations &amp; Experience
          </h3>
          {profile.companies.length > 0 ? (
            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profile.companies.map((company) => (
                <div
                  key={company}
                  className={`rounded-md border-b-[3px] border-[#990011] p-6 shadow-[0_0_20px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-[1.02] ${cardBg}`}
                >
                  <h4 className={`text-base font-bold ${headingColor}`}>
                    {company}
                  </h4>
                  <p className={`mt-1 text-xs ${mutedText}`}>
                    Verified Experience Organization
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className={`mb-6 ${emptyBox}`}>
              <p className="text-xs">No organizations listed yet.</p>
              <button
                type="button"
                onClick={onEditProfile}
                className="mt-2 cursor-pointer text-xs font-semibold text-[#990011] hover:underline"
              >
                + Update in Your Profile
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onOpenResume}
            className="cursor-pointer rounded-[10px] bg-[#990011] px-7 py-3.5 text-sm font-medium text-white transition hover:bg-[#b30015]"
          >
            View AI Resume ↓
          </button>
        </div>
      </section>

      {/* 5. MY VIDEOS SECTION (All 3 Playable Slots) */}
      <section
        id="sb-videos"
        className="mx-auto max-w-[1150px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20"
      >
        <SectionHeader title="My Videos" isDark={isDark} />

        <div className="space-y-6">
          <div>
            {renderVideoSlot(
              profile.primaryVideo,
              "Primary Video Resume",
              "Max duration: 3 minutes",
              "primary"
            )}
          </div>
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
      </section>

      {/* 6. PROJECTS SECTION (.portofolio + .get-in-touch challenge card) */}
      <section
        id="sb-projects"
        className="mx-auto max-w-[1150px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20"
      >
        <SectionHeader title="Projects" isDark={isDark} />

        {profile.projects.length > 0 ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {profile.projects.map((project, idx) => (
              <div
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className="group relative h-[300px] cursor-pointer overflow-hidden rounded-[10px] shadow-[0_0_20px_rgba(0,0,0,0.12)] sm:h-[340px]"
                style={{
                  background:
                    idx % 2 === 0
                      ? "linear-gradient(145deg, #0e2431 0%, #990011 100%)"
                      : "linear-gradient(145deg, #11213c 0%, #374151 100%)",
                }}
              >
                {/* Hover Dark Overlay */}
                <div className="absolute inset-0 bg-black/25 transition duration-500 group-hover:bg-black/55" />

                {/* Top-Left Category Tag (.project-tag) */}
                <span
                  className={`absolute left-4 top-4 z-10 rounded-lg px-3.5 py-2 text-xs font-medium tracking-wide text-white shadow-md transition duration-300 group-hover:-translate-y-0.5 ${
                    idx % 2 === 0 ? "bg-[#990011]" : "bg-[#0e2431]"
                  }`}
                >
                  {project.tags[0] || "Featured"}
                </span>

                {/* Bottom Card Info */}
                <div className="absolute bottom-0 left-0 right-0 z-10 p-5 text-white transition duration-300 sm:translate-y-1 sm:group-hover:translate-y-0">
                  <h3 className="text-xl font-bold leading-snug">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-sm text-white/85">
                    {project.subtitle || "Click to inspect details"}
                  </p>
                  {project.tags.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-white/15 px-2 py-0.5 text-[11px] text-white backdrop-blur-sm"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={emptyBox}>
            <p className="text-sm font-medium">No projects added yet.</p>
            <button
              type="button"
              onClick={onEditProfile}
              className="mt-2 cursor-pointer text-xs font-semibold text-[#990011] hover:underline"
            >
              + Add Projects in Your Profile
            </button>
          </div>
        )}

        {/* Get-in-touch Sub-banner (.get-in-touch .contact-card) */}
        <div className="mt-16">
          <div
            className={`mx-auto flex flex-col items-start justify-between gap-6 rounded-[10px] p-8 shadow-[0_0_20px_rgba(0,0,0,0.1)] sm:p-12 md:flex-row md:items-center ${cardBg}`}
          >
            <div className="uppercase leading-tight">
              <h4 className={`text-sm font-light sm:text-lg ${headingColor}`}>
                Looking for
              </h4>
              <h3 className={`text-2xl font-normal sm:text-3xl ${headingColor}`}>
                My Next
              </h3>
              <h2
                className={`bg-clip-text text-4xl font-bold text-transparent opacity-90 sm:text-6xl ${
                  isDark
                    ? "bg-gradient-to-t from-transparent to-white"
                    : "bg-gradient-to-t from-transparent to-[#0e2431]"
                }`}
              >
                Challenge.
              </h2>
            </div>

            <button
              type="button"
              onClick={() => scrollTo("sb-contact")}
              className="cursor-pointer rounded-[10px] bg-[#990011] px-7 py-4 text-sm font-medium text-white transition hover:bg-[#b30015]"
            >
              Contact Me ✈
            </button>
          </div>
        </div>
      </section>

      {/* 7. CONTACT SECTION (.contact) */}
      <section
        id="sb-contact"
        className="mx-auto max-w-[1150px] scroll-mt-20 px-5 py-16 sm:px-8 sm:py-20"
      >
        <SectionHeader title="Contact Me" isDark={isDark} />

        <div className="grid gap-10 md:grid-cols-2">
          {/* Left: Contact List */}
          <div>
            <h2 className={`mb-8 text-2xl font-extrabold sm:text-3xl ${headingColor}`}>
              Let&apos;s connect!
            </h2>
            <ul className="space-y-6">
              {profile.phone.trim() && (
                <li>
                  <h3 className={`flex items-center gap-2.5 text-lg font-semibold ${headingColor}`}>
                    <span className="text-[#990011]">☎</span> Phone
                  </h3>
                  <p className={`mt-1 pl-7 text-sm ${mutedText}`}>
                    {profile.phone}
                  </p>
                </li>
              )}

              {profile.email.trim() && (
                <li>
                  <h3 className={`flex items-center gap-2.5 text-lg font-semibold ${headingColor}`}>
                    <span className="text-[#990011]">✉</span> E-mail Address
                  </h3>
                  <a
                    href={`mailto:${profile.email}`}
                    className={`mt-1 block break-all pl-7 text-sm hover:underline ${mutedText}`}
                  >
                    {profile.email}
                  </a>
                </li>
              )}

              {profile.location.trim() && (
                <li>
                  <h3 className={`flex items-center gap-2.5 text-lg font-semibold ${headingColor}`}>
                    <span className="text-[#990011]">📍</span> Location
                  </h3>
                  <p className={`mt-1 pl-7 text-sm ${mutedText}`}>
                    {profile.location}
                  </p>
                </li>
              )}

              {!profile.phone.trim() &&
                !profile.email.trim() &&
                !profile.location.trim() && (
                  <div className={emptyBox}>
                    <p className="text-xs">No contact details added yet.</p>
                    <button
                      type="button"
                      onClick={onEditProfile}
                      className="mt-2 cursor-pointer text-xs font-semibold text-[#990011] hover:underline"
                    >
                      + Update in Your Profile
                    </button>
                  </div>
                )}
            </ul>
          </div>

          {/* Right: Role & Actions Card */}
          <div className={`rounded-xl border p-6 shadow-[0_0_20px_rgba(0,0,0,0.08)] sm:p-8 ${cardBg} ${lineBorder}`}>
            <p className={`text-lg leading-relaxed sm:text-xl ${mutedText}`}>
              Seeking role as{" "}
              <span className={`font-bold ${headingColor}`}>
                {profile.desiredRole.trim() ||
                  profile.designation.trim() ||
                  "a motivated candidate"}
              </span>
              {profile.workMode.trim() ? ` (${profile.workMode})` : ""}.
            </p>

            <div className={`mt-5 space-y-2 border-t pt-5 text-sm ${lineBorder}`}>
              <p className={mutedText}>
                <strong className={headingColor}>Availability:</strong>{" "}
                {profile.availability.trim() || "Immediate / Flexible"}
              </p>
              {profile.preferredIndustry.trim() && (
                <p className={mutedText}>
                  <strong className={headingColor}>Industry:</strong>{" "}
                  {profile.preferredIndustry}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenResume}
                className="cursor-pointer rounded-md bg-[#990011] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#b30015]"
              >
                View AI Resume
              </button>
              <button
                type="button"
                onClick={onEditProfile}
                className={`cursor-pointer rounded-md border px-5 py-3 text-sm font-medium transition ${lineBorder} ${headingColor}`}
              >
                Update Profile
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CRIMSON FOOTER (footer in #990011) */}
      <footer className="mt-10 bg-[#990011] px-6 py-12 text-white">
        <div className="mx-auto flex max-w-[1150px] flex-col items-center justify-between gap-10 md:flex-row md:items-start">
          <div className="text-center md:text-left">
            <h2 className="bg-gradient-to-t from-transparent to-white bg-clip-text text-3xl font-bold text-transparent opacity-90 sm:text-4xl">
              {firstName || profile.fullName.trim() || "Portfolio"}
            </h2>
            <p className="mt-1 text-sm text-white/90">
              {profile.designation.trim() || "Candidate Portfolio"}
            </p>
            <button
              type="button"
              onClick={() => scrollTo("sb-about")}
              className="mt-4 inline-block cursor-pointer text-sm underline-offset-4 hover:underline"
            >
              About Me
            </button>
          </div>

          <div className="hidden h-24 w-px bg-white/25 md:block" />

          <div className="flex flex-col items-center">
            <h3 className="mb-4 text-base font-semibold">More</h3>
            <ul className="flex flex-wrap justify-center gap-6 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("sb-skills")}
                  className="cursor-pointer hover:underline"
                >
                  Skills
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("sb-videos")}
                  className="cursor-pointer hover:underline"
                >
                  Videos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("sb-projects")}
                  className="cursor-pointer hover:underline"
                >
                  Projects
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo("sb-contact")}
                  className="cursor-pointer hover:underline"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="hidden h-24 w-px bg-white/25 md:block" />

          <div className="flex flex-col items-center">
            <h3 className="mb-4 text-base font-semibold">Contact</h3>
            <div className="flex items-center gap-5">
              {profile.email.trim() && (
                <a
                  href={`mailto:${profile.email}`}
                  aria-label="Email"
                  className="text-white/90 transition hover:text-white"
                >
                  Email
                </a>
              )}
              {profile.website.trim() && (
                <a
                  href={
                    profile.website.startsWith("http")
                      ? profile.website
                      : `https://${profile.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Website"
                  className="text-white/90 transition hover:text-white"
                >
                  Website
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 text-center text-xs text-white/85">
          © {new Date().getFullYear()} {profile.fullName.trim() || "Portfolio"}.
          Synced live with Your Profile.
        </div>
      </footer>

      {/* Project Detail Modal (.portofolio-model) */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-lg"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className={`relative max-h-[88vh] w-full max-w-[600px] overflow-y-auto rounded-xl p-6 shadow-2xl sm:p-9 ${cardBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Close project details"
              className="absolute right-4 top-4 cursor-pointer rounded-lg p-1.5 text-lg font-bold text-[#990011]"
            >
              ✕
            </button>

            <span className="inline-block rounded bg-[#990011] px-3 py-1 text-xs font-medium text-white">
              {selectedProject.subtitle || "Project Showcase"}
            </span>
            <h3 className={`mt-3 text-2xl font-bold ${headingColor}`}>
              {selectedProject.title}
            </h3>

            <p className={`mt-4 text-sm leading-relaxed sm:text-base ${mutedText}`}>
              {selectedProject.description}
            </p>

            {selectedProject.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {selectedProject.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${lineBorder} ${headingColor}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {selectedProject.link && (
                <a
                  href={selectedProject.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-[#990011] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#b30015]"
                >
                  Visit Project ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className={`cursor-pointer rounded-lg border px-5 py-2.5 text-sm font-medium ${lineBorder} ${headingColor}`}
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
