"use client";

import React, { useState } from "react";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { VideoUploadModal } from "@/components/VideoUploadModal";
import {
  calculateProfileCompletion,
  EMPTY_PROFILE_DATA,
  formatDuration,
  SAMPLE_PROFILE_DATA,
} from "@/lib/sample-profile";
import type { ProfileData, VideoEntry } from "@/types/profile";

interface ProfileUpdateViewProps {
  profile: ProfileData;
  initialStep?: 1 | 2 | 3;
  onChange: (updated: ProfileData) => void;
  onOpenPortfolio: () => void;
}

const QUALIFICATIONS = [
  "High School / Diploma",
  "B.Sc / B.A / B.Com",
  "B.E / B.Tech",
  "M.Sc / M.A / MBA",
  "M.Tech Computer Science",
  "B.Ed / M.Ed",
  "Ph.D / Doctorate",
];

const EXPERIENCE_RANGES = [
  "0–1 years",
  "1–3 years",
  "3–5 years",
  "6–8 years",
  "9+ years",
];

const INDUSTRIES = [
  "Technology & EdTech",
  "Education & Training",
  "Finance & Accounting",
  "Marketing & Media",
  "Healthcare",
  "Operations & Management",
];

export function ProfileUpdateView({
  profile,
  initialStep = 1,
  onChange,
  onOpenPortfolio,
}: ProfileUpdateViewProps) {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(initialStep);
  const [skillInput, setSkillInput] = useState("");
  const [companyInput, setCompanyInput] = useState("");
  const [achievementInput, setAchievementInput] = useState("");
  const [newJourneyTitle, setNewJourneyTitle] = useState("");
  const [newJourneyOrg, setNewJourneyOrg] = useState("");
  const [newJourneyPeriod, setNewJourneyPeriod] = useState("");
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectSub, setNewProjectSub] = useState("");
  const [toast, setToast] = useState("");

  const [videoModalSlot, setVideoModalSlot] = useState<
    "primary" | "secondary1" | "secondary2" | null
  >(null);

  const { percent, isComplete } = calculateProfileCompletion(profile);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  }

  function patch(fields: Partial<ProfileData>) {
    onChange({ ...profile, ...fields });
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Please choose an image smaller than 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        patch({ photoDataUrl: reader.result });
        showToast("Profile photo updated.");
      }
    };
    reader.readAsDataURL(file);
  }

  function addSkill() {
    const val = skillInput.trim();
    if (!val) return;
    if (!profile.skills.includes(val)) {
      patch({ skills: [...profile.skills, val] });
    }
    setSkillInput("");
  }

  function removeSkill(skill: string) {
    patch({ skills: profile.skills.filter((s) => s !== skill) });
  }

  function addCompany() {
    const val = companyInput.trim();
    if (!val) return;
    if (!profile.companies.includes(val)) {
      patch({ companies: [...profile.companies, val] });
    }
    setCompanyInput("");
  }

  function addAchievement() {
    const val = achievementInput.trim();
    if (!val) return;
    patch({ achievements: [...profile.achievements, val] });
    setAchievementInput("");
  }

  function addJourneyEntry() {
    if (!newJourneyTitle.trim()) return;
    patch({
      journey: [
        {
          id: `j-${Date.now()}`,
          period: newJourneyPeriod.trim() || "2026",
          title: newJourneyTitle.trim(),
          organization: newJourneyOrg.trim() || "Independent",
          description: "Added from Profile Updation.",
          active: false,
        },
        ...profile.journey,
      ],
    });
    setNewJourneyTitle("");
    setNewJourneyOrg("");
    setNewJourneyPeriod("");
  }

  function addProjectEntry() {
    if (!newProjectTitle.trim()) return;
    patch({
      projects: [
        ...profile.projects,
        {
          id: `p-${Date.now()}`,
          title: newProjectTitle.trim(),
          subtitle: newProjectSub.trim() || "Featured portfolio project",
          description:
            "Added from Profile Updation. Automatically synced to your live portfolio.",
          tags: profile.skills.slice(0, 3),
        },
      ],
    });
    setNewProjectTitle("");
    setNewProjectSub("");
  }

  function handleSaveVideo(video: VideoEntry) {
    if (video.slot === "primary") {
      patch({ primaryVideo: video });
      showToast("Primary video saved (max 3 mins).");
    } else if (video.slot === "secondary1") {
      patch({
        secondaryVideos: [video, profile.secondaryVideos[1]],
      });
      showToast("Secondary video #1 saved (max 5 mins).");
    } else {
      patch({
        secondaryVideos: [profile.secondaryVideos[0], video],
      });
      showToast("Secondary video #2 saved (max 5 mins).");
    }
  }

  function downloadResumeText() {
    const lines = [
      profile.fullName || "Unnamed Profile",
      profile.designation,
      `${profile.location} | ${profile.email} | ${profile.phone}`,
      "",
      "PROFESSIONAL SUMMARY",
      profile.summary || profile.aboutExtended || "Not provided",
      "",
      "SKILLS",
      profile.skills.join(", ") || "Not provided",
      "",
      "EXPERIENCE & EDUCATION",
      ...profile.journey.map(
        (j) => `- ${j.period}: ${j.title} at ${j.organization} (${j.description})`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(profile.fullName || "JOBSIN360").replace(/\s+/g, "_")}_Resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const initials = (profile.fullName || "U")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto max-w-[1340px] p-4 sm:p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#103438] px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* LEFT MAIN PROFILE FORM CARD (Image 2) */}
        <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-sm sm:p-7">
          {/* Header Row */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d5dfc] to-[#5344d8] text-xl text-white">
                👤
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#183638]">
                  My Professional Profile
                </h1>
                <p className="text-sm text-[#657d7b]">
                  Complete your profile, create an AI resume and sync your live
                  portfolio.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                  isComplete
                    ? "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]"
                    : "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]"
                }`}
              >
                <span>●</span>
                <span>
                  Profile: {isComplete ? `Complete (${percent}%)` : `Incomplete (${percent}%)`}
                </span>
              </span>

              <button
                type="button"
                onClick={onOpenPortfolio}
                className="cursor-pointer rounded-full bg-[#176b5b] px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#115447]"
              >
                View Portfolio →
              </button>
            </div>
          </div>

          {/* Demo Helper Bar: Clear All vs Restore Sample */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3.5 py-2 text-xs">
            <span className="text-[#566e6b]">
              Any edits here immediately update your <b>My Profile</b>{" "}
              portfolio. Clearing fields renders empty states.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onChange(EMPTY_PROFILE_DATA);
                  showToast("All fields cleared — portfolio now shows empty state.");
                }}
                className="cursor-pointer rounded-lg border border-[#e6bcbc] bg-white px-2.5 py-1 font-semibold text-[#a52b2b] hover:bg-[#fbeeee]"
              >
                Clear All (Test Empty)
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(SAMPLE_PROFILE_DATA);
                  showToast("Sample profile & videos restored.");
                }}
                className="cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-2.5 py-1 font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
              >
                Load Sample Data
              </button>
            </div>
          </div>

          {/* 3-Step Stepper (Image 2) */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-b border-[#e5eeeb] pb-5 sm:gap-8">
            {(
              [
                [1, "Professional Details"],
                [2, "Job Preferences"],
                [3, "AI Resume"],
              ] as const
            ).map(([num, label]) => {
              const active = activeStep === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setActiveStep(num)}
                  className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${
                      active
                        ? "bg-[#2563eb] text-white"
                        : "bg-[#d5dde4] text-[#475569]"
                    }`}
                  >
                    {num}
                  </span>
                  <span
                    className={
                      active ? "text-[#2563eb]" : "text-[#64748b]"
                    }
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* STEP 1: PROFESSIONAL DETAILS + VIDEO RESUME + PORTFOLIO SECTIONS */}
          {activeStep === 1 && (
            <div className="mt-6 space-y-6">
              {/* Section 1 Card */}
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <div className="mb-4 flex items-center gap-2">
                  <span className="text-lg">💼</span>
                  <h2 className="text-lg font-bold text-[#1e3a5f]">
                    1. Professional Details
                  </h2>
                  <span className="rounded-full bg-[#fbeeee] px-2.5 py-0.5 text-[11px] font-bold text-[#c63636]">
                    (Mandatory)
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pfFullName"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      Full Name <span className="text-[#c63636]">*</span>
                    </label>
                    <input
                      id="pfFullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={profile.fullName}
                      onChange={(e) => patch({ fullName: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pfLocation"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      PIN Code or Location{" "}
                      <span className="text-[#c63636]">*</span>
                    </label>
                    <input
                      id="pfLocation"
                      type="text"
                      placeholder="Enter PIN code or location (e.g. 560068, Bengaluru)"
                      value={profile.location}
                      onChange={(e) => patch({ location: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    />
                  </div>
                </div>

                <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#183638]">
                  <input
                    type="checkbox"
                    checked={profile.isAdultConfirmed}
                    onChange={(e) =>
                      patch({ isAdultConfirmed: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#2563eb]"
                  />
                  <span>
                    I confirm that I am 18 years of age or older.{" "}
                    <span className="text-[#c63636]">*</span>
                  </span>
                </label>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pfDesignation"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      What do you currently do? (Designation / Role){" "}
                      <span className="text-[#c63636]">*</span>
                    </label>
                    <input
                      id="pfDesignation"
                      type="text"
                      placeholder="e.g. Software Engineer, Teacher, Freelancer"
                      value={profile.designation}
                      onChange={(e) => patch({ designation: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pfQualification"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      Highest Educational Qualification{" "}
                      <span className="text-[#c63636]">*</span>
                    </label>
                    <select
                      id="pfQualification"
                      value={profile.qualification}
                      onChange={(e) => patch({ qualification: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    >
                      <option value="">Select qualification</option>
                      {QUALIFICATIONS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-[#183638]">
                      Work Experience <span className="text-[#c63636]">*</span>
                    </span>
                    <div className="flex flex-wrap gap-4 pt-1.5 text-sm">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="workExp"
                          checked={profile.workExperienceType === "Fresher"}
                          onChange={() =>
                            patch({
                              workExperienceType: "Fresher",
                              totalExperience: "0–1 years",
                              yearsCount: 0,
                            })
                          }
                          className="accent-[#2563eb]"
                        />
                        <span>Fresher (No work experience)</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="workExp"
                          checked={profile.workExperienceType === "Experienced"}
                          onChange={() =>
                            patch({ workExperienceType: "Experienced" })
                          }
                          className="accent-[#2563eb]"
                        />
                        <span>Experienced</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="pfTotalExp"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      Total Experience <span className="text-[#c63636]">*</span>
                    </label>
                    <select
                      id="pfTotalExp"
                      value={profile.totalExperience}
                      onChange={(e) => {
                        const val = e.target.value;
                        const yrs = parseInt(val, 10);
                        patch({
                          totalExperience: val,
                          yearsCount: Number.isNaN(yrs) ? 0 : yrs,
                        });
                      }}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    >
                      <option value="">Select experience</option>
                      {EXPERIENCE_RANGES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pfCompany"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      Current / Previous Company{" "}
                      <span className="font-semibold text-[#176b5b]">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="pfCompany"
                      type="text"
                      placeholder="Enter company or organization name"
                      value={profile.currentCompany}
                      onChange={(e) => patch({ currentCompany: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pfSkillInput"
                      className="mb-1 block text-xs font-bold text-[#183638]"
                    >
                      Key Skills / Expertise{" "}
                      <span className="text-[#c63636]">*</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5 rounded-[9px] border border-[#cbdad7] bg-white p-2">
                      {profile.skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 rounded-md border border-[#cbdad7] bg-[#f4f8f7] px-2 py-0.5 text-xs font-semibold text-[#183638]"
                        >
                          <span>{skill}</span>
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            className="cursor-pointer text-[#657d7b] hover:text-[#a52b2b]"
                            aria-label={`Remove ${skill}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      <input
                        id="pfSkillInput"
                        type="text"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Add skill + Enter"
                        className="min-w-[110px] flex-1 border-0 bg-transparent px-1 py-0.5 text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Professional Summary + Profile Photo */}
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="md:col-span-7">
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="pfSummary"
                        className="text-xs font-bold text-[#183638]"
                      >
                        Professional Summary{" "}
                        <span className="font-semibold text-[#176b5b]">
                          (Optional)
                        </span>
                      </label>
                      <span className="text-[11px] text-[#657d7b]">
                        {profile.summary.length} / 300
                      </span>
                    </div>
                    <textarea
                      id="pfSummary"
                      maxLength={300}
                      rows={4}
                      placeholder="A short summary about your professional background, skills and interests..."
                      value={profile.summary}
                      onChange={(e) => patch({ summary: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-5">
                    <span className="mb-1 block text-xs font-bold text-[#183638]">
                      Profile Photo{" "}
                      <span className="font-semibold text-[#176b5b]">
                        (Optional)
                      </span>
                    </span>
                    <label className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed border-[#cbd5e1] bg-[#f8fafc] p-3 text-center transition hover:border-[#176b5b]">
                      {profile.photoDataUrl ? (
                        <img
                          src={profile.photoDataUrl}
                          alt="Uploaded preview"
                          className="mb-1.5 h-14 w-14 rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-2xl">📷</span>
                      )}
                      <span className="text-xs font-bold text-[#183638]">
                        {profile.photoDataUrl ? "Change Photo" : "Upload Photo"}
                      </span>
                      <span className="text-[11px] text-[#657d7b]">
                        JPG, PNG (Max 5 MB)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {profile.photoDataUrl && (
                      <button
                        type="button"
                        onClick={() => patch({ photoDataUrl: "" })}
                        className="mt-1 cursor-pointer text-[11px] font-semibold text-[#a52b2b] hover:underline"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 1B: VIDEO RESUMES (1 Primary max 3m + 2 Secondary max 5m) */}
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-[#1e3a5f]">
                      🎬 Video Resume &amp; Showcase
                    </h2>
                    <p className="text-xs text-[#657d7b]">
                      Upload <b>1 Primary video</b> (3 mins max) and up to{" "}
                      <b>2 Secondary videos</b> (5 mins max each). Includes a
                      sample guidance video when uploading.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {/* Primary Video Slot */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#cbdad7] bg-[#f8fbfa] p-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-[#176b5b] px-2 py-0.5 text-[10px] font-bold text-white">
                          PRIMARY · 3 MIN MAX
                        </span>
                        {profile.primaryVideo && (
                          <span className="text-[11px] font-semibold text-[#176b5b]">
                            {formatDuration(profile.primaryVideo.durationSeconds)}
                          </span>
                        )}
                      </div>

                      {profile.primaryVideo ? (
                        <div className="mt-3 space-y-2">
                          {profile.primaryVideo.objectUrl ? (
                            <video
                              src={profile.primaryVideo.objectUrl}
                              controls
                              className="aspect-video w-full rounded-lg bg-black object-contain"
                            />
                          ) : (
                            <SampleVideoPlayer
                              variant="primary"
                              title={profile.primaryVideo.title}
                              totalSeconds={25}
                              compact
                            />
                          )}
                          <div className="text-xs font-bold text-[#183638]">
                            {profile.primaryVideo.title}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 rounded-lg border border-dashed border-[#cbd5e1] bg-white p-5 text-center text-xs text-[#657d7b]">
                          No primary video uploaded yet.
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setVideoModalSlot("primary")}
                        className="flex-1 cursor-pointer rounded-lg bg-[#176b5b] px-3 py-2 text-xs font-semibold text-white hover:bg-[#115447]"
                      >
                        {profile.primaryVideo
                          ? "Replace Primary"
                          : "+ Upload Primary"}
                      </button>
                      {profile.primaryVideo && (
                        <button
                          type="button"
                          onClick={() => patch({ primaryVideo: null })}
                          className="cursor-pointer rounded-lg border border-[#e6bcbc] bg-white px-2.5 py-2 text-xs font-semibold text-[#a52b2b]"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Secondary Video Slots 1 & 2 */}
                  {([0, 1] as const).map((idx) => {
                    const slotKey = idx === 0 ? "secondary1" : "secondary2";
                    const vid = profile.secondaryVideos[idx];
                    return (
                      <div
                        key={slotKey}
                        className="flex flex-col justify-between rounded-xl border border-[#cbdad7] bg-[#f8fbfa] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="rounded bg-[#1e3a5f] px-2 py-0.5 text-[10px] font-bold text-white">
                              SECONDARY #{idx + 1} · 5 MIN MAX
                            </span>
                            {vid && (
                              <span className="text-[11px] font-semibold text-[#176b5b]">
                                {formatDuration(vid.durationSeconds)}
                              </span>
                            )}
                          </div>

                          {vid ? (
                            <div className="mt-3 space-y-2">
                              {vid.objectUrl ? (
                                <video
                                  src={vid.objectUrl}
                                  controls
                                  className="aspect-video w-full rounded-lg bg-black object-contain"
                                />
                              ) : (
                                <SampleVideoPlayer
                                  variant={slotKey}
                                  title={vid.title}
                                  totalSeconds={20}
                                  compact
                                />
                              )}
                              <div className="text-xs font-bold text-[#183638]">
                                {vid.title}
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 rounded-lg border border-dashed border-[#cbd5e1] bg-white p-5 text-center text-xs text-[#657d7b]">
                              No secondary video #{idx + 1} yet.
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setVideoModalSlot(slotKey)}
                            className="flex-1 cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-2 text-xs font-semibold text-[#183638] hover:border-[#176b5b]"
                          >
                            {vid ? "Replace Video" : `+ Upload Video #${idx + 1}`}
                          </button>
                          {vid && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextSec: [
                                  VideoEntry | null,
                                  VideoEntry | null,
                                ] = [...profile.secondaryVideos] as [
                                  VideoEntry | null,
                                  VideoEntry | null,
                                ];
                                nextSec[idx] = null;
                                patch({ secondaryVideos: nextSec });
                              }}
                              className="cursor-pointer rounded-lg border border-[#e6bcbc] bg-white px-2.5 py-2 text-xs font-semibold text-[#a52b2b]"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 1C: PORTFOLIO DETAILS (Contact, Extended Bio, Journey, Projects, Achievements) */}
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <h2 className="text-lg font-bold text-[#1e3a5f]">
                  🌐 Portfolio Sections (Synced with My Profile)
                </h2>
                <p className="mt-0.5 text-xs text-[#657d7b]">
                  Update your contact links, About Me story, Experience/Education
                  journey, Projects, and Achievements.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold">Email</label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => patch({ email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">Phone</label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => patch({ phone: e.target.value })}
                      placeholder="+91 98XXXXXXXX"
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">Website</label>
                    <input
                      type="url"
                      value={profile.website}
                      onChange={(e) => patch({ website: e.target.value })}
                      placeholder="https://yoursite.com"
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">GitHub URL</label>
                    <input
                      type="url"
                      value={profile.github}
                      onChange={(e) => patch({ github: e.target.value })}
                      placeholder="https://github.com/username"
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">LinkedIn URL</label>
                    <input
                      type="url"
                      value={profile.linkedin}
                      onChange={(e) => patch({ linkedin: e.target.value })}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="mb-1 block text-xs font-bold">
                    About Me (Extended Story)
                  </label>
                  <textarea
                    rows={3}
                    value={profile.aboutExtended}
                    onChange={(e) => patch({ aboutExtended: e.target.value })}
                    placeholder="Write your longer background story for your portfolio About section..."
                    className="w-full rounded-[9px] border border-[#cbdad7] p-3 text-sm"
                  />
                </div>

                {/* Quick Journey & Projects & Achievements Builders */}
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Journey Builder */}
                  <div className="rounded-xl border border-[#e3ece9] bg-[#f8fbfa] p-3.5">
                    <div className="mb-2 text-xs font-bold text-[#183638]">
                      My Journey ({profile.journey.length})
                    </div>
                    <div className="space-y-1.5">
                      {profile.journey.map((j) => (
                        <div
                          key={j.id}
                          className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-xs"
                        >
                          <span className="truncate">
                            <b>{j.period}</b> · {j.title}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                journey: profile.journey.filter(
                                  (x) => x.id !== j.id
                                ),
                              })
                            }
                            className="ml-2 cursor-pointer text-[#a52b2b]"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        placeholder="Period"
                        value={newJourneyPeriod}
                        onChange={(e) => setNewJourneyPeriod(e.target.value)}
                        className="rounded-lg border border-[#cbdad7] bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Role / Degree"
                        value={newJourneyTitle}
                        onChange={(e) => setNewJourneyTitle(e.target.value)}
                        className="rounded-lg border border-[#cbdad7] bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Organization"
                        value={newJourneyOrg}
                        onChange={(e) => setNewJourneyOrg(e.target.value)}
                        className="rounded-lg border border-[#cbdad7] bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={addJourneyEntry}
                      className="mt-2 cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-1 text-xs font-semibold text-[#176b5b] hover:border-[#176b5b]"
                    >
                      + Add Journey Milestone
                    </button>
                  </div>

                  {/* Projects Builder */}
                  <div className="rounded-xl border border-[#e3ece9] bg-[#f8fbfa] p-3.5">
                    <div className="mb-2 text-xs font-bold text-[#183638]">
                      My Projects ({profile.projects.length})
                    </div>
                    <div className="space-y-1.5">
                      {profile.projects.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-xs"
                        >
                          <span className="truncate font-medium">{p.title}</span>
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                projects: profile.projects.filter(
                                  (x) => x.id !== p.id
                                ),
                              })
                            }
                            className="ml-2 cursor-pointer text-[#a52b2b]"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        placeholder="Project title"
                        value={newProjectTitle}
                        onChange={(e) => setNewProjectTitle(e.target.value)}
                        className="rounded-lg border border-[#cbdad7] bg-white px-2 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Short subtitle"
                        value={newProjectSub}
                        onChange={(e) => setNewProjectSub(e.target.value)}
                        className="rounded-lg border border-[#cbdad7] bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={addProjectEntry}
                      className="mt-2 cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-1 text-xs font-semibold text-[#176b5b] hover:border-[#176b5b]"
                    >
                      + Add Project
                    </button>
                  </div>
                </div>

                {/* Companies & Achievements */}
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-[#e3ece9] bg-[#f8fbfa] p-3.5">
                    <div className="mb-2 text-xs font-bold">
                      Organizations Worked With ({profile.companies.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.companies.map((c, idx) => (
                        <span
                          key={`${c}-${idx}`}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium"
                        >
                          {c}
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                companies: profile.companies.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="cursor-pointer text-[#a52b2b]"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Add organization"
                        value={companyInput}
                        onChange={(e) => setCompanyInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCompany();
                          }
                        }}
                        className="flex-1 rounded-lg border border-[#cbdad7] bg-white px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addCompany}
                        className="cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-1 text-xs font-semibold text-[#176b5b]"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e3ece9] bg-[#f8fbfa] p-3.5">
                    <div className="mb-2 text-xs font-bold">
                      Achievements ({profile.achievements.length})
                    </div>
                    <div className="space-y-1">
                      {profile.achievements.map((a, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded bg-white px-2 py-1 text-xs"
                        >
                          <span className="truncate">{a}</span>
                          <button
                            type="button"
                            onClick={() =>
                              patch({
                                achievements: profile.achievements.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="ml-2 cursor-pointer text-[#a52b2b]"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Add achievement"
                        value={achievementInput}
                        onChange={(e) => setAchievementInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addAchievement();
                          }
                        }}
                        className="flex-1 rounded-lg border border-[#cbdad7] bg-white px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addAchievement}
                        className="cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-1 text-xs font-semibold text-[#176b5b]"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2 Preview inside Step 1 (matching Image 2 layout) */}
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <div className="mb-4 flex items-center gap-2">
                  <span className="text-lg">🎯</span>
                  <h2 className="text-lg font-bold text-[#1e3a5f]">
                    2. Job Preferences
                  </h2>
                  <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[11px] font-bold text-[#176b5b]">
                    (Optional)
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      What job are you looking for?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Teacher, Video Editor, Engineer"
                      value={profile.desiredRole}
                      onChange={(e) => patch({ desiredRole: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Preferred Industry
                    </label>
                    <select
                      value={profile.preferredIndustry}
                      onChange={(e) =>
                        patch({ preferredIndustry: e.target.value })
                      }
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    >
                      <option value="">Select industry</option>
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Preferred Location
                    </label>
                    <input
                      type="text"
                      placeholder="Select or enter location"
                      value={profile.preferredLocation}
                      onChange={(e) =>
                        patch({ preferredLocation: e.target.value })
                      }
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold">Job Type</label>
                    <select
                      value={profile.jobType}
                      onChange={(e) => patch({ jobType: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    >
                      <option>Full-time</option>
                      <option>Part-time</option>
                      <option>Contract</option>
                      <option>Freelance</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">Work Mode</label>
                    <select
                      value={profile.workMode}
                      onChange={(e) => patch({ workMode: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    >
                      <option>Onsite / Remote / Hybrid</option>
                      <option>Remote</option>
                      <option>Hybrid</option>
                      <option>Onsite</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Expected Salary
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ₹30,000 per month"
                      value={profile.expectedSalary}
                      onChange={(e) => patch({ expectedSalary: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Availability
                    </label>
                    <input
                      type="text"
                      placeholder="Notice period"
                      value={profile.availability}
                      onChange={(e) => patch({ availability: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Footer Action Bar matching Image 2 */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => showToast("Profile draft saved locally.")}
                  className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-5 py-2.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
                >
                  Save as Draft
                </button>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenPortfolio}
                    className="cursor-pointer rounded-[10px] border border-[#176b5b] bg-white px-5 py-2.5 text-sm font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
                  >
                    View Live Portfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className="cursor-pointer rounded-[10px] bg-[#0f4c42] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0b3831]"
                  >
                    ✨ Generate AI Resume &amp; Continue &gt;
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 FOCUS VIEW */}
          {activeStep === 2 && (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <h2 className="text-lg font-bold text-[#1e3a5f]">
                  2. Job Preferences
                </h2>
                <p className="mt-1 text-xs text-[#657d7b]">
                  Fine-tune the roles, compensation, and work modes you want
                  matched on JOBSIN-360.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Target Role
                    </label>
                    <input
                      type="text"
                      value={profile.desiredRole}
                      onChange={(e) => patch({ desiredRole: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Preferred Industry
                    </label>
                    <select
                      value={profile.preferredIndustry}
                      onChange={(e) =>
                        patch({ preferredIndustry: e.target.value })
                      }
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2.5 text-sm"
                    >
                      <option value="">Select industry</option>
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Preferred Location
                    </label>
                    <input
                      type="text"
                      value={profile.preferredLocation}
                      onChange={(e) =>
                        patch({ preferredLocation: e.target.value })
                      }
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">
                      Expected Salary
                    </label>
                    <input
                      type="text"
                      value={profile.expectedSalary}
                      onChange={(e) => patch({ expectedSalary: e.target.value })}
                      className="w-full rounded-[9px] border border-[#cbdad7] px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-5 py-2.5 text-sm font-semibold"
                >
                  ← Back to Details
                </button>
                <button
                  type="button"
                  onClick={() => setActiveStep(3)}
                  className="cursor-pointer rounded-[10px] bg-[#0f4c42] px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Continue to AI Resume →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: FULL AI RESUME VIEW */}
          {activeStep === 3 && (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl border border-[#dce6e3] bg-[#fafcfb] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#dce6e3] pb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-[#183638]">
                      {profile.fullName || "Your Name"}
                    </h2>
                    <p className="text-sm font-medium text-[#176b5b]">
                      {profile.designation || "Role / Designation"}
                    </p>
                    <p className="mt-1 text-xs text-[#657d7b]">
                      {[profile.location, profile.email, profile.phone]
                        .filter(Boolean)
                        .join(" · ") || "Add location and contact details"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadResumeText}
                    className="cursor-pointer rounded-lg bg-[#176b5b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115447]"
                  >
                    ⬇ Download Resume (.txt)
                  </button>
                </div>

                <div className="mt-4 space-y-4 text-sm">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#657d7b]">
                      Professional Summary
                    </h3>
                    <p className="mt-1 text-[#183638]">
                      {profile.summary ||
                        profile.aboutExtended ||
                        "No summary provided yet."}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#657d7b]">
                      Key Skills
                    </h3>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {profile.skills.length > 0 ? (
                        profile.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-xs font-semibold text-[#176b5b]"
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
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#657d7b]">
                      Experience &amp; Education
                    </h3>
                    {profile.journey.length > 0 ? (
                      <ul className="mt-2 space-y-2">
                        {profile.journey.map((j) => (
                          <li key={j.id}>
                            <b>{j.title}</b> · {j.organization} ({j.period})
                            <p className="text-xs text-[#657d7b]">
                              {j.description}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-xs text-[#657d7b]">
                        No experience entries added yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setActiveStep(1)}
                  className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-5 py-2.5 text-sm font-semibold"
                >
                  ← Edit Details
                </button>
                <button
                  type="button"
                  onClick={onOpenPortfolio}
                  className="cursor-pointer rounded-[10px] bg-[#176b5b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115447]"
                >
                  Open Live Portfolio →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: YOUR AI RESUME SIDEBAR CARD (matching Image 2) */}
        <aside className="space-y-4">
          <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-sm">
            <div className="flex items-start gap-2.5">
              <span className="text-xl">✨</span>
              <div>
                <h2 className="text-lg font-bold text-[#1e3a5f]">
                  Your AI Resume
                </h2>
                <p className="text-xs text-[#657d7b]">
                  We will create a professional, ATS-friendly resume using your
                  profile details.
                </p>
              </div>
            </div>

            {/* Live Mini Resume Card */}
            <div className="mt-4 rounded-2xl border border-[#dce6e3] bg-[#fafcfb] p-4">
              <div className="flex items-center gap-3">
                {profile.photoDataUrl ? (
                  <img
                    src={profile.photoDataUrl}
                    alt={profile.fullName || "Avatar"}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#d6ebe5] text-base font-bold text-[#103438]">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate font-bold text-[#183638]">
                    {profile.fullName || "Your Full Name"}
                  </div>
                  <div className="truncate text-xs font-medium text-[#176b5b]">
                    {profile.designation || "Designation / Role"}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[#657d7b]">
                    {profile.location || "Location"}
                  </div>
                  <div className="truncate text-[11px] text-[#657d7b]">
                    {profile.email || "you@example.com"}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-3 border-t border-[#e5eeeb] pt-3">
                <div>
                  <div className="text-xs font-bold text-[#1e3a5f]">
                    Professional Summary
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#5c726f]">
                    {profile.summary || "Add summary in step 1..."}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-bold text-[#1e3a5f]">Skills</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {profile.skills.length > 0 ? (
                      profile.skills.slice(0, 5).map((s) => (
                        <span
                          key={s}
                          className="rounded bg-[#e8f5ef] px-1.5 py-0.5 text-[10px] font-semibold text-[#176b5b]"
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

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <div className="font-bold text-[#1e3a5f]">Experience</div>
                    <div className="truncate text-[#657d7b]">
                      {profile.totalExperience || "Not set"}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-[#1e3a5f]">Education</div>
                    <div className="truncate text-[#657d7b]">
                      {profile.qualification || "Not set"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveStep(3)}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#cbdad7] bg-white py-2.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
            >
              <span>👁</span>
              <span>Preview Resume</span>
            </button>
          </div>

          <div className="rounded-[20px] border border-[#cde6db] bg-[#f1faf5] p-4 text-xs text-[#183638]">
            <ul className="space-y-2 font-medium">
              <li className="flex items-center gap-2">
                <span className="text-[#176b5b]">✓</span>
                <span>Auto-generate a professional resume</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#176b5b]">✓</span>
                <span>Edit and customize as needed</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#176b5b]">✓</span>
                <span>Use it to apply for jobs with one click</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Video Upload Modal with Sample Guidance Video */}
      {videoModalSlot && (
        <VideoUploadModal
          open={Boolean(videoModalSlot)}
          slot={videoModalSlot}
          existingVideo={
            videoModalSlot === "primary"
              ? profile.primaryVideo
              : videoModalSlot === "secondary1"
              ? profile.secondaryVideos[0]
              : profile.secondaryVideos[1]
          }
          onClose={() => setVideoModalSlot(null)}
          onSave={handleSaveVideo}
        />
      )}
    </div>
  );
}
