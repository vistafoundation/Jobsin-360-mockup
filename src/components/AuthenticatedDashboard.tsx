"use client";

import { DashboardShell } from "@/components/DashboardShell";
import { PortfolioView } from "@/components/PortfolioView";
import { ProfileUpdateView } from "@/components/ProfileUpdateView";
import { SAMPLE_PROFILE_DATA } from "@/lib/sample-profile";
import type { DemoAccount } from "@/types/auth";
import type {
  DashboardSection,
  PortfolioTemplate,
  PortfolioTheme,
  ProfileData,
} from "@/types/profile";
import { useState } from "react";
import { FindAJobPage } from "@/features/find-a-job";
import { HireTalentPage, openRecruitmentCredits, usePersonalRecruitmentCredits } from "@/features/hire-talent";

const FEATURE_SECTIONS: DashboardSection[] = [
  "my-profile",
  "update-profile",
  "find-a-job",
  "hire-talent",
];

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
  const [searchQuery, setSearchQuery] = useState("");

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

  // Per-user key for the Find a Job / Hire Talent feature's local storage.
  const accountKey = account.authkey || account.email || account.mobile || "guest";
  const credits = usePersonalRecruitmentCredits(accountKey);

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
      onSearchChange={setSearchQuery}
      onSelectSection={(next) => {
        if (next === "update-profile") {
          setProfileStep(1);
        }
        setSection(next);
      }}
      onManageCredits={() => {
        openRecruitmentCredits(accountKey);
        setSection("hire-talent");
      }}
      onSignOut={onSignOut}
    >
      {section === "my-profile" && (
        <PortfolioView
          profile={profile}
          template={portfolioTemplate}
          theme={portfolioTheme}
          onTemplateChange={setPortfolioTemplate}
          onThemeChange={setPortfolioTheme}
          onEditProfile={() => openProfileUpdate(1)}
          onOpenResume={() => openProfileUpdate(3)}
        />
      )}

      {section === "update-profile" && (
        <ProfileUpdateView
          key={profileStep}
          profile={profile}
          initialStep={profileStep}
          onChange={setProfile}
          onOpenPortfolio={() => setSection("my-profile")}
        />
      )}

      {section === "find-a-job" && (
        <FindAJobPage
          accountKey={accountKey}
          prefill={{
            fullName: account.name,
            email: account.email,
            phone: account.mobile
              ? `${account.country || "+91"} ${account.mobile}`
              : account.authkey?.startsWith("mobile:")
                ? account.authkey.slice("mobile:".length)
                : undefined,
            location: account.location || account.city,
          }}
        />
      )}

      {section === "hire-talent" && (
        <HireTalentPage
          accountKey={accountKey}
          onOpenFindJob={() => setSection("find-a-job")}
        />
      )}

      {!FEATURE_SECTIONS.includes(section) && (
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
