"use client";

import React from "react";
import type { ProfileData, ResumeTemplate } from "@/types/profile";

export interface ResumeTemplateMeta {
  id: ResumeTemplate;
  name: string;
  design: string;
  suitableFor: string;
  badgeClass: string;
}

export const RESUME_TEMPLATES: ResumeTemplateMeta[] = [
  {
    id: "classic",
    name: "Classic",
    design: "Single-column, ATS-friendly",
    suitableFor: "All professionals",
    badgeClass: "bg-[#eef3f2] text-[#183638]",
  },
  {
    id: "modern",
    name: "Modern",
    design: "Contemporary layout with subtle colours",
    suitableFor: "IT and corporate professionals",
    badgeClass: "bg-[#e8f5ef] text-[#176b5b]",
  },
  {
    id: "executive",
    name: "Executive",
    design: "Experience and leadership focused",
    suitableFor: "Managers and senior professionals",
    badgeClass: "bg-[#e8eef7] text-[#1e3a5f]",
  },
  {
    id: "minimal",
    name: "Minimal",
    design: "Clean, simple typography",
    suitableFor: "Freshers and students",
    badgeClass: "bg-[#f1f5f9] text-[#475569]",
  },
  {
    id: "creative",
    name: "Creative",
    design: "Visually expressive layout",
    suitableFor: "Designers and creative professionals",
    badgeClass: "bg-[#f1eeff] text-[#5b4df0]",
  },
];

interface ResumeDerived {
  name: string;
  role: string;
  contactLine: string;
  summaryText: string;
  initials: string;
  experienceLabel: string;
}

function deriveResumeData(profile: ProfileData): ResumeDerived {
  const name = profile.fullName.trim() || "Your Name";
  const role = profile.designation.trim() || "Role / Designation";
  const locationParts = [
    profile.city.trim(),
    profile.state.trim(),
    profile.country.trim(),
  ].filter(Boolean);
  const locationLabel =
    locationParts.join(", ") || profile.location.trim() || "";
  const contactLine =
    [locationLabel, profile.email.trim(), profile.phone.trim()]
      .filter(Boolean)
      .join(" · ") || "Add location and contact details";
  const summaryText =
    profile.summary.trim() ||
    profile.aboutExtended.trim() ||
    "No summary provided yet.";
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const experienceLabel = [
    profile.workExperienceType,
    profile.totalExperience,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    name,
    role,
    contactLine,
    summaryText,
    initials,
    experienceLabel,
  };
}

/** Selector cards for switching between the 5 AI Resume templates. */
export function ResumeTemplateSelector({
  selected,
  onSelect,
}: {
  selected: ResumeTemplate;
  onSelect: (template: ResumeTemplate) => void;
}) {
  return (
    <div className="mb-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#657d7b]">
          Choose AI Resume Template
        </span>
        <span className="text-[11px] text-[#657d7b]">
          Selected:{" "}
          <b className="text-[#183638]">
            {RESUME_TEMPLATES.find((t) => t.id === selected)?.name}
          </b>
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {RESUME_TEMPLATES.map((tpl) => {
          const isSelected = tpl.id === selected;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelect(tpl.id)}
              aria-pressed={isSelected}
              className={`flex cursor-pointer flex-col justify-between rounded-xl border p-3 text-left transition ${
                isSelected
                  ? "border-[#176b5b] bg-[#f1faf6] ring-1 ring-[#176b5b]"
                  : "border-[#dce6e3] bg-white hover:border-[#176b5b]/60"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-[#183638]">
                    {tpl.name}
                  </span>
                  {isSelected && (
                    <span className="rounded-full bg-[#176b5b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Active
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[#526967]">
                  {tpl.design}
                </p>
              </div>
              <span
                className={`mt-2 inline-block self-start rounded-md px-2 py-0.5 text-[10px] font-semibold ${tpl.badgeClass}`}
              >
                {tpl.suitableFor}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function JourneyList({
  profile,
  accentClass = "text-[#176b5b]",
}: {
  profile: ProfileData;
  accentClass?: string;
}) {
  if (profile.journey.length === 0) {
    return (
      <p className="mt-1 text-xs text-[#657d7b]">
        No experience entries added yet.
      </p>
    );
  }
  return (
    <ul className="mt-2 space-y-2.5">
      {profile.journey.map((j) => (
        <li key={j.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-bold text-[#183638]">
              {j.title}{" "}
              <span className={`font-medium ${accentClass}`}>
                · {j.organization}
              </span>
            </span>
            <span className="text-[11px] font-semibold text-[#657d7b]">
              {j.period}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#5c726f]">{j.description}</p>
        </li>
      ))}
    </ul>
  );
}

function ClassicResume({
  profile,
  data,
}: {
  profile: ProfileData;
  data: ResumeDerived;
}) {
  return (
    <div className="rounded-2xl border border-[#dce6e3] bg-white p-6 font-serif shadow-xs">
      <div className="border-b-2 border-[#183638] pb-3 text-center">
        <h3 className="text-2xl font-bold tracking-tight text-[#183638]">
          {data.name}
        </h3>
        <p className="mt-0.5 text-sm font-medium text-[#3b5250]">{data.role}</p>
        <p className="mt-1 font-sans text-xs text-[#5c726f]">
          {data.contactLine}
        </p>
      </div>

      <div className="mt-4 space-y-4 font-sans text-sm">
        <section>
          <h4 className="border-b border-[#d5e0dd] pb-1 text-xs font-bold uppercase tracking-wider text-[#183638]">
            Professional Summary
          </h4>
          <p className="mt-1.5 text-xs leading-relaxed text-[#2e4644]">
            {data.summaryText}
          </p>
        </section>

        <section>
          <h4 className="border-b border-[#d5e0dd] pb-1 text-xs font-bold uppercase tracking-wider text-[#183638]">
            Core Competencies &amp; Skills
          </h4>
          <p className="mt-1.5 text-xs text-[#2e4644]">
            {profile.skills.length > 0
              ? profile.skills.join(" • ")
              : "No skills added yet."}
          </p>
        </section>

        <section>
          <h4 className="border-b border-[#d5e0dd] pb-1 text-xs font-bold uppercase tracking-wider text-[#183638]">
            Experience &amp; Education
          </h4>
          <JourneyList profile={profile} accentClass="text-[#3b5250]" />
          {profile.qualification && (
            <p className="mt-2 text-xs text-[#2e4644]">
              <b>Highest Qualification:</b> {profile.qualification}
              {data.experienceLabel ? ` (${data.experienceLabel})` : ""}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function ModernResume({
  profile,
  data,
}: {
  profile: ProfileData;
  data: ResumeDerived;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#cfe0dc] bg-white shadow-xs">
      <div className="grid grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)]">
        <div className="border-b border-[#dce6e3] bg-[#f2f9f7] p-5 md:border-b-0 md:border-r">
          <div className="flex items-center gap-3 md:block">
            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={data.name}
                className="h-14 w-14 rounded-xl object-cover md:mb-3"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#176b5b] text-base font-bold text-white md:mb-3">
                {data.initials}
              </div>
            )}
            <div>
              <h3 className="text-lg font-bold text-[#183638]">{data.name}</h3>
              <p className="text-xs font-semibold text-[#176b5b]">{data.role}</p>
            </div>
          </div>

          <div className="mt-4 space-y-3 border-t border-[#d8e7e3] pt-3 text-xs">
            <div>
              <div className="font-bold uppercase tracking-wider text-[#176b5b]">
                Contact
              </div>
              <p className="mt-1 break-words text-[#526967]">
                {data.contactLine}
              </p>
            </div>

            {profile.qualification && (
              <div>
                <div className="font-bold uppercase tracking-wider text-[#176b5b]">
                  Education
                </div>
                <p className="mt-1 text-[#183638]">{profile.qualification}</p>
              </div>
            )}

            <div>
              <div className="font-bold uppercase tracking-wider text-[#176b5b]">
                Key Skills
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {profile.skills.length > 0 ? (
                  profile.skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#176b5b] ring-1 ring-[#cce2dc]"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-[#657d7b]">No skills added yet.</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5 text-sm">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#176b5b]">
              Profile Summary
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-[#2e4644]">
              {data.summaryText}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#176b5b]">
              Work Experience &amp; Milestones
            </h4>
            <JourneyList profile={profile} />
          </div>

          {profile.projects.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#176b5b]">
                Featured Projects
              </h4>
              <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {profile.projects.slice(0, 2).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-[#e3ece9] bg-[#fafcfb] p-2.5"
                  >
                    <div className="text-xs font-bold text-[#183638]">
                      {p.title}
                    </div>
                    <div className="text-[11px] text-[#5c726f]">{p.subtitle}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ExecutiveResume({
  profile,
  data,
}: {
  profile: ProfileData;
  data: ResumeDerived;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#cfd8e3] bg-white shadow-xs">
      <div className="bg-[#1e3a5f] px-6 py-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-2xl font-bold tracking-tight">{data.name}</h3>
            <p className="text-sm font-medium text-[#bae6fd]">{data.role}</p>
          </div>
          {data.experienceLabel && (
            <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold">
              {data.experienceLabel}
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-[#dbeafe]">{data.contactLine}</p>
      </div>

      <div className="space-y-4 p-6 text-sm">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#1e3a5f]">
            Executive Summary
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#2e4644]">
            {data.summaryText}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-[#1e3a5f]">
            Leadership &amp; Career Experience
          </h4>
          <JourneyList profile={profile} accentClass="text-[#1e3a5f]" />
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-[#e5ebf2] pt-3 sm:grid-cols-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#1e3a5f]">
              Strategic Skills
            </h4>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {profile.skills.length > 0 ? (
                profile.skills.map((s) => (
                  <span
                    key={s}
                    className="rounded bg-[#eef3f9] px-2 py-0.5 text-xs font-semibold text-[#1e3a5f]"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#657d7b]">
                  No skills added yet.
                </span>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#1e3a5f]">
              Education &amp; Achievements
            </h4>
            {profile.qualification && (
              <p className="mt-1 text-xs font-semibold text-[#183638]">
                {profile.qualification}
              </p>
            )}
            {profile.achievements.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[#526967]">
                {profile.achievements.slice(0, 3).map((a, idx) => (
                  <li key={`${a}-${idx}`}>{a}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MinimalResume({
  profile,
  data,
}: {
  profile: ProfileData;
  data: ResumeDerived;
}) {
  return (
    <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 sm:p-7">
      <div className="pb-4">
        <h3 className="text-2xl font-semibold tracking-tight text-[#0f172a]">
          {data.name}
        </h3>
        <p className="mt-0.5 text-sm text-[#475569]">{data.role}</p>
        <p className="mt-1.5 text-xs text-[#64748b]">{data.contactLine}</p>
      </div>

      <div className="space-y-5 border-t border-[#f1f5f9] pt-4 text-sm">
        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-widest text-[#64748b]">
            About
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#334155]">
            {data.summaryText}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-widest text-[#64748b]">
              Education
            </h4>
            <p className="mt-1 text-xs font-medium text-[#0f172a]">
              {profile.qualification || "Qualification not added"}
            </p>
            {data.experienceLabel && (
              <p className="mt-0.5 text-[11px] text-[#64748b]">
                {data.experienceLabel}
              </p>
            )}
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-widest text-[#64748b]">
              Skills
            </h4>
            <p className="mt-1 text-xs text-[#334155]">
              {profile.skills.length > 0
                ? profile.skills.join(", ")
                : "No skills added yet."}
            </p>
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-widest text-[#64748b]">
            Experience &amp; Academics
          </h4>
          <JourneyList profile={profile} accentClass="text-[#475569]" />
        </div>
      </div>
    </div>
  );
}

function CreativeResume({
  profile,
  data,
}: {
  profile: ProfileData;
  data: ResumeDerived;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#ddd6fe] bg-white shadow-xs">
      <div className="bg-gradient-to-r from-[#5b4df0] via-[#4f46e5] to-[#176b5b] p-6 text-white">
        <div className="flex flex-wrap items-center gap-4">
          {profile.photoDataUrl ? (
            <img
              src={profile.photoDataUrl}
              alt={data.name}
              className="h-16 w-16 rounded-2xl border-2 border-white/60 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-white/60 bg-white/15 text-lg font-extrabold">
              {data.initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-2xl font-extrabold tracking-tight">
              {data.name}
            </h3>
            <p className="text-sm font-medium text-[#e0e7ff]">{data.role}</p>
            <p className="mt-1 text-xs text-white/85">{data.contactLine}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-6 text-sm">
        <div className="rounded-xl bg-[#f7f5ff] p-3.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#5b4df0]">
            Creative Story
          </h4>
          <p className="mt-1 text-xs leading-relaxed text-[#2e2b59]">
            {data.summaryText}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#5b4df0]">
            Toolbox &amp; Skills
          </h4>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {profile.skills.length > 0 ? (
              profile.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-[#f1eeff] px-3 py-0.5 text-xs font-semibold text-[#5b4df0]"
                >
                  {s}
                </span>
              ))
            ) : (
              <span className="text-xs text-[#657d7b]">
                No skills added yet.
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5b4df0]">
              Experience &amp; Education
            </h4>
            <JourneyList profile={profile} accentClass="text-[#5b4df0]" />
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5b4df0]">
              Highlighted Projects
            </h4>
            {profile.projects.length > 0 ? (
              <div className="mt-2 space-y-2">
                {profile.projects.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#e9e5ff] bg-[#fcfbff] p-2.5"
                  >
                    <div className="text-xs font-bold text-[#183638]">
                      {p.title}
                    </div>
                    <p className="text-[11px] text-[#5c726f]">{p.subtitle}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-[#657d7b]">
                No projects added yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Renders the live AI resume using the selected template layout. */
export function AiResumePreview({
  profile,
  template,
}: {
  profile: ProfileData;
  template: ResumeTemplate;
}) {
  const data = deriveResumeData(profile);

  switch (template) {
    case "classic":
      return <ClassicResume profile={profile} data={data} />;
    case "modern":
      return <ModernResume profile={profile} data={data} />;
    case "executive":
      return <ExecutiveResume profile={profile} data={data} />;
    case "minimal":
      return <MinimalResume profile={profile} data={data} />;
    case "creative":
      return <CreativeResume profile={profile} data={data} />;
  }
}

function MiniMetaGrid({
  profile,
  headingClass,
}: {
  profile: ProfileData;
  headingClass: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 border-t border-[#e5eeeb] pt-2.5 text-[11px]">
      <div>
        <div className={`font-bold ${headingClass}`}>Experience</div>
        <div className="truncate text-[#657d7b]">
          {profile.totalExperience || "Not set"}
        </div>
      </div>
      <div>
        <div className={`font-bold ${headingClass}`}>Education</div>
        <div className="truncate text-[#657d7b]">
          {profile.qualification || "Not set"}
        </div>
      </div>
    </div>
  );
}

/** Compact live resume preview for the right sidebar card across all 5 templates. */
export function AiMiniResumePreview({
  profile,
  template,
}: {
  profile: ProfileData;
  template: ResumeTemplate;
}) {
  const data = deriveResumeData(profile);
  const skills = profile.skills.slice(0, 5);
  const locationText = profile.location || "Location";
  const emailText = profile.email || "you@example.com";

  if (template === "classic") {
    return (
      <div className="mt-4 rounded-2xl border border-[#dce6e3] bg-white p-4 font-serif shadow-xs">
        <div className="border-b-2 border-[#183638] pb-2.5 text-center">
          <div className="truncate text-base font-bold text-[#183638]">
            {data.name}
          </div>
          <div className="truncate text-xs font-medium text-[#3b5250]">
            {data.role}
          </div>
          <div className="mt-1 truncate font-sans text-[10px] text-[#5c726f]">
            {locationText} · {emailText}
          </div>
        </div>

        <div className="mt-3 space-y-2.5 font-sans">
          <div>
            <div className="border-b border-[#d5e0dd] pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#183638]">
              Professional Summary
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-[#2e4644]">
              {data.summaryText}
            </p>
          </div>
          <div>
            <div className="border-b border-[#d5e0dd] pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#183638]">
              Skills
            </div>
            <p className="mt-1 text-[11px] text-[#2e4644]">
              {skills.length > 0 ? skills.join(" • ") : "No skills listed"}
            </p>
          </div>
          <MiniMetaGrid profile={profile} headingClass="text-[#183638]" />
        </div>
      </div>
    );
  }

  if (template === "executive") {
    return (
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#cfd8e3] bg-white shadow-xs">
        <div className="bg-[#1e3a5f] p-3.5 text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{data.name}</div>
              <div className="truncate text-[11px] font-medium text-[#bae6fd]">
                {data.role}
              </div>
            </div>
            {data.experienceLabel && (
              <span className="shrink-0 rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[9px] font-semibold">
                {profile.totalExperience || data.experienceLabel}
              </span>
            )}
          </div>
          <div className="mt-1.5 truncate text-[10px] text-[#dbeafe]">
            {locationText} · {emailText}
          </div>
        </div>

        <div className="space-y-3 p-3.5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#1e3a5f]">
              Executive Summary
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-[#2e4644]">
              {data.summaryText}
            </p>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#1e3a5f]">
              Strategic Skills
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {skills.length > 0 ? (
                skills.map((s) => (
                  <span
                    key={s}
                    className="rounded bg-[#eef3f9] px-1.5 py-0.5 text-[10px] font-semibold text-[#1e3a5f]"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-[#8ca09d]">
                  No skills listed
                </span>
              )}
            </div>
          </div>
          <MiniMetaGrid profile={profile} headingClass="text-[#1e3a5f]" />
        </div>
      </div>
    );
  }

  if (template === "minimal") {
    return (
      <div className="mt-4 rounded-2xl border border-[#e2e8f0] bg-white p-4">
        <div className="border-b border-[#f1f5f9] pb-2.5">
          <div className="truncate text-base font-semibold tracking-tight text-[#0f172a]">
            {data.name}
          </div>
          <div className="truncate text-xs text-[#475569]">{data.role}</div>
          <div className="mt-1 truncate text-[10px] text-[#64748b]">
            {locationText} · {emailText}
          </div>
        </div>

        <div className="mt-3 space-y-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#64748b]">
              About
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-[#334155]">
              {data.summaryText}
            </p>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#64748b]">
              Skills
            </div>
            <p className="mt-1 text-[11px] text-[#334155]">
              {skills.length > 0 ? skills.join(", ") : "No skills listed"}
            </p>
          </div>
          <MiniMetaGrid profile={profile} headingClass="text-[#0f172a]" />
        </div>
      </div>
    );
  }

  if (template === "creative") {
    return (
      <div className="mt-4 overflow-hidden rounded-2xl border border-[#ddd6fe] bg-white shadow-xs">
        <div className="bg-gradient-to-r from-[#5b4df0] via-[#4f46e5] to-[#176b5b] p-3.5 text-white">
          <div className="flex items-center gap-2.5">
            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={data.name}
                className="h-12 w-12 shrink-0 rounded-xl border border-white/60 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/60 bg-white/15 text-sm font-extrabold">
                {data.initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold">{data.name}</div>
              <div className="truncate text-[11px] font-medium text-[#e0e7ff]">
                {data.role}
              </div>
              <div className="mt-0.5 truncate text-[10px] text-white/80">
                {locationText} · {emailText}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 p-3.5">
          <div className="rounded-xl bg-[#f7f5ff] p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#5b4df0]">
              Creative Story
            </div>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-[#2e2b59]">
              {data.summaryText}
            </p>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#5b4df0]">
              Toolbox &amp; Skills
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {skills.length > 0 ? (
                skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-[#f1eeff] px-2 py-0.5 text-[10px] font-semibold text-[#5b4df0]"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-[#8ca09d]">
                  No skills listed
                </span>
              )}
            </div>
          </div>
          <MiniMetaGrid profile={profile} headingClass="text-[#5b4df0]" />
        </div>
      </div>
    );
  }

  // Modern template (default contemporary card with mint header & teal chips)
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-[#cfe0dc] bg-white shadow-xs">
      <div className="flex items-center gap-3 border-b border-[#dce6e3] bg-[#f2f9f7] p-3.5">
        {profile.photoDataUrl ? (
          <img
            src={profile.photoDataUrl}
            alt={data.name}
            className="h-12 w-12 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#176b5b] text-sm font-bold text-white">
            {data.initials}
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate font-bold text-[#183638]">{data.name}</div>
          <div className="truncate text-xs font-semibold text-[#176b5b]">
            {data.role}
          </div>
          <div className="mt-0.5 truncate text-[10px] text-[#526967]">
            {locationText} · {emailText}
          </div>
        </div>
      </div>

      <div className="space-y-2.5 p-3.5">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#176b5b]">
            Profile Summary
          </div>
          <p className="mt-1 line-clamp-2 text-[11px] text-[#2e4644]">
            {data.summaryText}
          </p>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#176b5b]">
            Key Skills
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {skills.length > 0 ? (
              skills.map((s) => (
                <span
                  key={s}
                  className="rounded-md bg-[#f2f9f7] px-1.5 py-0.5 text-[10px] font-semibold text-[#176b5b] ring-1 ring-[#cce2dc]"
                >
                  {s}
                </span>
              ))
            ) : (
              <span className="text-[11px] text-[#8ca09d]">
                No skills listed
              </span>
            )}
          </div>
        </div>
        <MiniMetaGrid profile={profile} headingClass="text-[#176b5b]" />
      </div>
    </div>
  );
}
