"use client";

import { DashboardShell } from "@/components/DashboardShell";
import { MyCoursesView } from "@/components/MyCoursesView";
import { PortfolioView } from "@/components/PortfolioView";
import { ProfileUpdateView } from "@/components/ProfileUpdateView";
import { SettingsView } from "@/components/SettingsView";
import { SAMPLE_PROFILE_DATA } from "@/lib/sample-profile";
import type { DemoAccount } from "@/types/auth";
import type {
  DashboardSection,
  PortfolioAddon,
  PortfolioTemplate,
  PortfolioTheme,
  ProfileData,
  ResumeTemplate,
} from "@/types/profile";
import { useState } from "react";

interface AuthenticatedDashboardProps {
  account: DemoAccount;
  onSignOut: () => void;
  onBackToLogin: () => void;
}

export function AuthenticatedDashboard({
  account,
  onSignOut,
  onBackToLogin,
}: AuthenticatedDashboardProps) {
  const [section, setSection] = useState<DashboardSection>("my-profile");
  const [profileStep, setProfileStep] = useState<1 | 2 | 3>(1);
  const [portfolioTemplate, setPortfolioTemplate] =
    useState<PortfolioTemplate>("lukas");
  const [portfolioTheme, setPortfolioTheme] = useState<PortfolioTheme>("dark");
  const [portfolioAddon, setPortfolioAddon] =
    useState<PortfolioAddon>("default");
  const [resumeTemplate, setResumeTemplate] =
    useState<ResumeTemplate>("classic");
  const [profileVisibility, setProfileVisibility] = useState<
    "Private" | "Public"
  >("Private");
  const [searchQuery, setSearchQuery] = useState("");
  const [credits, setCredits] = useState(120);

  // Initialize profile from account or sample profile data
  const [profile, setProfile] = useState<ProfileData>(() => ({
    ...SAMPLE_PROFILE_DATA,
    fullName:
      account.name && account.name !== "Demo User"
        ? account.name
        : SAMPLE_PROFILE_DATA.fullName,
    email: account.email || SAMPLE_PROFILE_DATA.email,
    location: account.location || SAMPLE_PROFILE_DATA.location,
  }));

  function openProfileUpdate(step: 1 | 2 | 3 = 1) {
    setProfileStep(step);
    setSection("update-profile");
  }

  return (
    <DashboardShell
      activeSection={section}
      profile={profile}
      searchQuery={searchQuery}
      credits={credits}
      profileVisibility={profileVisibility}
      portfolioAddon={portfolioAddon}
      portfolioTemplate={portfolioTemplate}
      portfolioTheme={portfolioTheme}
      onProfileVisibilityChange={setProfileVisibility}
      onPortfolioAddonChange={setPortfolioAddon}
      onSearchChange={setSearchQuery}
      onSelectSection={(next) => {
        if (next === "update-profile") {
          setProfileStep(1);
        }
        setSection(next);
      }}
      onBuyCredits={() => setCredits((c) => c + 100)}
      onSignOut={onSignOut}
    >
      {section === "my-profile" && (
        <PortfolioView
          profile={profile}
          template={portfolioTemplate}
          theme={portfolioTheme}
          addon={portfolioAddon}
          onTemplateChange={setPortfolioTemplate}
          onThemeChange={setPortfolioTheme}
          onAddonChange={setPortfolioAddon}
          onEditProfile={() => openProfileUpdate(1)}
          onOpenResume={() => openProfileUpdate(3)}
        />
      )}

      {section === "update-profile" && (
        <ProfileUpdateView
          key={profileStep}
          profile={profile}
          initialStep={profileStep}
          portfolioTemplate={portfolioTemplate}
          portfolioTheme={portfolioTheme}
          portfolioAddon={portfolioAddon}
          resumeTemplate={resumeTemplate}
          onResumeTemplateChange={setResumeTemplate}
          onTemplateChange={setPortfolioTemplate}
          onThemeChange={setPortfolioTheme}
          onAddonChange={setPortfolioAddon}
          onChange={setProfile}
          onOpenPortfolio={() => setSection("my-profile")}
        />
      )}

      {section === "settings" && (
        <SettingsView
          profile={profile}
          credits={credits}
          profileVisibility={profileVisibility}
          onProfileVisibilityChange={setProfileVisibility}
          onSelectSection={setSection}
          onSignOut={onSignOut}
        />
      )}

      {section === "my-courses" && (
        <MyCoursesView
          profile={profile}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
      )}

      {section !== "my-profile" &&
        section !== "update-profile" &&
        section !== "settings" &&
        section !== "my-courses" && (
        <div className="mx-auto max-w-5xl p-6">
          <div className="rounded-[20px] border border-[#dce6e3] bg-white p-7 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#176b5b]">
                  JOBSIN-360 Workspace
                </div>
                <h1 className="mt-1 text-2xl font-bold capitalize text-[#183638]">
                  {section.replace(/-/g, " ")}
                </h1>
                <p className="mt-1 text-sm text-[#657d7b]">
                  Signed in as <b>{profile.fullName || "Demo User"}</b> ·
                  Keeping the unified sidebar and top navbar across all views.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSection("my-profile")}
                  className="cursor-pointer rounded-[10px] bg-[#176b5b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115447]"
                >
                  Open My Profile Portfolio
                </button>
                <button
                  type="button"
                  onClick={() => openProfileUpdate(1)}
                  className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-4 py-2 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
                >
                  Update Your Profile
                </button>
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-4 py-2 text-sm font-semibold text-[#657d7b] hover:border-[#176b5b]"
                >
                  Login Screen
                </button>
              </div>
            </div>

            {searchQuery.trim() && (
              <div className="mt-4 rounded-xl bg-[#eaf5f1] px-4 py-2.5 text-sm text-[#183638]">
                Filtering workspace for: <b>{searchQuery}</b>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
