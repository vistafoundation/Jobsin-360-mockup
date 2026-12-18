"use client";

import { DashboardShell } from "@/components/DashboardShell";
import { MyCoursesView } from "@/components/MyCoursesView";
import { PortfolioView } from "@/components/PortfolioView";
import { ProfileUpdateView } from "@/components/ProfileUpdateView";
import { SettingsView } from "@/components/SettingsView";
import { FindAJobPage } from "@/features/find-a-job";
import { HireTalentPage, openHireTalentTab, openRecruitmentCredits, useRecruitmentCreditSummary } from "@/features/hire-talent";
import { getProfileSnapshot, subscribeProfile } from "@/features/find-a-job";
import { updateCareer } from "@/features/find-a-job/jobs/services/careerStore";
import type { FindJobTab } from "@/features/find-a-job/jobs/types";
import type { HubTab } from "@/features/hire-talent/types";
import { InboxView } from "@/features/inbox";
import { NotificationsView, noticeScope, useRecruitmentNoticeSync, type NoticeContext } from "@/features/notifications";
import { loadMyProfile, saveMyProfile, savedProfilePrefill, withFindJobEdits, type StoredProfile } from "@/features/profile-sync";
import { OrganizationExitDialog } from "@/features/organization/OrganizationExitDialog";
import Organization from "@/features/organization/Organization";
import { companies, exitOrganization, organizationExitAction, pendingInvitations, readRecords, workspaceIdentity } from "@/features/organization/model";
import { CREATE_ORGANIZATION_PANEL, OrganizationMenu } from "@/features/organization/OrganizationMenu";
import { WorkspaceSidebar } from "@/features/organization/WorkspaceSidebar";
import { noticesChanged, readNotices, type Notice } from "@/features/organization/notifications";
import orgStyles from "@/features/organization/organization.module.css";
import { notifyWorkspace, watchWorkspace, workspaceTools } from "@/features/organization/workspace-data";
import { getActiveSessionAccount } from "@/lib/demo-auth";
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
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const FEATURE_SECTIONS: DashboardSection[] = [
  "my-profile",
  "update-profile",
  "find-a-job",
  "hire-talent",
];

interface AuthenticatedDashboardProps {
  initialOrganization?: string;
  initialPanel?: string;
  initialTab?: string;
  account: DemoAccount;
  onSignOut: () => void;
  onBackToLogin: () => void;
}

export function AuthenticatedDashboard({
  initialOrganization, initialPanel, initialTab, account,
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

  // Per-user key for the Find a Job / Hire Talent feature's local storage.
  const accountKey = account.authkey || account.email || account.mobile || "guest";
  const router = useRouter();

  // My Profile: saved per account (survives reload) and shared with Find a Job / Hire Talent.
  const [storedProfile, setStoredProfile] = useState<StoredProfile>(() => loadMyProfile(accountKey) ?? {
    savedAt: "",
    profile: {
      ...SAMPLE_PROFILE_DATA,
      fullName:
        account.name && account.name !== "Demo User"
          ? account.name
          : SAMPLE_PROFILE_DATA.fullName,
      email: account.email || SAMPLE_PROFILE_DATA.email,
      location: account.location || SAMPLE_PROFILE_DATA.location,
    },
  });
  const findJobProfile = useSyncExternalStore(subscribeProfile, () => getProfileSnapshot(accountKey), () => null);
  const profile = useMemo(() => withFindJobEdits(storedProfile, findJobProfile), [storedProfile, findJobProfile]);
  function setProfile(next: ProfileData) {
    setStoredProfile(saveMyProfile(accountKey, profile, next));
  }
  useRecruitmentNoticeSync(accountKey);

  const [exitTarget, setExitTarget] = useState<{ id: string; name: string; action: "leave" | "delete" } | null>(null);
  const [panel, setPanel] = useState(initialPanel ?? "");
  const [tab, setTab] = useState(initialTab ?? "Overview");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [revision, setRevision] = useState(0);
  const [list, setList] = useState<ReturnType<typeof companies>>([]);
  const [inviteCount, setInviteCount] = useState(0);
  useEffect(() => {
    function refresh() {
      const current = getActiveSessionAccount();
      if (!current?.authkey) { setInviteCount(0); return setList([]); }
      try {
        const records = readRecords(current.authkey);
        setList(companies(current, records));
        setInviteCount(pendingInvitations(current, records).length);
      }
      catch { setList([]); setInviteCount(0); }
    }
    refresh();
    const unsubscribe = watchWorkspace(refresh);
    window.addEventListener("focus", refresh);
    return () => { unsubscribe(); window.removeEventListener("focus", refresh); };
  }, [account, revision]);
  useEffect(() => {
    function refreshNotices() {
      const key = getActiveSessionAccount()?.authkey;
      try { setNotices(key ? readNotices(key) : []); }
      catch { setNotices([]); }
    }
    refreshNotices();
    const unsubscribe = watchWorkspace(refreshNotices);
    window.addEventListener(noticesChanged, refreshNotices);
    return () => { unsubscribe(); window.removeEventListener(noticesChanged, refreshNotices); };
  }, [account]);
  const current = list.find(org => org.id === initialOrganization || workspaceIdentity(org.id, account.authkey ?? "") === initialOrganization);
  const exitAction = current ? organizationExitAction(current) : null;
  const pendingNotices = notices.filter(notice => !notice.read).length;
  // Inside an organization workspace only that organization's notices count (M18: counts per context).
  const workspaceScope = initialOrganization ? "org:" + workspaceIdentity(current?.id ?? initialOrganization, accountKey) : "";
  const workspacePending = notices.filter(notice => !notice.read && noticeScope(notice) === workspaceScope).length;
  const noticeContexts: NoticeContext[] = [
    { scope: "personal", label: "Personal" },
    { scope: "hiring", label: "Personal hiring" },
    ...list.filter(org => !org.pending).map(org => ({ scope: "org:" + workspaceIdentity(org.id, accountKey), label: org.name })),
  ];
  function openNotice(url: string) {
    // "section:<section>:<tab>[:<context>]" opens a screen of this dashboard; anything else is a route.
    if (!url.startsWith("section:")) return router.push(url);
    const [, target, tab, contextId] = url.split(":");
    setPanel("");
    if (target === "find-a-job") {
      if (tab) updateCareer(accountKey, s => ({ ...s, lastTab: tab as FindJobTab }));
      setSection("find-a-job");
    } else if (target === "hire-talent") {
      if (tab) openHireTalentTab(accountKey, tab as HubTab, contextId);
      setSection("hire-talent");
    }
  }
  const noticesView = initialOrganization ? <div className={orgStyles.page}><div className={orgStyles.content}><section className={orgStyles.panel}>
    <NotificationsView accountKey={accountKey} notices={notices} contexts={noticeContexts}
      lockedScope={workspaceScope} onOpen={n => openNotice(n.url)} />
  </section></div></div> : <NotificationsView accountKey={accountKey} notices={notices} contexts={noticeContexts} onOpen={n => openNotice(n.url)} />;
  function returnToDashboard() { setPanel(""); setSection("my-profile"); }
  const credits = useRecruitmentCreditSummary(accountKey, section === "hire-talent" && !panel && !initialOrganization);

  function openProfileUpdate(step: 1 | 2 | 3 = 1) {
    setProfileStep(step);
    setSection("update-profile");
  }

  return (
    <DashboardShell
      organizationMenu={(close, rail) => <OrganizationMenu orgs={list} inviteCount={inviteCount} activePanel={panel} rail={rail}
        onOpenCreate={() => { setPanel(CREATE_ORGANIZATION_PANEL); close(); }} close={close} />}
      workspace={initialOrganization ? { name: current?.name ?? "Organization workspace", menu: (close, rail) =>
        <WorkspaceSidebar name={current?.name ?? "Organization workspace"} org={current} rail={rail} close={close}
          tools={current ? workspaceTools(current) : []} tab={tab} notifications={workspacePending}
          exitAction={current ? exitAction : null} onSelect={setTab} onSignOut={onSignOut}
          onExit={() => { if (current && exitAction) setExitTarget({ id: current.id, name: current.name, action: exitAction }); }} /> } : undefined}
      unreadNotifications={pendingNotices}
      activeSection={section}
      profile={profile}
      searchQuery={searchQuery}
      credits={credits.balance}
      creditLabel={credits.label}
      profileVisibility={profileVisibility}
      portfolioAddon={portfolioAddon}
      portfolioTemplate={portfolioTemplate}
      portfolioTheme={portfolioTheme}
      onProfileVisibilityChange={setProfileVisibility}
      onPortfolioAddonChange={setPortfolioAddon}
      onSearchChange={setSearchQuery}
      onSelectSection={(next) => {
        setPanel("");
        if (next === "update-profile") {
          setProfileStep(1);
        }
        setSection(next);
      }}
      onManageCredits={() => {
        openRecruitmentCredits(accountKey, credits.official);
        setPanel("");
        setSection("hire-talent");
      }}
      onSignOut={onSignOut}
    >
      {exitTarget && <OrganizationExitDialog name={exitTarget.name} action={exitTarget.action}
        onCancel={() => setExitTarget(null)}
        onConfirm={() => {
          exitOrganization(exitTarget.id, exitTarget.action);
          notifyWorkspace();
          setExitTarget(null);
          router.replace("/?space=individual");
        }} />}
      {((current && tab === "Notifications") || (!initialOrganization && !panel && section === "notifications")) ? noticesView : initialOrganization || panel ? <Organization key={initialOrganization ?? panel} id={initialOrganization} panel={panel} tab={tab}
        onBack={returnToDashboard} onOpenPanel={setPanel} onSelect={setTab} onChanged={() => setRevision(value => value + 1)} /> :
      section === "my-inbox" ? <InboxView accountKey={accountKey} /> : <>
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
            savedProfile: savedProfilePrefill(storedProfile),
          }}
        />
      )}

      {section === "hire-talent" && (
        <HireTalentPage
          accountKey={accountKey}
          onOpenFindJob={() => setSection("find-a-job")}
        />
      )}

      {section === "settings" && (
        <SettingsView
          profile={profile}
          credits={credits.personal}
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

      {!FEATURE_SECTIONS.includes(section) &&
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
      </>}
    </DashboardShell>
  );
}
