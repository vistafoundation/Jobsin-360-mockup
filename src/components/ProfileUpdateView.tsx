"use client";

import {
    AiMiniResumePreview,
    AiResumePreview,
    RESUME_TEMPLATES,
    ResumeTemplateSelector,
} from "@/components/AiResumeTemplates";
import {
    DownloadIcon,
    EyeIcon,
    EyeOffIcon,
    ShareIcon,
} from "@/components/Icons";
import { PortfolioView } from "@/components/PortfolioView";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { VideoUploadModal } from "@/components/VideoUploadModal";
import {
    calculateProfileCompletion,
    EMPTY_PROFILE_DATA,
    formatDuration,
    SAMPLE_PROFILE_DATA,
} from "@/lib/sample-profile";
import type {
    PortfolioAddon,
    PortfolioTemplate,
    PortfolioTheme,
    ProfileData,
    ResumeTemplate,
    VideoEntry,
} from "@/types/profile";
import React, { useEffect, useRef, useState } from "react";

interface ProfileUpdateViewProps {
  profile: ProfileData;
  initialStep?: 1 | 2 | 3;
  portfolioTemplate?: PortfolioTemplate;
  portfolioTheme?: PortfolioTheme;
  portfolioAddon?: PortfolioAddon;
  resumeTemplate?: ResumeTemplate;
  onTemplateChange?: (template: PortfolioTemplate) => void;
  onThemeChange?: (theme: PortfolioTheme) => void;
  onAddonChange?: (addon: PortfolioAddon) => void;
  onResumeTemplateChange?: (template: ResumeTemplate) => void;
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

/** Reusable eye toggle button for hiding and showing a profile section's fields. */
function SectionEyeToggle({
  visible,
  onToggle,
  sectionLabel,
}: {
  visible: boolean;
  onToggle: () => void;
  sectionLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={visible ? `Hide ${sectionLabel}` : `Show ${sectionLabel}`}
      aria-label={visible ? `Hide ${sectionLabel}` : `Show ${sectionLabel}`}
      aria-expanded={visible}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbdad7] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#183638] transition hover:border-[#176b5b] hover:bg-[#f4faf8]"
    >
      {visible ? (
        <EyeIcon className="h-4 w-4 text-[#176b5b]" />
      ) : (
        <EyeOffIcon className="h-4 w-4 text-[#657d7b]" />
      )}
      <span>{visible ? "Hide" : "View"}</span>
    </button>
  );
}

export function ProfileUpdateView({
  profile,
  initialStep = 1,
  portfolioTemplate,
  portfolioTheme,
  portfolioAddon,
  resumeTemplate,
  onTemplateChange,
  onThemeChange,
  onAddonChange,
  onResumeTemplateChange,
  onChange,
  onOpenPortfolio,
}: ProfileUpdateViewProps) {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(initialStep);
  const [localTemplate, setLocalTemplate] =
    useState<PortfolioTemplate>("lukas");
  const [localTheme, setLocalTheme] = useState<PortfolioTheme>("dark");
  const [localAddon, setLocalAddon] = useState<PortfolioAddon>("default");
  const [localResumeTemplate, setLocalResumeTemplate] =
    useState<ResumeTemplate>("classic");
  const [portfolioPreviewOpen, setPortfolioPreviewOpen] = useState(false);
  const [showProfessionalProfile, setShowProfessionalProfile] = useState(true);
  const [showVideoShowcase, setShowVideoShowcase] = useState(true);
  const [showPortfolioSections, setShowPortfolioSections] = useState(true);
  const [showJobPreferences, setShowJobPreferences] = useState(true);
  const [skillInput, setSkillInput] = useState("");
  const [companyInput, setCompanyInput] = useState("");
  const [achievementInput, setAchievementInput] = useState("");
  const [newJourneyTitle, setNewJourneyTitle] = useState("");
  const [newJourneyOrg, setNewJourneyOrg] = useState("");
  const [newJourneyPeriod, setNewJourneyPeriod] = useState("");
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectSub, setNewProjectSub] = useState("");
  const [toast, setToast] = useState("");
  const [verifiedContact, setVerifiedContact] = useState<{
    mobile: string;
    email: string;
  }>({ mobile: "", email: "" });
  const [activeOtpModal, setActiveOtpModal] = useState<{
    channel: "mobile" | "email";
    sentOtp: string;
    digits: string[];
    error: string;
    resendCooldown: number;
  } | null>(null);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const activeTemplate = portfolioTemplate ?? localTemplate;
  const activeTheme = portfolioTheme ?? localTheme;
  const activeAddon = portfolioAddon ?? localAddon;
  const activeResumeTemplate = resumeTemplate ?? localResumeTemplate;
  const handleTemplateChange = onTemplateChange ?? setLocalTemplate;
  const handleThemeChange = onThemeChange ?? setLocalTheme;
  const handleAddonChange = onAddonChange ?? setLocalAddon;
  const handleResumeTemplateChange =
    onResumeTemplateChange ?? setLocalResumeTemplate;

  const professionalRef = useRef<HTMLDivElement | null>(null);
  const jobPrefsRef = useRef<HTMLDivElement | null>(null);
  const aiResumeRef = useRef<HTMLDivElement | null>(null);

  const [videoModalSlot, setVideoModalSlot] = useState<
    "primary" | "secondary1" | "secondary2" | null
  >(null);

  const { percent, isComplete } = calculateProfileCompletion(profile);

  useEffect(() => {
    if (!portfolioPreviewOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPortfolioPreviewOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [portfolioPreviewOpen]);

  useEffect(() => {
    if (!activeOtpModal || activeOtpModal.resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setActiveOtpModal((prev) =>
        prev && prev.resendCooldown > 0
          ? { ...prev, resendCooldown: prev.resendCooldown - 1 }
          : prev
      );
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [activeOtpModal]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  }

  const isMobileVerified =
    Boolean(profile.phone.trim()) &&
    verifiedContact.mobile === profile.phone.trim();
  const isEmailVerified =
    Boolean(profile.email.trim()) &&
    verifiedContact.email === profile.email.trim();

  function handleSendOtp(channel: "mobile" | "email") {
    const rawValue =
      channel === "mobile" ? profile.phone.trim() : profile.email.trim();
    const isValid =
      channel === "mobile"
        ? rawValue.replace(/\D/g, "").length >= 7
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawValue);

    if (!isValid) {
      showToast(
        channel === "mobile"
          ? "Please enter a valid mobile number first."
          : "Please enter a valid email address first."
      );
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setActiveOtpModal({
      channel,
      sentOtp: code,
      digits: ["", "", "", "", "", ""],
      error: "",
      resendCooldown: 30,
    });
    window.setTimeout(() => otpInputRefs.current[0]?.focus(), 40);
    showToast(
      `${channel === "mobile" ? "Mobile" : "Email"} OTP sent to ${rawValue}`
    );
  }

  function handleOtpDigitChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setActiveOtpModal((prev) => {
      if (!prev) return null;
      const nextDigits = [...prev.digits];
      nextDigits[index] = digit;
      return { ...prev, digits: nextDigits, error: "" };
    });
    if (digit && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !activeOtpModal?.digits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
    if (e.key === "Enter") {
      handleVerifyOtp();
    }
    if (e.key === "Escape") {
      setActiveOtpModal(null);
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const nextDigits = Array.from({ length: 6 }, (_, i) => pasted[i] ?? "");
    setActiveOtpModal((prev) =>
      prev ? { ...prev, digits: nextDigits, error: "" } : null
    );
    otpInputRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  function handleAutoFillDemoOtp() {
    setActiveOtpModal((prev) =>
      prev ? { ...prev, digits: prev.sentOtp.split(""), error: "" } : null
    );
  }

  function handleVerifyOtp() {
    if (!activeOtpModal) return;
    const entered = activeOtpModal.digits.join("");
    if (entered.length < 6) {
      setActiveOtpModal((prev) =>
        prev ? { ...prev, error: "Please enter all 6 digits." } : null
      );
      return;
    }
    if (entered !== activeOtpModal.sentOtp) {
      setActiveOtpModal((prev) =>
        prev ? { ...prev, error: "Incorrect OTP code. Please try again." } : null
      );
      return;
    }

    const { channel } = activeOtpModal;
    const targetValue =
      channel === "mobile" ? profile.phone.trim() : profile.email.trim();
    setVerifiedContact((prev) => ({ ...prev, [channel]: targetValue }));
    setActiveOtpModal(null);
    showToast(
      `${channel === "mobile" ? "Mobile number" : "Email address"} verified successfully!`
    );
  }

  function scrollToSection(step: 1 | 2 | 3) {
    setActiveStep(step);
    if (step === 1) setShowProfessionalProfile(true);
    if (step === 2) setShowJobPreferences(true);
    const target =
      step === 1
        ? professionalRef.current
        : step === 2
        ? jobPrefsRef.current
        : aiResumeRef.current;
    if (target) {
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 20);
    }
  }

  useEffect(() => {
    if (initialStep !== 1) {
      const target =
        initialStep === 2 ? jobPrefsRef.current : aiResumeRef.current;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [initialStep]);

  useEffect(() => {
    const sections: Array<[1 | 2 | 3, HTMLDivElement | null]> = [
      [1, professionalRef.current],
      [2, jobPrefsRef.current],
      [3, aiResumeRef.current],
    ];
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const match = sections.find(([, el]) => el === visible.target);
        if (match) {
          setActiveStep(match[0]);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    for (const [, el] of sections) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  function patch(fields: Partial<ProfileData>) {
    const next: ProfileData = { ...profile, ...fields };
    if (
      "country" in fields ||
      "state" in fields ||
      "city" in fields ||
      "pinCode" in fields
    ) {
      next.location =
        [next.city.trim(), next.state.trim(), next.country.trim()]
          .filter(Boolean)
          .join(", ") || next.pinCode.trim();
    }
    onChange(next);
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
    showToast("Resume downloaded.");
  }

  async function shareResume() {
    const shareText = [
      `${profile.fullName || "JOBSIN-360 Profile"} — ${profile.designation || "Professional"}`,
      [profile.location, profile.email, profile.phone]
        .filter(Boolean)
        .join(" | "),
      profile.summary ? `\nSummary: ${profile.summary}` : "",
      profile.skills.length > 0
        ? `\nSkills: ${profile.skills.join(", ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${profile.fullName || "My"} — AI Resume | JOBSIN-360`,
          text: shareText,
          url: window.location.href,
        });
        showToast("Resume shared.");
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(
          `${shareText}\n${window.location.href}`
        );
        showToast("Resume link and summary copied to clipboard.");
        return;
      } catch {
        // Clipboard permission denied
      }
    }

    showToast("Use Download Resume to save and share your resume file.");
  }

  return (
    <div className="mx-auto max-w-[1380px] p-4 sm:p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#103438] px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid grid-cols-1 items-start gap-x-3 gap-y-6 md:grid-cols-[44px_minmax(0,1fr)]">
          {/* MY PERSONAL INFORMATION (above My Professional Profile) */}
          <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-sm sm:p-7 md:col-start-2">
            <div className="mb-4 flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8f5ef] text-lg text-[#176b5b]">
                🪪
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#183638]">
                  My Personal Information
                </h2>
                <p className="text-xs text-[#657d7b]">
                  Your personal identity and contact details synced across your
                  profile and portfolio.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
              <div>
                <label
                  htmlFor="personalFullName"
                  className="mb-1 block text-xs font-bold text-[#183638]"
                >
                  Full Name <span className="text-[#c63636]">*</span>
                </label>
                <input
                  id="personalFullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={profile.fullName}
                  onChange={(e) => patch({ fullName: e.target.value })}
                  className="w-full rounded-[10px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:ring-2 focus:ring-[#176b5b]/15 focus:outline-none"
                />
              </div>

              {(
                [
                  {
                    channel: "mobile" as const,
                    id: "personalMobile",
                    label: "Mobile Number",
                    type: "tel",
                    placeholder: "+91 98XXXXXXXX",
                    value: profile.phone,
                    verified: isMobileVerified,
                    onValueChange: (val: string) => patch({ phone: val }),
                  },
                  {
                    channel: "email" as const,
                    id: "personalEmail",
                    label: "Email",
                    type: "email",
                    placeholder: "you@example.com",
                    value: profile.email,
                    verified: isEmailVerified,
                    onValueChange: (val: string) => patch({ email: val }),
                  },
                ] as const
              ).map((field) => (
                <div key={field.channel}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor={field.id}
                      className="block text-xs font-bold text-[#183638]"
                    >
                      {field.label}{" "}
                      <span className="font-semibold text-[#176b5b]">
                        (Optional)
                      </span>
                    </label>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        field.verified ? "text-[#13795b]" : "text-[#7a908d]"
                      }`}
                    >
                      {field.verified ? "OTP Verified" : "Unverified"}
                    </span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 rounded-[10px] border px-2 py-1.5 transition focus-within:ring-2 ${
                      field.verified
                        ? "border-[#84cbb2] bg-[#f3fbf7] focus-within:border-[#176b5b] focus-within:ring-[#176b5b]/15"
                        : "border-[#cbdad7] bg-white focus-within:border-[#176b5b] focus-within:ring-[#176b5b]/15"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        field.verified
                          ? "bg-[#daf3e7] text-[#116447]"
                          : "bg-[#f1f6f5] text-[#4c6966]"
                      }`}
                      aria-hidden="true"
                    >
                      {field.channel === "mobile" ? (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className="h-3.5 w-3.5"
                        >
                          <rect x="6" y="2" width="12" height="20" rx="2.5" />
                          <path d="M10.5 18h3" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className="h-3.5 w-3.5"
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2.5" />
                          <path d="m4 7 8 6 8-6" strokeLinecap="round" />
                        </svg>
                      )}
                    </span>

                    <input
                      id={field.id}
                      type={field.type}
                      placeholder={field.placeholder}
                      value={field.value}
                      onChange={(e) => field.onValueChange(e.target.value)}
                      className="min-w-0 flex-1 bg-transparent py-1 text-sm text-[#183638] placeholder:text-[#96aaa7] focus:outline-none"
                    />

                    {field.verified ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#a9dfc7] bg-[#dcf5ea] px-2 py-1 text-[11px] font-bold text-[#0f5c43]">
                        <svg
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          className="h-3.5 w-3.5"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.707-9.293a1 1 0 0 0-1.414-1.414L9 10.586 7.707 9.293a1 1 0 0 0-1.414 1.414l2 2a1 1 0 0 0 1.414 0l4-4Z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendOtp(field.channel)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-[#176b5b] to-[#1e8773] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:from-[#125649] hover:to-[#176b5b] active:scale-[0.98]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          className="h-3 w-3"
                        >
                          <path
                            d="M12 3 4 6.5v5.2c0 4.9 3.4 9.4 8 10.8 4.6-1.4 8-5.9 8-10.8V6.5L12 3Z"
                            strokeLinejoin="round"
                          />
                          <path
                            d="m9.5 12.2 1.8 1.8 3.6-3.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        Verify
                      </button>
                    )}
                  </div>

                  <p className="mt-1 text-[11px] text-[#6d8481]">
                    {field.verified
                      ? "Verified via OTP. Editing this field resets verification."
                      : `Verify with 6-digit ${
                          field.channel === "mobile" ? "Mobile" : "Email"
                        } OTP`}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* OUTSIDE VERTICAL 1 · 2 · 3 CIRCLE RAIL */}
          <nav
            aria-label="Profile sections"
            className="flex flex-row items-center justify-center md:col-start-1 md:row-start-2 md:sticky md:top-24 md:flex-col md:pt-2"
          >
            <div className="flex flex-row items-center gap-1.5 rounded-full border border-[#dce6e3] bg-white p-1.5 shadow-sm md:flex-col">
              {(
                [
                  [1, "Professional Details"],
                  [2, "Job Preferences"],
                  [3, "AI Resume"],
                ] as const
              ).map(([num, label], idx) => {
                const active = activeStep === num;
                return (
                  <React.Fragment key={num}>
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className="h-0.5 w-3 bg-[#dce6e3] md:h-4 md:w-0.5"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => scrollToSection(num)}
                      title={`${num}. ${label}`}
                      aria-label={`${num}. ${label}`}
                      aria-current={active ? "step" : undefined}
                      className={`group relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs font-bold transition ${
                        active
                          ? "bg-[#2563eb] text-white shadow-sm"
                          : "bg-[#eef3f2] text-[#475569] hover:bg-[#dce9e6] hover:text-[#183638]"
                      }`}
                    >
                      <span>{num}</span>
                      <span className="pointer-events-none absolute left-full z-20 ml-2.5 hidden whitespace-nowrap rounded-lg bg-[#103438] px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 md:block">
                        {num}. {label}
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </nav>

          {/* LEFT MAIN PROFILE FORM CARD (Image 2) */}
          <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-sm sm:p-7 md:col-start-2 md:row-start-2">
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

              <SectionEyeToggle
                visible={showProfessionalProfile}
                onToggle={() => setShowProfessionalProfile((v) => !v)}
                sectionLabel="My Professional Profile fields"
              />

              <button
                type="button"
                onClick={() => setPortfolioPreviewOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#176b5b] bg-white px-3.5 py-1 text-xs font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
              >
                <EyeIcon className="h-3.5 w-3.5" />
                <span>Preview Portfolio</span>
              </button>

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

          {/* ALL SECTIONS STACKED VERTICALLY */}
          <div className="mt-6 space-y-6">
              {/* Section 1 Card */}
              <div
                ref={professionalRef}
                id="section-professional-details"
                className="scroll-mt-24 rounded-2xl border border-[#dce6e3] p-5"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">💼</span>
                    <h2 className="text-lg font-bold text-[#1e3a5f]">
                      1. Professional Details
                    </h2>
                    <span className="rounded-full bg-[#fbeeee] px-2.5 py-0.5 text-[11px] font-bold text-[#c63636]">
                      (Mandatory)
                    </span>
                  </div>
                  <SectionEyeToggle
                    visible={showProfessionalProfile}
                    onToggle={() => setShowProfessionalProfile((v) => !v)}
                    sectionLabel="Professional Details fields"
                  />
                </div>

                {showProfessionalProfile ? (
                  <>

                <div className="space-y-4">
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

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {(
                      [
                        {
                          key: "country",
                          id: "pfCountry",
                          label: "Country",
                          placeholder: "e.g. India",
                        },
                        {
                          key: "state",
                          id: "pfState",
                          label: "State",
                          placeholder: "e.g. Karnataka",
                        },
                        {
                          key: "city",
                          id: "pfCity",
                          label: "City",
                          placeholder: "e.g. Bengaluru",
                        },
                        {
                          key: "pinCode",
                          id: "pfPinCode",
                          label: "PIN Code",
                          placeholder: "e.g. 560068",
                        },
                      ] as const
                    ).map((field) => (
                      <div key={field.key}>
                        <label
                          htmlFor={field.id}
                          className="mb-1 block text-xs font-bold text-[#183638]"
                        >
                          {field.label}{" "}
                          <span className="text-[#c63636]">*</span>
                        </label>
                        <input
                          id={field.id}
                          type="text"
                          placeholder={field.placeholder}
                          value={profile[field.key]}
                          onChange={(e) =>
                            patch({ [field.key]: e.target.value })
                          }
                          className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
                        />
                      </div>
                    ))}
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
                      Fresher / Experienced{" "}
                      <span className="text-[#c63636]">*</span>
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
                      Total Experience{" "}
                      <span className="font-semibold text-[#176b5b]">
                        (Optional)
                      </span>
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
                  </>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#cbdad7] bg-[#f8fbfa] px-4 py-3 text-xs text-[#657d7b]">
                    Professional Details fields are hidden. Click <b>View</b>{" "}
                    (eye icon) to show and edit them.
                  </p>
                )}
              </div>

              {/* Section 1B: VIDEO RESUMES (1 Primary max 3m + 2 Secondary max 5m) */}
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-[#1e3a5f]">
                        🎬 Video Resume &amp; Showcase
                      </h2>
                      <span className="rounded-full bg-[#fbeeee] px-2.5 py-0.5 text-[11px] font-bold text-[#c63636]">
                        (Primary + 1 Additional Video Mandatory)
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#657d7b]">
                      Upload <b>1 Primary Introduction Video</b> (3 mins max,{" "}
                      <span className="font-semibold text-[#c63636]">
                        mandatory
                      </span>
                      ) and at least <b>1 Additional Section Video</b> (5 mins
                      max each; 2nd video optional). Includes a sample guidance
                      video when uploading.
                    </p>
                  </div>
                  <SectionEyeToggle
                    visible={showVideoShowcase}
                    onToggle={() => setShowVideoShowcase((v) => !v)}
                    sectionLabel="Video Resume & Showcase fields"
                  />
                </div>

                {showVideoShowcase ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {/* Primary Video Slot */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#cbdad7] bg-[#f8fbfa] p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#176b5b] px-2 py-0.5 text-[10px] font-bold text-white">
                          PRIMARY · 3 MIN MAX *
                        </span>
                        <span className="text-[11px] font-bold text-[#c63636]">
                          Mandatory
                        </span>
                      </div>
                      {profile.primaryVideo && (
                        <div className="mt-1 text-[11px] font-semibold text-[#176b5b]">
                          Duration:{" "}
                          {formatDuration(profile.primaryVideo.durationSeconds)}
                        </div>
                      )}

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
                          No primary introduction video uploaded yet.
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
                    const hasAnyAdditional =
                      profile.secondaryVideos.some(Boolean);
                    return (
                      <div
                        key={slotKey}
                        className="flex flex-col justify-between rounded-xl border border-[#cbdad7] bg-[#f8fbfa] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded bg-[#1e3a5f] px-2 py-0.5 text-[10px] font-bold text-white">
                              ADDITIONAL #{idx + 1} · 5 MIN MAX
                              {idx === 0 ? " *" : ""}
                            </span>
                            {idx === 0 ? (
                              <span className="text-[11px] font-bold text-[#c63636]">
                                {hasAnyAdditional
                                  ? "Mandatory ✓"
                                  : "Mandatory (min. 1)"}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-[#176b5b]">
                                (Optional)
                              </span>
                            )}
                          </div>
                          {vid && (
                            <div className="mt-1 text-[11px] font-semibold text-[#176b5b]">
                              Duration: {formatDuration(vid.durationSeconds)}
                            </div>
                          )}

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
                              No additional video #{idx + 1} yet.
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
                ) : (
                  <p className="rounded-xl border border-dashed border-[#cbdad7] bg-[#f8fbfa] px-4 py-3 text-xs text-[#657d7b]">
                    Video Resume &amp; Showcase fields are hidden. Click{" "}
                    <b>View</b> (eye icon) to show and edit them.
                  </p>
                )}
              </div>

              {/* Section 1C: PORTFOLIO DETAILS (Contact, Extended Bio, Journey, Projects, Achievements) */}
              <div className="rounded-2xl border border-[#dce6e3] p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-[#1e3a5f]">
                        🌐 Portfolio Sections (Synced with My Profile)
                      </h2>
                      <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[11px] font-bold text-[#176b5b]">
                        (Optional)
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#657d7b]">
                      Update your contact links, About Me story,
                      Experience/Education journey, Projects, and Achievements.
                    </p>
                  </div>
                  <SectionEyeToggle
                    visible={showPortfolioSections}
                    onToggle={() => setShowPortfolioSections((v) => !v)}
                    sectionLabel="Portfolio Sections fields"
                  />
                </div>

                {showPortfolioSections ? (
                  <>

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
                  </>
                ) : (
                  <p className="mt-3 rounded-xl border border-dashed border-[#cbdad7] bg-[#f8fbfa] px-4 py-3 text-xs text-[#657d7b]">
                    Portfolio Sections fields are hidden. Click <b>View</b> (eye
                    icon) to show and edit them.
                  </p>
                )}
              </div>

              {/* Section 2: JOB PREFERENCES */}
              <div
                ref={jobPrefsRef}
                id="section-job-preferences"
                className="scroll-mt-24 rounded-2xl border border-[#dce6e3] p-5"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🎯</span>
                    <h2 className="text-lg font-bold text-[#1e3a5f]">
                      2. Job Preferences
                    </h2>
                    <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[11px] font-bold text-[#176b5b]">
                      (Optional)
                    </span>
                  </div>
                  <SectionEyeToggle
                    visible={showJobPreferences}
                    onToggle={() => setShowJobPreferences((v) => !v)}
                    sectionLabel="Job Preferences fields"
                  />
                </div>

                {showJobPreferences ? (
                  <>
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
                  </>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#cbdad7] bg-[#f8fbfa] px-4 py-3 text-xs text-[#657d7b]">
                    Job Preferences fields are hidden. Click <b>View</b> (eye
                    icon) to show and edit them.
                  </p>
                )}
              </div>

              {/* Section 3: AI RESUME */}
              <div
                ref={aiResumeRef}
                id="section-ai-resume"
                className="scroll-mt-24 rounded-2xl border border-[#dce6e3] bg-[#fafcfb] p-5 sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">✨</span>
                    <h2 className="text-lg font-bold text-[#1e3a5f]">
                      3. AI Resume
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={downloadResumeText}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#176b5b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115447]"
                    >
                      <DownloadIcon className="h-3.5 w-3.5" />
                      <span>Download Resume (.txt)</span>
                    </button>
                    <button
                      type="button"
                      onClick={shareResume}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbdad7] bg-white px-3.5 py-2 text-xs font-semibold text-[#183638] hover:border-[#176b5b]"
                    >
                      <ShareIcon className="h-3.5 w-3.5" />
                      <span>Share Resume</span>
                    </button>
                  </div>
                </div>

                <ResumeTemplateSelector
                  selected={activeResumeTemplate}
                  onSelect={handleResumeTemplateChange}
                />

                <AiResumePreview
                  profile={profile}
                  template={activeResumeTemplate}
                />
              </div>

              {/* Footer Action Bar */}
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
                    onClick={() => scrollToSection(1)}
                    className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-5 py-2.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
                  >
                    ↑ Back to Professional Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortfolioPreviewOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#176b5b] bg-white px-5 py-2.5 text-sm font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
                  >
                    <EyeIcon className="h-4 w-4" />
                    <span>Preview Portfolio</span>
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
          </div>
        </div>
        </div>

        {/* RIGHT COLUMN: YOUR AI RESUME SIDEBAR CARD (sticky on scroll) */}
        <aside className="space-y-4 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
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

            <div className="mt-3 flex flex-wrap gap-1.5">
              {RESUME_TEMPLATES.map((tpl) => {
                const selected = tpl.id === activeResumeTemplate;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleResumeTemplateChange(tpl.id)}
                    title={`${tpl.design} — Suitable for ${tpl.suitableFor}`}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      selected
                        ? "bg-[#176b5b] text-white"
                        : "border border-[#dce6e3] bg-[#f8fbfa] text-[#475569] hover:border-[#176b5b] hover:text-[#183638]"
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </div>

            {(() => {
              const currentMeta = RESUME_TEMPLATES.find(
                (t) => t.id === activeResumeTemplate
              );
              return currentMeta ? (
                <p className="mt-2 text-[11px] text-[#5c726f]">
                  <b className="text-[#183638]">{currentMeta.name}:</b>{" "}
                  {currentMeta.design} · {currentMeta.suitableFor}
                </p>
              ) : null;
            })()}

            {/* Live Mini Resume Card synced with selected template */}
            <AiMiniResumePreview
              profile={profile}
              template={activeResumeTemplate}
            />

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => scrollToSection(3)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#cbdad7] bg-white py-2.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
              >
                <EyeIcon className="h-4 w-4 text-[#176b5b]" />
                <span>Preview Resume</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={downloadResumeText}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#176b5b] px-3 py-2 text-xs font-semibold text-white hover:bg-[#115447]"
                >
                  <DownloadIcon className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={shareResume}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#cbdad7] bg-white px-3 py-2 text-xs font-semibold text-[#183638] hover:border-[#176b5b]"
                >
                  <ShareIcon className="h-3.5 w-3.5 text-[#176b5b]" />
                  <span>Share</span>
                </button>
              </div>
            </div>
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

      {/* Live Portfolio Preview Popup Modal */}
      {portfolioPreviewOpen && (
        <div
          className="fixed inset-0 z-[45] flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Live Portfolio Preview"
          onClick={() => setPortfolioPreviewOpen(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-[1320px] flex-col overflow-hidden rounded-[22px] border border-[#dce6e3] bg-[#eef3f2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce6e3] bg-white px-4 py-3 sm:px-6">
              <div>
                <h2 className="text-base font-bold text-[#183638] sm:text-lg">
                  Live Portfolio Preview
                </h2>
                <p className="text-xs text-[#657d7b]">
                  Previewing your live portfolio with current profile edits.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPortfolioPreviewOpen(false);
                    onOpenPortfolio();
                  }}
                  className="cursor-pointer rounded-lg bg-[#176b5b] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#115447]"
                >
                  Open Full Portfolio →
                </button>
                <button
                  type="button"
                  onClick={() => setPortfolioPreviewOpen(false)}
                  className="cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-2 text-xs font-semibold text-[#183638] hover:border-[#176b5b]"
                  aria-label="Close portfolio preview"
                >
                  ✕ Close
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <PortfolioView
                profile={profile}
                template={activeTemplate}
                theme={activeTheme}
                addon={activeAddon}
                onTemplateChange={handleTemplateChange}
                onThemeChange={handleThemeChange}
                onAddonChange={handleAddonChange}
                onEditProfile={() => setPortfolioPreviewOpen(false)}
                onOpenResume={() => {
                  setPortfolioPreviewOpen(false);
                  scrollToSection(3);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Attractive Mobile / Email OTP Verification Modal */}
      {activeOtpModal && (
        <div
          className="fixed inset-0 z-[50] flex items-center justify-center bg-[#0d2224]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={
            activeOtpModal.channel === "mobile"
              ? "Mobile OTP Verification"
              : "Email OTP Verification"
          }
          onClick={() => setActiveOtpModal(null)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-[24px] border border-[#d6e5e0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top decorative accent bar */}
            <div className="h-2 w-full bg-gradient-to-r from-[#135447] via-[#176b5b] to-[#2da58c]" />

            <button
              type="button"
              onClick={() => setActiveOtpModal(null)}
              aria-label="Close OTP verification"
              className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#dce6e3] bg-white text-sm text-[#566e6b] transition hover:border-[#176b5b] hover:text-[#183638]"
            >
              ✕
            </button>

            <div className="p-6 sm:p-7">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#cde5dc] bg-gradient-to-br from-[#eaf6f1] to-[#d6efe5] text-[#176b5b] shadow-xs">
                {activeOtpModal.channel === "mobile" ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-7 w-7"
                  >
                    <rect x="6" y="2" width="12" height="20" rx="2.5" />
                    <path d="M10.5 18h3" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-7 w-7"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path d="m4 7 8 6 8-6" strokeLinecap="round" />
                  </svg>
                )}
              </div>

              <div className="text-center">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf5f1] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#176b5b]">
                  {activeOtpModal.channel === "mobile"
                    ? "Mobile OTP Verification"
                    : "Email OTP Verification"}
                </span>
                <h3 className="mt-2 text-xl font-bold tracking-tight text-[#183638]">
                  Enter 6-Digit Verification Code
                </h3>
                <p className="mt-1.5 text-xs text-[#657d7b]">
                  We sent a one-time passcode to{" "}
                  <span className="inline-block rounded-md bg-[#f2f7f5] px-2 py-0.5 font-semibold text-[#183638]">
                    {activeOtpModal.channel === "mobile"
                      ? profile.phone.trim()
                      : profile.email.trim()}
                  </span>
                </p>
              </div>

              {/* Demo OTP Helper Pill */}
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-dashed border-[#a6d5c4] bg-[#f4fbf8] px-3.5 py-2 text-xs">
                <span className="text-[#35524f]">
                  Demo OTP:{" "}
                  <b className="font-mono text-sm tracking-widest text-[#176b5b]">
                    {activeOtpModal.sentOtp}
                  </b>
                </span>
                <button
                  type="button"
                  onClick={handleAutoFillDemoOtp}
                  className="cursor-pointer rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[#176b5b] ring-1 ring-[#b9dfd1] transition hover:bg-[#eaf5f1]"
                >
                  Auto-fill
                </button>
              </div>

              {/* 6-Digit OTP Input Boxes */}
              <div className="mt-5 flex justify-center gap-2 sm:gap-2.5">
                {activeOtpModal.digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpInputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={`OTP digit ${index + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    onPaste={handleOtpPaste}
                    className={`h-12 w-10 rounded-xl border-2 text-center text-lg font-bold transition focus:outline-none sm:w-12 ${
                      activeOtpModal.error
                        ? "border-[#e68a8a] bg-[#fff8f8] text-[#b42318] focus:border-[#c63636]"
                        : digit
                        ? "border-[#176b5b] bg-[#f3fbf7] text-[#183638]"
                        : "border-[#d2e0dd] bg-[#f9fbfa] text-[#183638] focus:border-[#176b5b] focus:bg-white focus:ring-2 focus:ring-[#176b5b]/15"
                    }`}
                  />
                ))}
              </div>

              {activeOtpModal.error && (
                <div className="mt-3 rounded-lg border border-[#f5c2c2] bg-[#fef2f2] px-3 py-2 text-center text-xs font-medium text-[#b42318]">
                  {activeOtpModal.error}
                </div>
              )}

              <button
                type="button"
                onClick={handleVerifyOtp}
                className="mt-5 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#176b5b] to-[#1f8a75] py-3 text-sm font-bold text-white shadow-md transition hover:from-[#125649] hover:to-[#176b5b] active:scale-[0.99]"
              >
                Verify & Confirm
              </button>

              <div className="mt-4 flex items-center justify-between text-xs text-[#657d7b]">
                {activeOtpModal.resendCooldown > 0 ? (
                  <span>
                    Resend code in{" "}
                    <b className="text-[#183638]">
                      {activeOtpModal.resendCooldown}s
                    </b>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp(activeOtpModal.channel)}
                    className="cursor-pointer font-bold text-[#176b5b] hover:underline"
                  >
                    Resend OTP
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveOtpModal(null)}
                  className="cursor-pointer font-semibold text-[#566e6b] hover:text-[#183638]"
                >
                  Change{" "}
                  {activeOtpModal.channel === "mobile" ? "Number" : "Email"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
