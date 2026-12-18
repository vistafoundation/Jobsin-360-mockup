"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WelcomeSplash } from "@/components/WelcomeSplash";
import { ProfileReadyView } from "../../components/ProfileReadyView";
import { btnPrimary } from "../../components/ui";
import type { ProfessionalProfileApi } from "../../hooks/useProfessionalProfile";
import { StatusVisibilityToggle } from "@/components/StatusVisibilityToggle";
import type { WizardStep } from "../../types";
import { useFindJob } from "../hooks/useFindJob";
import {
  hideJob,
  markNotInterested,
  preflight,
  recordView,
  RecruitmentError,
  reportJob,
  respondToInterest,
  respondToInvitation,
  sendMessage,
  setSaved,
  sweepExpiredInvitations,
  undoNotInterested,
  unhideJob,
  withdrawApplication,
} from "../services/applicationService";
import { allocateId, saveReturnRef } from "../services/careerStore";
import {
  filtersHash,
  hasPersonalisation,
  isHiddenNow,
  isLive,
  preferredCityCode,
  type RecommendationContext,
} from "../services/discoveryService";
import type { Application, CareerState, FindJobTab, RecruiterInvitation, Vacancy } from "../types";
import { ApplicationsTab } from "./ApplicationsTab";
import { DiscoverTab } from "./DiscoverTab";
import { JobDetailDialog } from "./JobDetailDialog";
import {
  ConversationDialog,
  DeclineInvitationDialog,
  NotInterestedDialog,
  ReportJobDialog,
  SnapshotDialog,
  WithdrawDialog,
} from "./JobDialogs";
import { HiddenTab, RecentTab, SavedTab } from "./ListTabs";
import { ErrorBanner, SimulatedTag } from "./parts";
import { ProfileStatusCard } from "./ProfileStatusCard";
import { ResponsesTab } from "./ResponsesTab";
import { SimulatorPanel } from "./SimulatorPanel";

interface FindJobHubProps {
  accountKey: string;
  profile: ProfessionalProfileApi;
  onOpenWizard: (step: WizardStep, fromApplication?: boolean) => void;
  /** Vacancy to reopen in apply mode after profile completion (return reference). */
  resumeVacancyId: string | null;
}

type DialogState =
  | { kind: "notInterested"; vacancy: Vacancy }
  | { kind: "report"; vacancy: Vacancy }
  | { kind: "withdraw"; app: Application }
  | { kind: "decline"; inv: RecruiterInvitation }
  | { kind: "snapshot"; appId: string }
  | { kind: "chat"; key: string }
  | null;

interface ToastState {
  id: number;
  message: string;
  undo?: () => void;
}

export function FindJobHub({ accountKey, profile, onOpenWizard, resumeVacancyId }: FindJobHubProps) {
  const fj = useFindJob(accountKey);
  const { state, vacancies, byId, now, commit } = fj;
  const record = profile.record;

  const [tab, setTab] = useState<FindJobTab | null>(null);
  const [detail, setDetail] = useState<{ id: string; startApply: boolean } | null>(
    resumeVacancyId ? { id: resumeVacancyId, startApply: true } : null
  );
  const [dialog, setDialog] = useState<DialogState>(null);
  const [highlightApp, setHighlightApp] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const ctx = useMemo<RecommendationContext | null>(() => {
    const c = { details: record.details, preferences: record.preferences };
    return hasPersonalisation(c) ? c : null;
  }, [record.details, record.preferences]);
  const profileCity = useMemo(
    () => preferredCityCode({ details: record.details, preferences: record.preferences }),
    [record.details, record.preferences]
  );

  const live = useMemo(
    () => (fj.ready ? vacancies.filter((v) => isLive(v, now) && !isHiddenNow(v, state.feedback[v.id])) : []),
    [fj.ready, vacancies, now, state]
  );
  // First visit → animated welcome with the user's name and how many jobs are open (remembered per account).
  const welcomeKey = `jobsin:find-job-welcome:${accountKey}`;
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    if (!fj.ready || live.length === 0) return;
    try {
      if (!window.localStorage.getItem(welcomeKey)) setWelcome(true);
    } catch {
      // storage blocked: skip the welcome
    }
  }, [fj.ready, live.length, welcomeKey]);
  const closeWelcome = () => {
    try {
      window.localStorage.setItem(welcomeKey, new Date().toISOString());
    } catch {
      // ignore
    }
    setWelcome(false);
  };
  const welcomeName = record.details.fullName.trim().split(/\s+/)[0] || "there";
  const welcomeStats = [
    { value: String(new Set(live.map((v) => v.cityCode)).size), label: "Cities" },
    { value: String(new Set(live.map((v) => v.industryCode)).size), label: "Industries" },
    { value: String(live.filter((v) => v.workMode === "REMOTE").length), label: "Remote" },
  ];

  const appByVacancy = useMemo(
    () => new Map(fj.ready ? Object.values(state.applications).map((a) => [a.vacancyId, a] as const) : []),
    [fj.ready, state]
  );

  if (!fj.ready) {
    return (
      <div className="mx-auto max-w-[1340px] p-4 sm:p-6" aria-busy="true">
        <div className="h-48 animate-pulse rounded-[20px] border border-[#dce6e3] bg-white" />
      </div>
    );
  }

  const activeTab: FindJobTab = tab ?? state.lastTab ?? "discover";

  function notify(message: string, undo?: () => void) {
    window.clearTimeout(toastTimer.current);
    const id = Date.now();
    setToast({ id, message, undo });
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 6000 : 3500);
  }

  function safe(fn: () => void, onError?: (e: RecruitmentError) => void) {
    try {
      fn();
      return true;
    } catch (e) {
      if (e instanceof RecruitmentError) {
        onError?.(e);
        notify(e.message);
      } else {
        notify("Something went wrong. Please try again.");
      }
      return false;
    }
  }

  function changeTab(t: FindJobTab) {
    setTab(t);
    commit((s) => ({
      ...s,
      lastTab: t,
      lastSeenFeedGeneration: t === "applications" ? s.feedGeneration : s.lastSeenFeedGeneration,
    }));
  }

  function completeProfileForJob(id: string, step: WizardStep) {
    saveReturnRef(accountKey, id, filtersHash(state.searchFilters));
    setDetail(null);
    onOpenWizard(step, true);
  }

  function openJob(v: Vacancy | string, startApply = false) {
    const id = typeof v === "string" ? v : v.id;
    const vac = byId.get(id);
    if (startApply && appByVacancy.get(id)?.state !== "ACTIVE") {
      const readiness = preflight(vac, record, Date.now());
      if (readiness.missing.length) {
        completeProfileForJob(id, readiness.missing.some(item => item !== "textResume") ? 1 : 3);
        return;
      }
    }
    setDetail({ id, startApply });
    if (vac) commit((s) => recordView(s, vac, activeTab, Date.now()));
  }

  function viewApplication(appId: string) {
    setDetail(null);
    setDialog(null);
    setHighlightApp(appId);
    changeTab("applications");
  }

  const cardActions = {
    onOpen: (v: Vacancy) => openJob(v),
    onToggleSave: (v: Vacancy) => {
      const saved = Boolean(state.feedback[v.id]?.saved);
      commit((s) => setSaved(s, v.id, !saved));
      notify(saved ? "Removed from saved jobs" : "Saved — find it under Saved jobs");
    },
    onHide: (v: Vacancy) => {
      commit((s) => hideJob(s, v));
      setDetail(null);
      notify("Job hidden from your feed", () => commit((s) => unhideJob(s, v.id)));
    },
    onNotInterested: (v: Vacancy) => setDialog({ kind: "notInterested", vacancy: v }),
    onReport: (v: Vacancy) => setDialog({ kind: "report", vacancy: v }),
  };

  function respondInterest(app: Application, decision: "ACCEPT" | "REJECT") {
    const ok = safe(() => commit((s) => respondToInterest(s, app.id, decision, app.interest!.version)));
    if (!ok) return;
    if (decision === "ACCEPT") {
      setDialog({ kind: "chat", key: `app:${app.id}:rev:${app.interest!.submissionRevision}` });
    } else {
      notify("Interest declined. Your application stays open.");
    }
  }

  function respondInvitation(inv: RecruiterInvitation, decision: "ACCEPT" | "DECLINE", reason = "") {
    const ok = safe(
      () => commit((s) => respondToInvitation(s, inv.id, decision, reason, Date.now())),
      (e) => {
        if (e.code === "INVITATION_EXPIRED") commit((s) => sweepExpiredInvitations(s, Date.now()));
      }
    );
    if (!ok) {
      setDialog(null);
      return;
    }
    if (decision === "ACCEPT") setDialog({ kind: "chat", key: `inv:${inv.id}` });
    else {
      setDialog(null);
      notify("Invitation declined");
    }
  }

  const pendingResponses =
    Object.values(state.applications).filter((a) => a.state === "ACTIVE" && a.interest?.status === "PENDING").length +
    Object.values(state.invitations).filter((i) => i.state === "PENDING" && new Date(i.expiresAt).getTime() > now).length;
  const savedCount = Object.entries(state.feedback).filter(([id, f]) => {
    const v = byId.get(id);
    return f.saved && v && isLive(v, now);
  }).length;
  const activeApps = Object.values(state.applications).filter((a) => a.state === "ACTIVE").length;
  const hasUpdates = state.feedGeneration > state.lastSeenFeedGeneration && activeTab !== "applications";

  const tabs: { id: FindJobTab; label: string; badge?: string }[] = [
    { id: "discover", label: "Discover jobs" },
    { id: "saved", label: "Saved", badge: savedCount ? String(savedCount) : undefined },
    { id: "recent", label: "Recently viewed" },
    { id: "applications", label: "My applications", badge: hasUpdates ? "New" : activeApps ? String(activeApps) : undefined },
    { id: "responses", label: "Interests & invitations", badge: pendingResponses ? String(pendingResponses) : undefined },
    { id: "hidden", label: "Hidden & reports" },
    { id: "profile", label: "My job profile" },
  ];

  const detailVacancy = detail ? byId.get(detail.id) : undefined;
  const detailApp = detail ? appByVacancy.get(detail.id) : undefined;
  const detailChatKey =
    detailApp && state.conversations[`app:${detailApp.id}:rev:${detailApp.submissionCount}`]
      ? `app:${detailApp.id}:rev:${detailApp.submissionCount}`
      : undefined;
  const chat = dialog?.kind === "chat" ? state.conversations[dialog.key] : undefined;
  const snapshotApp = dialog?.kind === "snapshot" ? state.applications[dialog.appId] : undefined;

  return (
    <div className="mx-auto max-w-[1340px] space-y-5 p-4 sm:p-6">
      {welcome && (
        <WelcomeSplash
          variant="jobs"
          eyebrow="Welcome to Find a Job"
          greeting={`Hi ${welcomeName},`}
          headline="your next chapter starts here."
          marquee={[...new Set(live.map((v) => v.title))].slice(0, 14)}
          count={live.length}
          countLabel={`open job${live.length === 1 ? "" : "s"} waiting to be explored`}
          stats={welcomeStats}
          cta="Start exploring"
          onClose={closeWelcome}
        />
      )}
      {/* Hero */}
      <section className="overflow-hidden rounded-[20px] border border-[#dce6e3] bg-gradient-to-br from-[#0f4c42] to-[#176b5b] p-5 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-[#bfe3d5]">Career discovery</span>
              <SimulatedTag label="Sample jobs" />
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Your next chapter starts here.</h1>
            <p className="mt-1 text-sm text-[#d7ece6]">Find opportunities that match your skills. Applying is free.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch sm:gap-3">
            <div className="flex shrink-0 gap-2 sm:gap-3">
              <Stat label="Applications" value={activeApps} onClick={() => changeTab("applications")} />
              <Stat label="Saved" value={savedCount} onClick={() => changeTab("saved")} />
            </div>
            <StatusVisibilityToggle
              label="Open to work"
              enabled={record.openToWork?.enabled ?? false}
              visibility={record.openToWork?.visibility ?? "private"}
              onChange={profile.setOpenToWork}
              hints={{
                public: "All recruiters can see you're open to work.",
                private: "Only recruiters see it — never your current employer.",
              }}
              offHint="Turn on to let recruiters know you're available."
            />
          </div>
        </div>
      </section>

      <ErrorBanner message={fj.storageError || profile.storageError || ""} />

      <ProfileStatusCard record={record} onEdit={onOpenWizard} onViewProfile={() => changeTab("profile")} />

      {/* Tabs */}
      <nav aria-label="Find a Job sections" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1 rounded-2xl border border-[#dce6e3] bg-white p-1">
          {tabs.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                aria-current={activeTab === t.id ? "page" : undefined}
                onClick={() => changeTab(t.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  activeTab === t.id ? "bg-[#176b5b] text-white" : "text-[#3d5856] hover:bg-[#f2f7f6]"
                }`}
              >
                {t.label}
                {t.badge && (
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-bold ${
                      activeTab === t.id ? "bg-white/25 text-white" : t.badge === "New" ? "bg-[#2563eb] text-white" : "bg-[#e8f5ef] text-[#176b5b]"
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div>
        {activeTab === "discover" && (
          <DiscoverTab
            {...cardActions}
            live={live}
            state={state}
            ctx={ctx}
            profileCityCode={profileCity}
            appByVacancy={appByVacancy}
            now={now}
            onChangeFilters={(filters, sort) =>
              commit((s) => ({ ...s, searchFilters: filters, sortOrder: sort ?? s.sortOrder }))
            }
            onSaveSearch={(name) =>
              commit((s) => {
                const [id, next] = allocateId(s);
                return {
                  ...next,
                  savedSearches: [...next.savedSearches, { id, name, filters: s.searchFilters, createdAt: new Date().toISOString() }],
                };
              })
            }
            onDeleteSearch={(id) => commit((s) => ({ ...s, savedSearches: s.savedSearches.filter((x) => x.id !== id) }))}
            onCompleteProfile={() => onOpenWizard(record.completedAt ? 2 : record.currentStep)}
          />
        )}
        {activeTab === "saved" && (
          <SavedTab
            {...cardActions}
            state={state}
            byId={byId}
            appByVacancy={appByVacancy}
            now={now}
            onBrowse={() => changeTab("discover")}
            onRemoveUnavailable={(ids) => commit((s) => ids.reduce((acc, id) => setSaved(acc, id, false), s))}
          />
        )}
        {activeTab === "recent" && (
          <RecentTab
            {...cardActions}
            state={state}
            byId={byId}
            appByVacancy={appByVacancy}
            now={now}
            onBrowse={() => changeTab("discover")}
            onClear={() => {
              commit((s) => ({ ...s, views: {} }));
              notify("Viewing history cleared");
            }}
          />
        )}
        {activeTab === "applications" && (
          <ApplicationsTab
            state={state}
            byId={byId}
            now={now}
            highlightId={highlightApp}
            onOpenJob={(id, startApply) => openJob(id, startApply)}
            onWithdraw={(app) => setDialog({ kind: "withdraw", app })}
            onViewSnapshot={(app) => setDialog({ kind: "snapshot", appId: app.id })}
            onRespondInterest={respondInterest}
            onOpenChat={(key) => setDialog({ kind: "chat", key })}
            onBrowse={() => changeTab("discover")}
          />
        )}
        {activeTab === "responses" && (
          <ResponsesTab
            state={state}
            now={now}
            onRespondInterest={respondInterest}
            onAcceptInvitation={(inv) => respondInvitation(inv, "ACCEPT")}
            onDeclineInvitation={(inv) => setDialog({ kind: "decline", inv })}
            onOpenChat={(key) => setDialog({ kind: "chat", key })}
            onViewApplication={viewApplication}
          />
        )}
        {activeTab === "hidden" && (
          <HiddenTab
            state={state}
            byId={byId}
            now={now}
            onOpen={(v) => openJob(v)}
            onUnhide={(id) => {
              commit((s) => unhideJob(s, id));
              notify("Job is back in your feed");
            }}
            onUndoNotInterested={(id) => {
              commit((s) => undoNotInterested(s, id));
              notify("Job is back in your feed");
            }}
          />
        )}
        {activeTab === "profile" &&
          (record.completedAt && record.resume ? (
            <ProfileReadyView api={profile} embedded onEdit={onOpenWizard} />
          ) : (
            <div className="rounded-[20px] border border-[#dce6e3] bg-white p-6 text-center">
              <h2 className="text-lg font-bold text-[#183638]">Your job profile isn&apos;t finished yet</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#657d7b]">
                Add your professional details, job preferences and AI Text Resume. It takes about five minutes and is saved as you go.
              </p>
              <button type="button" className={`${btnPrimary} mt-4`} onClick={() => onOpenWizard(record.currentStep)}>
                {record.details.designation ? `Continue (Step ${record.currentStep} of 3)` : "Start my profile"} →
              </button>
            </div>
          ))}
      </div>

      <SimulatorPanel state={state} vacancies={vacancies} now={now} commit={commit} notify={notify} />

      {/* Dialogs */}
      {detail && (
        <JobDetailDialog
          key={`${detail.id}:${detail.startApply}`}
          vacancy={detailVacancy}
          saved={Boolean(state.feedback[detail.id]?.saved)}
          hiddenNow={detailVacancy ? isHiddenNow(detailVacancy, state.feedback[detail.id]) : false}
          onClose={() => setDetail(null)}
          onToggleSave={cardActions.onToggleSave}
          onHide={cardActions.onHide}
          onNotInterested={cardActions.onNotInterested}
          onReport={cardActions.onReport}
          onOpenChat={detailChatKey ? () => setDialog({ kind: "chat", key: detailChatKey }) : undefined}
          apply={{
            accountKey,
            record,
            state,
            application: detailApp,
            now,
            startApplying: detail.startApply,
            onCommit: (next: CareerState) => commit(() => next),
            onCompleteProfile: step => completeProfileForJob(detail.id, step),
            onViewApplication: viewApplication,
          }}
        />
      )}
      {dialog?.kind === "notInterested" && (
        <NotInterestedDialog
          vacancy={dialog.vacancy}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => {
            const v = dialog.vacancy;
            commit((s) => markNotInterested(s, v, reason));
            setDialog(null);
            setDetail(null);
            notify("Removed from your feed", () => commit((s) => undoNotInterested(s, v.id)));
          }}
        />
      )}
      {dialog?.kind === "report" && (
        <ReportJobDialog
          vacancy={dialog.vacancy}
          onClose={() => setDialog(null)}
          onSubmit={(reason, details, evidence) => {
            try {
              const next = commit((s) => reportJob(s, dialog.vacancy, reason, details, evidence));
              const created = Object.values(next.reports).find((r) => r.vacancyId === dialog.vacancy.id && r.status === "RECEIVED");
              setDialog(null);
              notify(`Report received${created ? ` (ref #${created.id})` : ""}. Track it under Hidden & reports.`);
              return null;
            } catch (e) {
              return e instanceof Error ? e.message : "Could not submit the report.";
            }
          }}
        />
      )}
      {dialog?.kind === "withdraw" && (
        <WithdrawDialog
          application={dialog.app}
          onClose={() => setDialog(null)}
          onConfirm={() => {
            const app = dialog.app;
            setDialog(null);
            if (safe(() => commit((s) => withdrawApplication(s, app.id, app.version)))) {
              notify("Application withdrawn. You can apply again while the job is open.");
            }
          }}
        />
      )}
      {dialog?.kind === "decline" && (
        <DeclineInvitationDialog
          title={dialog.inv.opportunityTitle}
          onClose={() => setDialog(null)}
          onConfirm={(reason) => respondInvitation(dialog.inv, "DECLINE", reason)}
        />
      )}
      {snapshotApp && <SnapshotDialog application={snapshotApp} onClose={() => setDialog(null)} />}
      {chat && (
        <ConversationDialog
          conversation={chat}
          onClose={() => setDialog(null)}
          onSend={(text) => commit((s) => sendMessage(s, chat.key, text))}
        />
      )}

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl bg-[#103438] px-4 py-3 text-sm font-medium text-white shadow-lg sm:left-auto sm:right-5 sm:translate-x-0"
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              className="cursor-pointer font-bold text-[#8fe0c9] underline"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, onClick }: { label: string; value: number | string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-w-[104px] cursor-pointer rounded-2xl bg-white/10 px-3 py-2 text-left transition hover:bg-white/20 sm:px-4"
    >
      <span className="block text-xl font-bold sm:text-2xl">{value}</span>
      <span className="block text-[11px] text-[#d7ece6] sm:text-xs">{label}</span>
    </button>
  );
}
