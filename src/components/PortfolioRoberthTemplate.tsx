"use client";

import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { formatDuration } from "@/lib/sample-profile";
import type { ProfileData, ProjectItem } from "@/types/profile";
import { useState } from "react";

interface PortfolioRoberthTemplateProps {
  profile: ProfileData;
  isDark: boolean;
  onEditProfile: () => void;
  onOpenResume: () => void;
}

function RoberthEmptyBox({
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
      className={`rounded-[20px] border border-dashed p-6 text-center ${
        isDark
          ? "border-[#67abff]/30 bg-[#0e172e]/60 text-[#94a3b8]"
          : "border-[#93c5fd] bg-white/80 text-[#475569]"
      }`}
    >
      <p className="text-sm">{label}</p>
      <button
        type="button"
        onClick={onEditProfile}
        className={`mt-3 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
          isDark
            ? "border-[#67abff]/60 text-[#67abff] hover:bg-[#67abff]/15"
            : "border-[#007cff] text-[#007cff] hover:bg-[#007cff]/10"
        }`}
      >
        + Update in Your Profile
      </button>
    </div>
  );
}

export function PortfolioRoberthTemplate({
  profile,
  isDark,
  onEditProfile,
  onOpenResume,
}: PortfolioRoberthTemplateProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const firstName = profile.fullName.trim().split(/\s+/)[0] || "";
  const initials = (profile.fullName || "")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const secondaryVideos = profile.secondaryVideos.filter(
    (v): v is NonNullable<typeof v> => Boolean(v)
  );

  // Blueprint theme tokens
  const pageBg = isDark
    ? "bg-[#090c1a] text-[#e6edf7]"
    : "bg-[#f4f7fb] text-[#0f172a]";
  const panelBg = isDark
    ? "bg-gradient-to-b from-[#0e172e]/80 to-[#0e172e]/40"
    : "bg-white";
  const lineBorder = isDark ? "border-[#67abff]/20" : "border-[#cbd5e1]";
  const strongBorder = isDark ? "border-[#67abff]/45" : "border-[#93c5fd]";
  const mutedText = isDark ? "text-[#94a3b8]" : "text-[#475569]";
  const blueSoft = isDark ? "text-[#67abff]" : "text-[#0066cc]";
  const amberColor = isDark ? "text-[#ffb454]" : "text-[#d97706]";

  function scrollTo(id: string) {
    setMobileNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }

  const navItems: [string, string, string][] = [
    ["rb-experience", "Experience", "💼"],
    ["rb-projects", "Projects", "⌘"],
    ["rb-skills", "Skills", "✦"],
    ["rb-achievements", "Achievements", "🏆"],
    ["rb-about", "About me", "👤"],
    ["rb-contact", "Contact me", "✉"],
  ];

  return (
    <div
      className={`min-h-[calc(100vh-61px)] transition-colors duration-300 ${pageBg}`}
    >
      {/* Desktop Top Navigation Bar (hidden on mobile, matches roberth.dev) */}
      <div
        className={`hidden border-b px-4 py-3 sm:px-8 lg:block ${
          isDark
            ? "border-[#67abff]/15 bg-[#0e172e]/75"
            : "border-[#dbe4f0] bg-white/90"
        }`}
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#007cff] text-xs font-extrabold text-white shadow-[0_6px_18px_-4px_rgba(0,124,255,0.6)]">
              {initials || "U"}
            </span>
            <span className="text-sm font-bold tracking-tight">
              {profile.fullName.trim() || "Your Name"}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1 text-xs font-medium sm:gap-2 sm:text-sm">
            {navItems.slice(0, 5).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 transition ${mutedText} ${
                  isDark
                    ? "hover:bg-[#67abff]/10 hover:text-white"
                    : "hover:bg-[#eff6ff] hover:text-[#0066cc]"
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => scrollTo("rb-contact")}
              className="ml-1 cursor-pointer rounded-xl bg-[#007cff] px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_8px_20px_-6px_rgba(0,124,255,0.65)] transition hover:bg-[#1a8bff]"
            >
              Contact me
            </button>
          </nav>
        </div>
      </div>

      {/* Mobile Lateral Slide-Out Navbar & Floating Toggle Button (roberth.dev mobile) */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/45 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <nav
        aria-label="Mobile section navigation"
        className={`fixed right-0 top-0 z-40 flex h-full w-56 flex-col justify-center gap-5 border-l px-5 shadow-2xl transition-transform duration-200 lg:hidden ${lineBorder} ${
          isDark ? "bg-[#090c1a]/95 text-white" : "bg-white/95 text-[#0f172a]"
        } ${mobileNavOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {navItems.map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => scrollTo(id)}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-left text-base font-semibold transition hover:text-[#007cff]"
          >
            <span className="text-sm">{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <button
        type="button"
        onClick={() => setMobileNavOpen((o) => !o)}
        aria-label={mobileNavOpen ? "Close section menu" : "Open section menu"}
        className="fixed bottom-5 right-5 z-50 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#007cff] text-lg font-bold text-white shadow-[0_10px_25px_-5px_rgba(0,124,255,0.8)] transition active:opacity-70 lg:hidden"
      >
        {mobileNavOpen ? "✕" : "☰"}
      </button>

      {/* Main Content Container */}
      <div className="mx-auto max-w-[1200px] space-y-14 px-4 py-6 sm:px-8 lg:space-y-20 lg:py-14">
        {/* 1. HERO SECTION (Portrait first on mobile, side-by-side on desktop) */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className={`flex items-center gap-2 text-sm font-medium ${blueSoft}`}>
              <i className={`text-lg not-italic font-semibold ${amberColor}`}>›</i>
              <span>Welcome to my portfolio</span>
            </p>

            {firstName || profile.designation.trim() ? (
              <>
                <h1 className="mt-3 text-[2.45rem] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[58px]">
                  Hello, my <br />
                  name&apos;s{" "}
                  <span className={blueSoft}>{firstName || "there"}</span>
                  <span
                    className={`ml-1 inline-block h-[0.85em] w-[0.14em] animate-pulse rounded-sm align-middle ${
                      isDark ? "bg-[#ffb454]" : "bg-[#d97706]"
                    }`}
                  />
                </h1>

                <p className={`mt-4 max-w-xl text-base leading-relaxed sm:mt-5 sm:text-lg ${mutedText}`}>
                  {profile.designation.trim() && (
                    <strong className={isDark ? "text-white" : "text-[#0f172a]"}>
                      {profile.designation}
                    </strong>
                  )}
                  {profile.designation.trim() && profile.summary.trim()
                    ? " — "
                    : ""}
                  {profile.summary.trim() ||
                    "Add a short summary in Your Profile to introduce your expertise."}
                </p>
              </>
            ) : (
              <div className="mt-4">
                <RoberthEmptyBox
                  label="Hero introduction is empty. Fill your Full Name, Designation, and Summary in Your Profile."
                  isDark={isDark}
                  onEditProfile={onEditProfile}
                />
              </div>
            )}

            {/* Action Pills */}
            <div className="mt-6 flex flex-wrap gap-3 sm:mt-7">
              {profile.email.trim() ? (
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-[#007cff] px-5 text-sm font-semibold text-white shadow-[0_12px_26px_-14px_rgba(0,124,255,0.9)] transition hover:-translate-y-0.5 hover:bg-[#1a8bff]"
                >
                  <span>✉</span>
                  <span>Mail me</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[14px] bg-[#007cff] px-5 text-sm font-semibold text-white transition hover:bg-[#1a8bff]"
                >
                  <span>+ Add Email</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenResume}
                className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-[14px] border px-5 text-sm font-semibold transition hover:-translate-y-0.5 ${strongBorder} ${
                  isDark
                    ? "bg-[#67abff]/5 text-[#e6edf7] hover:bg-[#67abff]/15"
                    : "bg-white text-[#0f172a] hover:bg-[#eff6ff]"
                }`}
              >
                <span>⬇</span>
                <span>Download CV</span>
              </button>
            </div>

            {/* Social Links */}
            {profile.website.trim() && (
              <div className="mt-6 flex flex-wrap items-center gap-6 text-sm font-medium sm:mt-7">
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`border-b border-transparent pb-0.5 transition hover:border-current ${mutedText} ${
                    isDark ? "hover:text-white" : "hover:text-[#0f172a]"
                  }`}
                >
                  Website ↗
                </a>
              </div>
            )}
          </div>

          {/* Blueprint Portrait Card (order-first on mobile like roberth.dev) */}
          <figure className="relative order-first mx-auto w-full max-w-[340px] pt-2 sm:max-w-[390px] lg:order-none lg:ml-auto lg:max-w-[420px] lg:pt-10">
            <div
              className={`relative rounded-[24px] border p-4 pb-16 sm:p-5 sm:pb-16 ${lineBorder}`}
              style={{
                backgroundImage: isDark
                  ? "radial-gradient(circle at 1px 1px, rgba(103,171,255,0.28) 1px, transparent 1.5px), linear-gradient(180deg, rgba(14,23,46,0.45), #0e172e)"
                  : "radial-gradient(circle at 1px 1px, rgba(0,124,255,0.2) 1px, transparent 1.5px), linear-gradient(180deg, #ffffff, #eff6ff)",
                backgroundSize: "22px 22px, 100% 100%",
                boxShadow: isDark
                  ? "0 40px 90px -55px rgba(0,124,255,0.6)"
                  : "0 28px 60px -38px rgba(15,23,42,0.2)",
              }}
            >
              {/* 4 Corner Ticks */}
              <i className={`pointer-events-none absolute -left-1.5 -top-1.5 h-3.5 w-3.5 border-l border-t ${strongBorder}`} />
              <i className={`pointer-events-none absolute -right-1.5 -top-1.5 h-3.5 w-3.5 border-r border-t ${strongBorder}`} />
              <i className={`pointer-events-none absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 border-b border-l ${strongBorder}`} />
              <i className={`pointer-events-none absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 border-b border-r ${strongBorder}`} />

              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl">
                {profile.photoDataUrl ? (
                  <img
                    src={profile.photoDataUrl}
                    alt={profile.fullName || "Portrait"}
                    className="h-full w-full rounded-2xl object-cover"
                  />
                ) : initials ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#007cff]/15 text-4xl font-extrabold text-[#007cff]">
                      {initials}
                    </div>
                    <span className={`text-xs ${mutedText}`}>
                      Upload photo in Your Profile
                    </span>
                  </div>
                ) : (
                  <span className={`text-xs ${mutedText}`}>No photo added</span>
                )}
              </div>

              {/* Floating Status Bar (.portrait__status) */}
              <figcaption
                className={`absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-2 rounded-[14px] border px-3.5 py-2.5 text-xs backdrop-blur-md ${lineBorder} ${
                  isDark ? "bg-[#090c1a]/80 text-[#e6edf7]" : "bg-white/90 text-[#0f172a]"
                }`}
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span className="flex-1 font-medium">
                  Available for new projects &amp; opportunities
                </span>
                {profile.location.trim() && (
                  <span className={`font-medium ${mutedText}`}>
                    {profile.location}
                  </span>
                )}
              </figcaption>
            </div>
          </figure>
        </section>

        {/* 2. VIDEO RESUME SHOWCASE (1 Primary max 3m + 2 Secondary max 5m) */}
        <section id="rb-videos" className="scroll-mt-24">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">My Videos</h2>
              <p className={`mt-1 text-sm ${mutedText}`}>
                1 Primary video resume (max 3 min) &amp; 2 Secondary showcase
                videos (max 5 min each)
              </p>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-semibold transition ${lineBorder} ${blueSoft} ${
                isDark ? "hover:bg-[#67abff]/10" : "hover:bg-[#eff6ff]"
              }`}
            >
              Manage videos →
            </button>
          </div>

          {profile.primaryVideo || secondaryVideos.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Primary Video (max 3 mins) */}
              <div className="lg:col-span-7">
                {profile.primaryVideo ? (
                  <div
                    className={`h-full rounded-[20px] border p-4 ${lineBorder} ${panelBg}`}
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
                      />
                    )}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                      <div>
                        <div className="text-base font-bold">
                          {profile.primaryVideo.title}
                        </div>
                        <div className={`text-xs ${mutedText}`}>
                          {profile.primaryVideo.caption}
                        </div>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${lineBorder} ${blueSoft}`}
                      >
                        Primary · {formatDuration(profile.primaryVideo.durationSeconds)} / 03:00 max
                      </span>
                    </div>
                  </div>
                ) : (
                  <RoberthEmptyBox
                    label="No primary video uploaded (max 3 mins)."
                    isDark={isDark}
                    onEditProfile={onEditProfile}
                  />
                )}
              </div>

              {/* 2 Secondary Videos (max 5 mins each) */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                {([0, 1] as const).map((idx) => {
                  const vid = profile.secondaryVideos[idx];
                  if (!vid) {
                    return (
                      <RoberthEmptyBox
                        key={`sec-empty-${idx}`}
                        label={`No secondary video #${idx + 1} uploaded (max 5 mins).`}
                        isDark={isDark}
                        onEditProfile={onEditProfile}
                      />
                    );
                  }
                  return (
                    <div
                      key={vid.id}
                      className={`rounded-[20px] border p-3.5 ${lineBorder} ${panelBg}`}
                    >
                      {vid.objectUrl ? (
                        <video
                          src={vid.objectUrl}
                          controls
                          className="aspect-video w-full rounded-xl bg-black object-contain"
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
                      <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold">
                            {vid.title}
                          </div>
                          <div className={`truncate text-[11px] ${mutedText}`}>
                            Secondary #{idx + 1} · {vid.caption}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${lineBorder} ${blueSoft}`}
                        >
                          {formatDuration(vid.durationSeconds)} / 05:00
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <RoberthEmptyBox
              label="No videos uploaded yet (1 Primary 3m max + 2 Secondary 5m max)."
              isDark={isDark}
              onEditProfile={onEditProfile}
            />
          )}
        </section>

        {/* 3. EXPERIENCE & STICKY EDUCATION / ACHIEVEMENTS TIMELINE (roberth.dev .exp) */}
        <section
          id="rb-experience"
          className="scroll-mt-24 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_21rem]"
        >
          {/* Experience Column */}
          <div>
            <h2 className="mb-7 text-3xl font-bold tracking-tight">
              Experience
            </h2>

            {profile.journey.length > 0 ? (
              <div className="relative space-y-5 pl-7">
                <div
                  className="absolute bottom-2 left-2 top-6 w-[2px]"
                  style={{
                    background:
                      "linear-gradient(to bottom, #67abff, rgba(103,171,255,0.3) 70%, transparent)",
                  }}
                />
                {profile.journey.map((item) => (
                  <article key={item.id} className="relative">
                    {/* Node */}
                    <span
                      className={`absolute -left-[25px] top-6 h-3.5 w-3.5 rounded-full border-2 ${
                        item.active
                          ? "border-[#ffb454] bg-[#ffb454] shadow-[0_0_16px_rgba(255,180,84,0.65)]"
                          : isDark
                          ? "border-[#67abff] bg-[#090c1a]"
                          : "border-[#007cff] bg-[#f4f7fb]"
                      }`}
                    />
                    <div
                      className={`rounded-[18px] border p-4 transition hover:-translate-y-0.5 sm:p-5 ${lineBorder} ${panelBg} ${
                        isDark
                          ? "hover:border-[#67abff]/50 hover:shadow-[0_20px_40px_-28px_rgba(0,124,255,0.65)]"
                          : "hover:border-[#007cff] hover:shadow-md"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className={`text-xs font-medium ${mutedText}`}>
                          {item.active && (
                            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#ffb454]" />
                          )}
                          {item.period}
                        </p>
                        <span className={mutedText}>↗</span>
                      </div>
                      <h3 className="mt-1 text-lg font-bold">
                        {item.title} — {item.organization}
                      </h3>
                      <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                        {item.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <RoberthEmptyBox
                label="No experience entries added yet."
                isDark={isDark}
                onEditProfile={onEditProfile}
              />
            )}
          </div>

          {/* Education & Achievements Sticky Aside */}
          <aside className="self-start lg:sticky lg:top-24">
            <h2 className="mb-7 text-3xl font-bold tracking-tight">
              Education
            </h2>
            <div className="relative space-y-4 pl-7">
              <div
                className="absolute bottom-2 left-2 top-6 w-[2px]"
                style={{
                  background:
                    "linear-gradient(to bottom, #67abff, rgba(103,171,255,0.25) 75%, transparent)",
                }}
              />
              {profile.qualification.trim() ? (
                <div className="relative">
                  <span
                    className={`absolute -left-[25px] top-6 h-3.5 w-3.5 rounded-full border-2 ${
                      isDark
                        ? "border-[#67abff] bg-[#090c1a]"
                        : "border-[#007cff] bg-[#f4f7fb]"
                    }`}
                  />
                  <div className={`rounded-[18px] border p-5 ${lineBorder} ${panelBg}`}>
                    <p className={`text-xs font-medium ${mutedText}`}>
                      Highest Qualification
                    </p>
                    <h3 className="mt-1 text-base font-bold">
                      {profile.qualification}
                    </h3>
                  </div>
                </div>
              ) : (
                <RoberthEmptyBox
                  label="Add qualification in Your Profile."
                  isDark={isDark}
                  onEditProfile={onEditProfile}
                />
              )}

              {profile.totalExperience.trim() && (
                <div className="relative">
                  <span
                    className={`absolute -left-[25px] top-6 h-3.5 w-3.5 rounded-full border-2 ${
                      isDark
                        ? "border-[#67abff] bg-[#090c1a]"
                        : "border-[#007cff] bg-[#f4f7fb]"
                    }`}
                  />
                  <div className={`rounded-[18px] border p-5 ${lineBorder} ${panelBg}`}>
                    <p className={`text-xs font-medium ${mutedText}`}>
                      Experience Summary
                    </p>
                    <h3 className="mt-1 text-base font-bold">
                      {profile.totalExperience}
                    </h3>
                    {profile.companies.length > 0 && (
                      <p className={`mt-1.5 text-xs ${mutedText}`}>
                        {profile.companies.join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* 4. PROJECTS GRID (roberth.dev .projects__grid) */}
        <section id="rb-projects" className="scroll-mt-24">
          <h2 className="mb-7 text-3xl font-bold tracking-tight">Projects</h2>

          {profile.projects.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {profile.projects.map((proj, idx) => {
                const featured = idx === 0;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProject(proj)}
                    className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border p-6 pt-11 text-left transition hover:-translate-y-1 ${lineBorder} ${panelBg} ${
                      featured
                        ? "lg:col-span-2 lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-8 lg:p-8 lg:pt-12"
                        : ""
                    } ${
                      isDark
                        ? "hover:border-[#67abff]/50 hover:shadow-[0_28px_60px_-38px_rgba(0,124,255,0.75)]"
                        : "hover:border-[#007cff] hover:shadow-lg"
                    }`}
                  >
                    {/* Top-left corner tag */}
                    <span
                      className={`absolute left-0 top-0 inline-flex items-center gap-1.5 rounded-br-[14px] border-b border-r px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest ${lineBorder} ${blueSoft} ${
                        isDark ? "bg-[#007cff]/15" : "bg-[#eff6ff]"
                      }`}
                    >
                      💼 {featured ? "Featured" : "Project"}
                    </span>

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl font-bold">{proj.title}</h3>
                        <span
                          className={`transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${blueSoft}`}
                        >
                          ↗
                        </span>
                      </div>
                      <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                        {proj.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {proj.tags.map((t) => (
                          <span
                            key={t}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${lineBorder} ${mutedText}`}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div
                      className={`mt-5 flex aspect-[16/9] items-center justify-center rounded-[14px] border p-5 ${lineBorder} ${
                        featured ? "lg:mt-0" : ""
                      } ${
                        isDark
                          ? "bg-[#090c1a]"
                          : "bg-gradient-to-br from-[#eff6ff] to-[#f8fafc]"
                      }`}
                    >
                      <div className="text-center">
                        <div className={`text-sm font-bold ${blueSoft}`}>
                          {proj.title}
                        </div>
                        <div className={`mt-1 text-xs ${mutedText}`}>
                          {proj.subtitle}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <RoberthEmptyBox
              label="No projects added yet."
              isDark={isDark}
              onEditProfile={onEditProfile}
            />
          )}
        </section>

        {/* 5. SKILLS SECTION (roberth.dev .skills-grid) */}
        <section id="rb-skills" className="scroll-mt-24">
          <h2 className="mb-6 text-3xl font-bold tracking-tight">Skills</h2>

          {profile.skills.length > 0 ? (
            <div>
              <div className="mb-4 flex items-center gap-3">
                <h3
                  className={`text-xs font-semibold uppercase tracking-widest ${mutedText}`}
                >
                  Core Expertise
                </h3>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${lineBorder} ${blueSoft}`}
                >
                  {profile.skills.length}
                </span>
                <div
                  className="h-px flex-1"
                  style={{
                    background: isDark
                      ? "linear-gradient(90deg, rgba(103,171,255,0.25), transparent)"
                      : "linear-gradient(90deg, #cbd5e1, transparent)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
                {profile.skills.map((skill) => (
                  <div
                    key={skill}
                    className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-[18px] border px-3 py-6 text-center transition hover:-translate-y-1 ${lineBorder} ${panelBg} ${
                      isDark
                        ? "hover:border-[#67abff] hover:shadow-[0_12px_30px_-10px_rgba(103,171,255,0.35)]"
                        : "hover:border-[#007cff] hover:shadow-md"
                    }`}
                  >
                    <div
                      className={`mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold ${
                        isDark
                          ? "bg-[#67abff]/15 text-[#67abff]"
                          : "bg-[#eff6ff] text-[#007cff]"
                      }`}
                    >
                      {skill.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-sm font-semibold">{skill}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <RoberthEmptyBox
              label="No skills added yet. Add Key Skills in Your Profile."
              isDark={isDark}
              onEditProfile={onEditProfile}
            />
          )}
        </section>

        {/* 5B. ACHIEVEMENTS SECTION */}
        <section id="rb-achievements" className="scroll-mt-24">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-3xl font-bold tracking-tight">
                Achievements
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${lineBorder} ${blueSoft}`}
              >
                {profile.achievements.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onEditProfile}
              className={`cursor-pointer text-xs font-semibold hover:underline ${blueSoft}`}
            >
              Manage achievements →
            </button>
          </div>

          {profile.achievements.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {profile.achievements.map((achievement, idx) => (
                <div
                  key={`${achievement}-${idx}`}
                  className={`flex items-start gap-3.5 rounded-[18px] border p-5 transition hover:-translate-y-0.5 ${lineBorder} ${panelBg} ${
                    isDark
                      ? "hover:border-[#67abff]/50 hover:shadow-[0_14px_30px_-16px_rgba(0,124,255,0.55)]"
                      : "hover:border-[#007cff] hover:shadow-md"
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      isDark
                        ? "bg-[#ffb454]/15 text-[#ffb454]"
                        : "bg-[#fef3c7] text-[#d97706]"
                    }`}
                  >
                    🏆
                  </span>
                  <div className="min-w-0">
                    <div className={`text-[11px] font-semibold uppercase tracking-wider ${blueSoft}`}>
                      Milestone #{idx + 1}
                    </div>
                    <p className="mt-1 text-sm font-medium leading-relaxed">
                      {achievement}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <RoberthEmptyBox
              label="No achievements added yet. Add achievements in Your Profile."
              isDark={isDark}
              onEditProfile={onEditProfile}
            />
          )}
        </section>

        {/* 6. ABOUT ME SECTION */}
        <section id="rb-about" className="scroll-mt-24">
          <h2 className="mb-8 text-3xl font-bold tracking-tight">About me</h2>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
            <figure
              className={`relative mx-auto aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-[24px] border sm:max-w-[320px] lg:max-w-[340px] ${lineBorder}`}
              style={{
                backgroundImage: isDark
                  ? "radial-gradient(circle at 1px 1px, rgba(103,171,255,0.22) 1px, transparent 1.5px), linear-gradient(180deg, rgba(14,23,46,0.5), #0e172e)"
                  : "radial-gradient(circle at 1px 1px, rgba(0,124,255,0.16) 1px, transparent 1.5px), linear-gradient(180deg, #ffffff, #eff6ff)",
                backgroundSize: "22px 22px, 100% 100%",
              }}
            >
              <i className={`pointer-events-none absolute left-3 top-3 z-10 h-3.5 w-3.5 border-l border-t ${strongBorder}`} />
              <i className={`pointer-events-none absolute right-3 top-3 z-10 h-3.5 w-3.5 border-r border-t ${strongBorder}`} />
              <i className={`pointer-events-none absolute bottom-3 left-3 z-10 h-3.5 w-3.5 border-b border-l ${strongBorder}`} />
              <i className={`pointer-events-none absolute bottom-3 right-3 z-10 h-3.5 w-3.5 border-b border-r ${strongBorder}`} />
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.fullName || "About portrait"}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className={`flex h-full items-center justify-center text-sm ${mutedText}`}>
                  {initials || "Portrait"}
                </div>
              )}
            </figure>

            <div className={`lg:border-l lg:pl-10 ${lineBorder}`}>
              <p className="text-3xl font-bold tracking-tight sm:text-4xl">
                I&apos;m{" "}
                <span className={blueSoft}>
                  {profile.fullName.trim() || "a JOBSIN-360 Member"}
                </span>
              </p>
              {profile.aboutExtended.trim() || profile.summary.trim() ? (
                <div className={`mt-5 space-y-4 text-base leading-relaxed ${mutedText}`}>
                  {(profile.aboutExtended.trim() || profile.summary)
                    .split("\n\n")
                    .map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                </div>
              ) : (
                <div className="mt-5">
                  <RoberthEmptyBox
                    label="About Me text is empty."
                    isDark={isDark}
                    onEditProfile={onEditProfile}
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 7. CONTACT SECTION */}
        <section id="rb-contact" className="scroll-mt-24 pb-12">
          <div className={`rounded-[24px] border p-6 sm:p-8 ${lineBorder} ${panelBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">
                  Let&apos;s get in touch
                </h2>
                <p className={`mt-2 text-base leading-relaxed ${mutedText}`}>
                  Interested in collaborating or hiring?{" "}
                  <span className={blueSoft}>Connect directly!</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenResume}
                className="cursor-pointer rounded-xl bg-[#007cff] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(0,124,255,0.75)] hover:bg-[#1a8bff]"
              >
                📄 View AI Resume
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {profile.phone.trim() && (
                <div
                  className={`flex items-center justify-between rounded-2xl border p-4 ${lineBorder}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-lg ${blueSoft}`}>📞</span>
                    <div>
                      <div className={`text-xs ${mutedText}`}>Phone</div>
                      <div className="text-sm font-semibold">
                        {profile.phone}
                      </div>
                    </div>
                  </div>
                  <span className={mutedText}>↗</span>
                </div>
              )}

              {profile.email.trim() && (
                <a
                  href={`mailto:${profile.email}`}
                  className={`flex items-center justify-between rounded-2xl border p-4 transition ${lineBorder} ${
                    isDark ? "hover:border-[#67abff]" : "hover:border-[#007cff]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`text-lg ${blueSoft}`}>✉</span>
                    <div className="min-w-0">
                      <div className={`text-xs ${mutedText}`}>Email</div>
                      <div className="truncate text-sm font-semibold">
                        {profile.email}
                      </div>
                    </div>
                  </div>
                  <span className={mutedText}>↗</span>
                </a>
              )}

              {profile.website.trim() && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-between rounded-2xl border p-4 transition ${lineBorder} ${
                    isDark ? "hover:border-[#67abff]" : "hover:border-[#007cff]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`text-lg ${blueSoft}`}>🌐</span>
                    <div className="min-w-0">
                      <div className={`text-xs ${mutedText}`}>Website</div>
                      <div className="truncate text-sm font-semibold">
                        {profile.website}
                      </div>
                    </div>
                  </div>
                  <span className={mutedText}>↗</span>
                </a>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Project Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProject(null);
          }}
        >
          <div
            className={`w-full max-w-xl rounded-[24px] border p-7 shadow-2xl ${lineBorder} ${
              isDark ? "bg-[#0e172e] text-[#e6edf7]" : "bg-white text-[#0f172a]"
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
                className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${lineBorder}`}
              >
                ✕
              </button>
            </div>
            <p className={`mt-4 text-sm leading-relaxed ${mutedText}`}>
              {selectedProject.description}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              {selectedProject.link && (
                <a
                  href={selectedProject.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#007cff] px-5 py-2 text-xs font-semibold text-white"
                >
                  Visit website ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className={`cursor-pointer rounded-full border px-5 py-2 text-xs font-semibold ${lineBorder}`}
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
