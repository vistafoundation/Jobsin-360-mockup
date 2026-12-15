"use client";

import React, { useEffect, useState } from "react";
import type { DashboardSection, ProfileData } from "@/types/profile";

export interface UserSettings {
  profileVisibility: "Private" | "Public";
  permitVerifiedMobileUnlock: boolean;
  discoverable: boolean;
  directContact: boolean;
  jobAlerts: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  autoplayNextLesson: boolean;
  language: string;
  videoQuality: string;
  appearance: string;
  textSize: string;
  reducedMotion: string;
  readReceipts: string;
  downloadNetwork: string;
  playbackSpeed: string;
  captions: string;
  careerVisibility: string;
  contactPermissions: string;
}

const DEFAULT_SETTINGS: UserSettings = {
  profileVisibility: "Private",
  permitVerifiedMobileUnlock: false,
  discoverable: true,
  directContact: false,
  jobAlerts: true,
  emailNotifications: true,
  pushNotifications: true,
  autoplayNextLesson: true,
  language: "English",
  videoQuality: "Auto",
  appearance: "System",
  textSize: "Default",
  reducedMotion: "Off",
  readReceipts: "On",
  downloadNetwork: "Wi-Fi only",
  playbackSpeed: "1x",
  captions: "Off",
  careerVisibility: "Discoverable",
  contactPermissions: "Mutual only",
};

interface AdditionalPrefConfig {
  key: keyof Pick<
    UserSettings,
    | "appearance"
    | "textSize"
    | "reducedMotion"
    | "readReceipts"
    | "downloadNetwork"
    | "playbackSpeed"
    | "captions"
    | "careerVisibility"
    | "contactPermissions"
  >;
  label: string;
  options: readonly string[];
}

const ADDITIONAL_PREFS: readonly AdditionalPrefConfig[] = [
  { key: "appearance", label: "Appearance", options: ["System", "Light", "Dark"] },
  { key: "textSize", label: "Text size", options: ["Default", "Large"] },
  { key: "reducedMotion", label: "Reduced motion", options: ["Off", "On"] },
  { key: "readReceipts", label: "Read receipts", options: ["On", "Off"] },
  {
    key: "downloadNetwork",
    label: "Download network",
    options: ["Wi-Fi only", "Any network"],
  },
  {
    key: "playbackSpeed",
    label: "Playback speed",
    options: ["1x", "1.25x", "1.5x"],
  },
  { key: "captions", label: "Captions", options: ["Off", "On"] },
  {
    key: "careerVisibility",
    label: "Career visibility",
    options: ["Discoverable", "Hidden"],
  },
  {
    key: "contactPermissions",
    label: "Contact permissions",
    options: ["Mutual only", "Direct allowed"],
  },
];

interface SettingsViewProps {
  profile: ProfileData;
  credits: number;
  profileVisibility?: "Private" | "Public";
  onProfileVisibilityChange?: (visibility: "Private" | "Public") => void;
  onSelectSection: (section: DashboardSection) => void;
  onSignOut: () => void;
}

/** Interactive Settings workspace matching the JOBSIN-360 settings specification. */
export function SettingsView({
  profile,
  credits,
  profileVisibility,
  onProfileVisibilityChange,
  onSelectSection,
  onSignOut,
}: SettingsViewProps) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const activeVisibility = profileVisibility ?? settings.profileVisibility;
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [draftVisibility, setDraftVisibility] = useState<"Private" | "Public">(
    activeVisibility
  );
  const [draftMobileUnlock, setDraftMobileUnlock] = useState(
    DEFAULT_SETTINGS.permitVerifiedMobileUnlock
  );
  const [modalInfo, setModalInfo] = useState<{
    title: string;
    body: string;
  } | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!modalInfo && !privacyModalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setModalInfo(null);
        setPrivacyModalOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalInfo, privacyModalOpen]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  }

  function openPrivacyModal() {
    setDraftVisibility(activeVisibility);
    setDraftMobileUnlock(settings.permitVerifiedMobileUnlock);
    setPrivacyModalOpen(true);
  }

  function savePrivacyModal() {
    setSettings((prev) => ({
      ...prev,
      profileVisibility: draftVisibility,
      permitVerifiedMobileUnlock: draftMobileUnlock,
    }));
    onProfileVisibilityChange?.(draftVisibility);
    setPrivacyModalOpen(false);
    showToast(`Profile visibility updated to ${draftVisibility}.`);
  }

  function updateSetting<K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K]
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    showToast("Setting updated.");
  }

  function exportDemoData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: {
        fullName: profile.fullName,
        designation: profile.designation,
        country: profile.country,
        state: profile.state,
        city: profile.city,
        pinCode: profile.pinCode,
        email: profile.email,
        phone: profile.phone,
        skills: profile.skills,
      },
      settings: { ...settings, profileVisibility: activeVisibility },
      credits,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jobsin360_demo_data.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Demo data exported (jobsin360_demo_data.json).");
  }

  const secondaryBtnClass =
    "cursor-pointer rounded-[10px] border border-[#dce6e3] bg-[#f4f7f6] px-4 py-2 text-xs font-bold text-[#183638] transition hover:border-[#176b5b] hover:bg-[#eaf5f1]";
  const selectClass =
    "rounded-[9px] border border-[#cbdad7] bg-white px-3 py-1.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none";

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#103438] px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Top Visibility Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#dce6e3] bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-[#183638]">
          <span>
            Profile visibility:{" "}
            <span
              className={
                activeVisibility === "Public"
                  ? "text-[#176b5b]"
                  : "text-[#475569]"
              }
            >
              {activeVisibility}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={openPrivacyModal}
          className={secondaryBtnClass}
        >
          Privacy settings
        </button>
      </div>

      {/* Page Heading */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#102a2e]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#657d7b]">
          Manage your JOBSIN-360 experience.
        </p>
      </div>

      {/* Card 1: Privacy & discovery */}
      <section className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-bold text-[#102a2e]">
          Privacy &amp; discovery
        </h2>
        <div className="mt-4 space-y-3 text-sm text-[#183638]">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={settings.discoverable}
              onChange={(e) => updateSetting("discoverable", e.target.checked)}
              className="h-4 w-4 accent-[#2563eb]"
            />
            <span>Allow verified recruiters to discover my profile</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={settings.directContact}
              onChange={(e) =>
                updateSetting("directContact", e.target.checked)
              }
              className="h-4 w-4 accent-[#2563eb]"
            />
            <span>
              Allow paid direct contact (otherwise mutual interest only)
            </span>
          </label>
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Blocked accounts",
                body: "No blocked accounts in this demo.",
              })
            }
            className={secondaryBtnClass}
          >
            Blocked accounts
          </button>
        </div>
      </section>

      {/* Card 2: Notifications */}
      <section className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-bold text-[#102a2e]">Notifications</h2>
        <div className="mt-4 space-y-3 text-sm text-[#183638]">
          {(
            [
              ["jobAlerts", "Job recommendations"],
              ["emailNotifications", "Email notifications"],
              ["pushNotifications", "Push notifications"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) => updateSetting(key, e.target.checked)}
                className="h-4 w-4 accent-[#2563eb]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Card 3: Learning preferences */}
      <section className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-bold text-[#102a2e]">
          Learning preferences
        </h2>
        <div className="mt-4 space-y-4 text-sm text-[#183638]">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={settings.autoplayNextLesson}
              onChange={(e) =>
                updateSetting("autoplayNextLesson", e.target.checked)
              }
              className="h-4 w-4 accent-[#2563eb]"
            />
            <span>Autoplay next lesson</span>
          </label>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2">
              <span className="text-[#475569]">Language</span>
              <select
                value={settings.language}
                onChange={(e) => updateSetting("language", e.target.value)}
                className={selectClass}
              >
                {["English", "Kannada", "Hindi", "Tamil"].map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="text-[#475569]">Video quality</span>
              <select
                value={settings.videoQuality}
                onChange={(e) => updateSetting("videoQuality", e.target.value)}
                className={selectClass}
              >
                {["Auto", "360p", "720p", "1080p"].map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Card 4: Account & security */}
      <section className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-bold text-[#102a2e]">
          Account &amp; security
        </h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Change password",
                body: "Production requires identity verification. No real password is collected here.",
              })
            }
            className={secondaryBtnClass}
          >
            Change password
          </button>
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Active devices",
                body: "Current browser · Active",
              })
            }
            className={secondaryBtnClass}
          >
            Manage devices
          </button>
          <button
            type="button"
            onClick={exportDemoData}
            className={secondaryBtnClass}
          >
            Export demo data
          </button>
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Account deletion",
                body: "Production deletion requires identity verification and account ownership checks.",
              })
            }
            className={secondaryBtnClass}
          >
            Request account deletion
          </button>
        </div>
      </section>

      {/* Card 5: Additional preferences */}
      <section className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-bold text-[#102a2e]">
          Additional preferences
        </h2>
        <div className="mt-4 space-y-3 text-sm">
          {ADDITIONAL_PREFS.map((pref) => (
            <label
              key={pref.key}
              className="flex flex-wrap items-center gap-2.5 text-[#475569]"
            >
              <span className="min-w-[140px]">{pref.label}</span>
              <select
                value={settings[pref.key]}
                onChange={(e) => updateSetting(pref.key, e.target.value)}
                className={selectClass}
              >
                {pref.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={exportDemoData}
            className={secondaryBtnClass}
          >
            Request / export local data
          </button>
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Delete account",
                body: "Production deletion requires identity verification, ownership transfer where applicable and retention checks. This demo does not delete your account.",
              })
            }
            className={secondaryBtnClass}
          >
            Delete account
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className={secondaryBtnClass}
          >
            Log out
          </button>
        </div>
      </section>

      {/* Card 6: Account, help & information */}
      <section className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-bold text-[#102a2e]">
          Account, help &amp; information
        </h2>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Legal & Information",
                body: "JOBSIN-360 workspace prototype. Privacy notices, terms of service, and compliance documentation are presented in production.",
              })
            }
            className={secondaryBtnClass}
          >
            Legal &amp; Information
          </button>
          <button
            type="button"
            onClick={() => onSelectSection("help-support")}
            className={secondaryBtnClass}
          >
            Help &amp; Support
          </button>
          <button
            type="button"
            onClick={() =>
              setModalInfo({
                title: "Subscriptions",
                body: `Current demo balance: ${credits} credits. No real billing or subscription transactions occur in this demo.`,
              })
            }
            className={secondaryBtnClass}
          >
            Subscriptions
          </button>
        </div>
      </section>

      {/* Profile Privacy Modal */}
      {privacyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Profile privacy"
          onClick={() => setPrivacyModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[20px] border border-[#dce6e3] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-xl font-bold text-[#102a2e]">
                Profile privacy
              </h3>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                className="cursor-pointer rounded-xl bg-[#f1f5f4] px-2.5 py-1.5 text-xs font-bold text-[#183638] hover:bg-[#e3ece9]"
                aria-label="Close profile privacy modal"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-sm text-[#475569]">
              Private profiles are not discoverable. Applications remain visible
              to the recipient.
            </p>

            <div className="mt-4 space-y-4">
              <label className="flex flex-wrap items-center gap-3 text-sm text-[#475569]">
                <span>Profile visibility</span>
                <select
                  value={draftVisibility}
                  onChange={(e) =>
                    setDraftVisibility(e.target.value as "Private" | "Public")
                  }
                  className={selectClass}
                >
                  <option value="Private">Private</option>
                  <option value="Public">Public</option>
                </select>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#183638]">
                <input
                  type="checkbox"
                  checked={draftMobileUnlock}
                  onChange={(e) => setDraftMobileUnlock(e.target.checked)}
                  className="h-4 w-4 accent-[#2563eb]"
                />
                <span>Permit verified mobile unlock</span>
              </label>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={savePrivacyModal}
                className={secondaryBtnClass}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Modal */}
      {modalInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={modalInfo.title}
          onClick={() => setModalInfo(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#dce6e3] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-bold text-[#102a2e]">
                {modalInfo.title}
              </h3>
              <button
                type="button"
                onClick={() => setModalInfo(null)}
                className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-[#657d7b] hover:bg-[#f4f7f6]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              {modalInfo.body}
            </p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setModalInfo(null)}
                className="cursor-pointer rounded-[10px] bg-[#176b5b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115447]"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
