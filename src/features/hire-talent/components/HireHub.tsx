"use client";

import { useEffect, useRef, useState } from "react";
import type { HireTalentApi } from "../hooks/useHireTalent";
import { markViewed } from "../services/applicantService";
import { liveAuthorization, selectContext, type ContextOption } from "../services/contextService";
import { errorCode, errorMessage } from "../services/errors";
import { payerAccount } from "../services/htStore";
import { memberships, missingReadiness } from "../services/ownerAdapters";
import { completionSummary } from "../services/profileService";
import { isApplicantOf, openProfileAgain, SAVED_SHORTLIST_ID } from "../services/talentService";
import { creditLabel, hasWatchedVideo, REWATCH_WINDOW_DAYS, TEST_TARIFF } from "../services/creditService";
import type { HubTab, ReadinessItem, RepresentationMode } from "../types";
import { ApplicantDialog, ApplicantsTab } from "./ApplicantsTab";
import { CandidateDialog } from "./CandidateDialog";
import { CompanyVerificationDialog } from "./CompanyVerificationDialog";
import { ConnectionsTab } from "./ConnectionsTab";
import { CreditsTab } from "./CreditsTab";
import { ChatDialog, EngagementTab, InboxTab } from "./EngagementTabs";
import { HiringStatusToggle } from "./HiringStatusToggle";
import { HiringProgressCard, VerificationCard } from "./HiringProfileCards";
import type { Hub } from "./hubContext";
import { Icon, type IconName } from "./icons";
import { JobsTab } from "./JobsTab";
import { ReadinessDialog } from "./ReadinessDialog";
import { SimulationPanel } from "./SimulationPanel";
import { RecentTab, SavedTab } from "./TalentLists";
import { TalentTab } from "./TalentTab";
import { VacancyWizard } from "./VacancyWizard";
import { cardClass, CompletionRing, ErrorBanner, Toast, useToast, VerificationBadge } from "./ui";

// ───────────── navigation model ─────────────

type SectionId = "discover" | "jobs" | "people" | "talent" | "recent" | "connections" | "credits";

const SECTIONS: { id: SectionId; label: string; icon: IconName; tabs: HubTab[]; description: string }[] = [
  { id: "discover", label: "Discover talent", icon: "sparkle", tabs: ["discover"], description: "Video resumes from candidates who allow discovery. Previews and saving are free." },
  { id: "jobs", label: "Jobs", icon: "briefcase", tabs: ["jobs"], description: "Create, publish and manage your job vacancies." },
  { id: "people", label: "Applicants", icon: "inbox", tabs: ["applicants", "engagement", "inbox"], description: "Review applications, follow up on interests you sent, and continue conversations." },
  { id: "talent", label: "Saved talent", icon: "bookmark", tabs: ["saved"], description: "Candidates you saved, organised into shortlists. Watch their video resumes or open their profiles." },
  { id: "recent", label: "Recently viewed", icon: "clock", tabs: ["recent"], description: `Candidates whose video résumé you played. Rewatching or reopening costs ${creditLabel(TEST_TARIFF.videoResumeRewatch)} for ${REWATCH_WINDOW_DAYS} days after a full-price view, then ${creditLabel(TEST_TARIFF.videoResumeView)}.` },
  { id: "connections", label: "Contacts & interests", icon: "message", tabs: ["connections"], description: "Candidates whose contact you unlocked or who you sent interest to. Come back anytime — unlocked contacts are never charged again." },
  { id: "credits", label: "Credits", icon: "coins", tabs: ["credits"], description: "Your recruitment balance, prices and transaction history." },
];

const SUB_LABELS: Partial<Record<HubTab, string>> = {
  applicants: "Applications",
  engagement: "Interests",
  inbox: "Messages",
  saved: "Saved & shortlists",
  recent: "Recently viewed",
};

const sectionOf = (tab: HubTab) => SECTIONS.find((s) => s.tabs.includes(tab)) ?? SECTIONS[0];
const optionKey = (o: { contextId: string; mode: string }) => `${o.contextId}|${o.mode}`;
const MODE_ICON: Record<RepresentationMode, IconName> = { PERSONAL: "user", COMPANY_SELF_SERVICE: "mail", OFFICIAL: "building" };

// ───────────── small building blocks ─────────────

function ContextSwitcher({ options, current, onPick }: { options: ContextOption[]; current: ContextOption | undefined; onPick: (o: ContextOption) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative w-full lg:w-[340px]">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-white/10 p-3.5 text-left ring-1 ring-white/20 backdrop-blur transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
          <Icon name={current ? MODE_ICON[current.mode] : "user"} size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#bff3e2]">Hiring as</span>
          <span className="block truncate text-sm font-bold text-white">{current?.label ?? "Choose a context"}</span>
          <span className="block truncate text-[11px] text-white/70">{current?.detail}</span>
        </span>
        <Icon name="chevronDown" size={18} className={`text-white/80 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul role="listbox" aria-label="Hiring context" className="absolute right-0 left-0 z-30 mt-2 space-y-1 rounded-2xl bg-white p-1.5 text-[#183638] shadow-[0_20px_50px_-12px_rgba(11,56,49,0.45)] ring-1 ring-black/5">
          {options.map((o) => {
            const selected = current && optionKey(current) === optionKey(o);
            return (
              <li key={optionKey(o)}>
                <button
                  type="button"
                  role="option"
                  aria-selected={Boolean(selected)}
                  onClick={() => {
                    setOpen(false);
                    if (!selected) onPick(o);
                  }}
                  className={`flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${selected ? "bg-[#eef7f3]" : "hover:bg-[#f5f9f8]"}`}
                >
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${o.available ? "bg-[#e8f5ef] text-[#176b5b]" : "bg-[#f3f4f4] text-[#7b8b89]"}`}>
                    <Icon name={MODE_ICON[o.mode]} size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{o.label}</span>
                    <span className="block text-[11px] leading-snug text-[#657d7b]">{o.detail}</span>
                    {!o.available && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#a16207]">
                        {o.mode === "COMPANY_SELF_SERVICE" ? "Verify your work email to use this" : o.reason}
                        {o.mode === "COMPANY_SELF_SERVICE" && <Icon name="arrowRight" size={12} />}
                      </span>
                    )}
                  </span>
                  {selected && <Icon name="check" size={16} className="mt-1 text-[#176b5b]" strokeWidth={2.4} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const KPI_TONES = {
  teal: "bg-[#e8f5ef] text-[#176b5b]",
  indigo: "bg-[#eef0ff] text-[#4f46e5]",
  amber: "bg-[#fdf3dc] text-[#a16207]",
  gold: "bg-[#fef7dc] text-[#8a6500]",
} as const;

function KpiCard({ icon, tone, label, value, caption, onClick }: { icon: IconName; tone: keyof typeof KPI_TONES; label: string; value: number; caption: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex cursor-pointer flex-col rounded-2xl border border-[#e3ece9] bg-white p-4 text-left shadow-[0_10px_30px_-18px_rgba(15,76,66,0.45)] transition hover:-translate-y-0.5 hover:border-[#bfe3d5] hover:shadow-[0_16px_34px_-18px_rgba(15,76,66,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b5b]"
    >
      <span className="flex items-center justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${KPI_TONES[tone]}`}>
          <Icon name={icon} size={18} />
        </span>
        <Icon name="arrowRight" size={16} className="text-[#b5c6c3] transition group-hover:translate-x-0.5 group-hover:text-[#176b5b]" />
      </span>
      <span className="mt-3 text-[26px] leading-none font-bold tracking-tight text-[#183638] tabular-nums">{value}</span>
      <span className="mt-1.5 text-sm font-semibold text-[#183638]">{label}</span>
      <span className="mt-0.5 truncate text-xs text-[#657d7b]">{caption}</span>
    </button>
  );
}

function RailCard({ title, icon, action, children }: { title: string; icon: IconName; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#183638]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eef7f3] text-[#176b5b]">
            <Icon name={icon} size={15} />
          </span>
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function StatusDot({ ok }: { ok: boolean }) {
  return <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${ok ? "bg-[#22a06b]" : "bg-[#d9a520]"}`} />;
}

function ContextChooser({ options, onPick, error }: { options: ContextOption[]; onPick: (o: ContextOption) => void; error: string | null }) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-bold text-[#1e3a5f]">Who are you hiring as?</h2>
      <p className="mt-1 text-sm text-[#657d7b]">Each hiring context keeps its own vacancies, applicants, shortlists, inbox and credits.</p>
      {error && (
        <div className="mt-3">
          <ErrorBanner message={error} />
        </div>
      )}
      <ul className="mt-4 grid gap-3 md:grid-cols-3">
        {options.map((o) => (
          <li key={optionKey(o)}>
            <button
              type="button"
              onClick={() => onPick(o)}
              className={`h-full w-full cursor-pointer rounded-2xl border p-4 text-left transition ${o.available ? "border-[#dce6e3] hover:border-[#176b5b] hover:shadow-sm" : "border-dashed border-[#dce6e3] opacity-80"}`}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f5ef] text-[#176b5b]">
                <Icon name={MODE_ICON[o.mode]} size={18} />
              </span>
              <span className="mt-3 block text-sm font-bold text-[#183638]">{o.label}</span>
              <span className="mt-1 block text-xs text-[#657d7b]">{o.detail}</span>
              {!o.available && <span className="mt-2 block text-xs font-semibold text-[#a16207]">{o.reason}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ───────────── the hub ─────────────

/** Phase 2 — the Hire Talent dashboard. */
export function HireHub({
  api,
  accountKey,
  onOpenFindJob,
  onEditProfile,
  lockedContext = false,
}: {
  api: HireTalentApi;
  accountKey: string;
  onOpenFindJob: () => void;
  onEditProfile: (step: 1 | 2) => void;
  /** Opened inside an organization workspace: the hiring context cannot be switched here. */
  lockedContext?: boolean;
}) {
  const { state, scope, data, commit, facts, contextOptions, scopeError, storageError, contacts } = api;
  const toast = useToast();
  const tab = state.lastTab;
  const [candidate, setCandidate] = useState<{ id: string; via: "paid" | "applicant" | "watched" } | null>(null);
  const [openError, setOpenError] = useState<{ message: string; toCredits: boolean } | null>(null);
  const [sequence, setSequence] = useState<string[]>([]);
  const [readiness, setReadiness] = useState<{ missing: ReadinessItem[]; then: () => void } | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [wizard, setWizard] = useState<{ id: string | null; key: string } | null>(null);
  const [applicant, setApplicant] = useState<string | null>(null);
  const [chat, setChat] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const summary = completionSummary(accountKey, state, facts);
  const goTab = (t: HubTab) => commit((s) => ({ ...s, lastTab: t }));

  function closeAll() {
    setCandidate(null);
    setApplicant(null);
    setChat(null);
    setWizard(null);
  }

  function pick(o: ContextOption) {
    setSwitchError(null);
    if (!o.available) {
      if (o.mode === "COMPANY_SELF_SERVICE") setVerifyOpen(true);
      else setSwitchError(o.reason ?? "Not available.");
      return;
    }
    try {
      commit((s) => selectContext(accountKey, s, facts, { contextId: o.contextId, mode: o.mode }));
      closeAll();
      toast.show(`Now hiring as: ${o.label}`);
    } catch (err) {
      setSwitchError(errorMessage(err));
    }
  }

  const requireReady = (level: "browse" | "engage", then: () => void) => {
    const missing = missingReadiness(api.facts, level);
    if (missing.length) setReadiness({ missing, then });
    else then();
  };

  if (!scope || !data) {
    return (
      <div className="mx-auto max-w-[1340px] space-y-4 p-4 sm:p-6">
        <Toast message={toast.message} />
        {scopeError && <ErrorBanner message={`${scopeError} Choose a hiring context to continue.`} />}
        <ContextChooser options={contextOptions} onPick={pick} error={switchError} />
        <div className="grid gap-4 md:grid-cols-3">
          <HiringStatusToggle api={api} tone="light" />
          <HiringProgressCard api={api} accountKey={accountKey} onEdit={onEditProfile} compact />
          <VerificationCard api={api} accountKey={accountKey} onRequestVerification={() => setVerifyOpen(true)} />
        </div>
        {verifyOpen && <CompanyVerificationDialog api={api} initialCompany={state.profile.requirements.hiringCompanyName} onClose={() => setVerifyOpen(false)} />}
      </div>
    );
  }

  const hub: Hub = {
    api,
    accountKey,
    scope,
    data,
    notify: toast.show,
    openCandidate: (id, seq = []) =>
      requireReady("browse", () => {
        setOpenError(null);
        const openId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        try {
          let ok = false;
          let units = 0;
          commit((s) => {
            const r = openProfileAgain(s, accountKey, scope, id, openId);
            ok = r.operation.state === "COMPLETED";
            units = r.operation.units;
            return r.state;
          });
          if (!ok) {
            setOpenError({ message: "The charge could not be completed and was reversed. Nothing was charged.", toCredits: false });
            return;
          }
          setSequence(seq);
          setCandidate({ id, via: "paid" });
          toast.show(`Profile opened · −${creditLabel(units)}`);
        } catch (err) {
          const code = errorCode(err);
          setOpenError({ message: errorMessage(err), toCredits: code === "PRODUCT_DISABLED" || code === "INSUFFICIENT_CREDITS" });
        }
      }),
    openApplicantProfile: (id) => {
      if (!isApplicantOf(data, id)) {
        setOpenError({ message: "Only candidates who applied to your jobs open for free.", toCredits: false });
        return;
      }
      setApplicant(null);
      setSequence([]);
      setCandidate({ id, via: "applicant" });
    },
    openWatchedProfile: (id) =>
      requireReady("browse", () => {
        if (!hasWatchedVideo(payerAccount(state, scope.payerId), id)) {
          setOpenError({ message: "Watch this candidate’s video first — the profile comes with it.", toCredits: false });
          return;
        }
        setOpenError(null);
        setSequence([]);
        setCandidate({ id, via: "watched" });
      }),
    requireReady,
    openVerify: () => setVerifyOpen(true),
    goTab: (t) => {
      closeAll();
      setOpenError(null);
      goTab(t);
    },
    openVacancyWizard: (id) => setWizard({ id: id ?? null, key: `wiz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }),
    openApplicant: (id) => {
      commit((s) => markViewed(s, scope, id));
      setApplicant(id);
    },
    openChat: (key) => setChat(key),
  };

  // ── figures ──
  const apps = Object.values(data.applications);
  const activeApps = apps.filter((a) => a.state === "ACTIVE").length;
  const newApps = apps.filter((a) => a.state === "ACTIVE" && !a.viewedAt).length;
  const balance = payerAccount(state, scope.payerId).balance;
  const saved = data.shortlists[SAVED_SHORTLIST_ID]?.members.length ?? 0;
  const vacancies = Object.values(data.vacancies);
  const live = vacancies.filter((v) => v.status === "PUBLISHED").length;
  const inProgress = vacancies.filter((v) => ["DRAFT", "PENDING_APPROVAL", "PAUSED", "REJECTED"].includes(v.status)).length;
  const pendingInterests = apps.filter((a) => a.interest?.status === "PENDING").length + Object.values(data.invitations).filter((i) => i.state === "PENDING").length;
  const conversations = Object.keys(data.conversations).length;
  const current = contextOptions.find((o) => o.contextId === scope.contextId && o.mode === scope.mode);

  const section = sectionOf(tab);
  const subCounts: Partial<Record<HubTab, number>> = { applicants: newApps, engagement: pendingInterests, inbox: conversations, saved, recent: Object.keys(data.recentTalent).length };
  const sectionCounts: Partial<Record<SectionId, number>> = { jobs: live + inProgress, people: newApps + pendingInterests, talent: saved, recent: Object.keys(data.recentTalent).length };

  // ── hero copy ──
  const hour = new Date(api.now).getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = facts.fullName.trim().split(/\s+/)[0] || "there";
  const subtitle =
    newApps > 0
      ? `You have ${newApps} new ${newApps === 1 ? "applicant" : "applicants"} waiting for your review.`
      : live > 0
        ? `${live} ${live === 1 ? "job is" : "jobs are"} live. Keep discovering talent while applications come in.`
        : "Post a job or discover candidates who match your hiring requirement.";

  // ── side rail data ──
  const req = state.profile.requirements;
  const prefs = req.preferences;
  const briefRows = [
    { icon: "search" as const, label: "Looking for", value: req.lookingFor },
    { icon: "pin" as const, label: "Location", value: prefs.preferredLocation },
    { icon: "briefcase" as const, label: "Work", value: [prefs.employmentType, prefs.workMode].filter(Boolean).join(" · ") },
    { icon: "clock" as const, label: "Experience", value: prefs.experienceLevel },
  ];
  const authorization = liveAuthorization(state, facts);
  const orgs = memberships(accountKey);
  const trustRows = [
    { ok: true, label: "Sign-in contact", value: "Verified" },
    { ok: contacts.dual, label: "Email + mobile", value: contacts.dual ? (contacts.simulatedSecondary ? "Verified (simulated)" : "Verified") : "Recommended — not blocking" },
    { ok: Boolean(authorization), label: "Work email", value: authorization ? `Verified · ${authorization.company}` : "Not verified" },
    { ok: orgs.some((m) => m.canRecruit), label: "Organization", value: orgs.length ? orgs.map((m) => m.organizationName).join(", ") : "No membership" },
  ];

  return (
    <div className="mx-auto max-w-[1340px] space-y-5 p-4 sm:p-6">
      <Toast message={toast.message} />
      {storageError && <ErrorBanner message={storageError} />}

      {/* ── Hero ── */}
      <div>
        <section className="relative rounded-[26px] bg-linear-to-br from-[#0a332c] via-[#0f4c42] to-[#1a7a67] px-5 pt-6 pb-20 text-white shadow-[0_24px_48px_-24px_rgba(11,56,49,0.7)] sm:px-8 sm:pt-8 sm:pb-24">
          {/* Decoration is clipped on its own layer so the context menu can overflow the banner. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]">
            <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#5fe0b9]/20 blur-3xl" />
            <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#0b2a5c]/30 blur-3xl" />
            <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "22px 22px" }} />
          </div>

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-[#bff3e2] uppercase ring-1 ring-white/15">
                <Icon name="users" size={14} /> Hire Talent
              </p>
              <h1 className="mt-4 text-[26px] leading-tight font-bold tracking-tight sm:text-[34px]">
                {greeting}, {firstName}.
              </h1>
              <p className="mt-2 max-w-xl text-sm text-white/75 sm:text-[15px]">{subtitle}</p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => hub.openVacancyWizard(null)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0f4c42] shadow-sm transition hover:bg-[#eafaf4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Icon name="plus" size={16} strokeWidth={2.4} /> Post a job
                </button>
                <button
                  type="button"
                  onClick={() => hub.goTab("discover")}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Icon name="search" size={16} /> Discover talent
                </button>
              </div>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto lg:items-end">
              {!lockedContext && <ContextSwitcher options={contextOptions} current={current} onPick={pick} />}
              <HiringStatusToggle api={api} className="lg:w-[280px]" />
            </div>
          </div>
        </section>

        {/* KPIs overlap the hero */}
        <div className="relative z-10 -mt-14 grid grid-cols-2 gap-3 px-2 sm:-mt-16 sm:px-6 lg:grid-cols-4">
          <KpiCard icon="briefcase" tone="teal" label="Live jobs" value={live} caption={inProgress ? `${inProgress} in draft or review` : live ? "Accepting applications" : "Post a job to start"} onClick={() => hub.goTab("jobs")} />
          <KpiCard icon="inbox" tone="indigo" label="New applicants" value={newApps} caption={`${activeApps} active in total`} onClick={() => hub.goTab("applicants")} />
          <KpiCard icon="message" tone="amber" label="Awaiting reply" value={pendingInterests} caption="Interests sent" onClick={() => hub.goTab("engagement")} />
          <KpiCard icon="coins" tone="gold" label="Credits" value={balance} caption={scope.payerLabel} onClick={() => hub.goTab("credits")} />
        </div>
      </div>

      {switchError && <ErrorBanner message={switchError} onDismiss={() => setSwitchError(null)} />}

      {!summary.complete && (
        <section aria-labelledby="ht-profile-status" className="rounded-[20px] border border-[#bcd3f5] bg-[#f7faff] p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <CompletionRing percent={summary.percent} size={128} />
              <div className="min-w-0">
                <h2 id="ht-profile-status" className="text-lg font-bold text-[#1e3a5f]">Finish your hiring profile</h2>
                <p className="text-sm text-[#657d7b]">You can keep browsing. Completing it personalises talent suggestions and pre-fills your job posts.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onEditProfile(summary.step1 ? 2 : 1)}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#152b47] md:ml-auto"
            >
              Complete profile <Icon name="arrowRight" size={15} />
            </button>
          </div>
          <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Hiring profile items">
            {summary.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onEditProfile(item.step)}
                  title={item.done ? `Edit ${item.label.toLowerCase()}` : item.hint}
                  className={`group flex h-full w-full cursor-pointer items-center gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    item.done
                      ? "border-[#cfe6dc] hover:border-[#176b5b] hover:shadow-sm focus-visible:outline-[#176b5b]"
                      : "border-[#dbe4f3] hover:-translate-y-px hover:border-[#2563eb] hover:shadow-[0_6px_16px_-8px_rgba(37,99,235,0.35)] focus-visible:outline-[#2563eb]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                      item.done ? "bg-[#e8f5ef] text-[#176b5b]" : "bg-[#eef4ff] text-[#2563eb] group-hover:bg-[#2563eb] group-hover:text-white"
                    }`}
                  >
                    {item.done ? "✓" : "+"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold tracking-wide text-[#657d7b] uppercase">{item.label}</span>
                    {item.done ? (
                      <span className="block truncate text-base font-bold text-[#183638]">{item.value || "Added"}</span>
                    ) : (
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-[#8093a0]">{item.hint}</span>
                    )}
                    <span className="sr-only">{item.done ? " — done" : " — needed"}</span>
                  </span>
                  {!item.done && (
                    <span
                      aria-hidden="true"
                      className="shrink-0 rounded-full border border-[#c7d8f5] px-3 py-1 text-xs font-semibold text-[#2563eb] transition group-hover:border-[#2563eb] group-hover:bg-[#2563eb] group-hover:text-white"
                    >
                      Add
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Workspace ── */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 overflow-hidden rounded-[22px] border border-[#dce6e3] bg-white shadow-sm">
          <nav role="tablist" aria-label="Hire Talent sections" className="flex gap-1 overflow-x-auto border-b border-[#e5eeeb] px-2 [scrollbar-width:none] sm:px-4">
            {SECTIONS.map((s) => {
              const on = s.id === section.id;
              const count = sectionCounts[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => hub.goTab(on ? tab : s.tabs[0])}
                  className={`relative flex shrink-0 cursor-pointer items-center gap-2 px-3 py-4 text-sm font-semibold whitespace-nowrap transition ${on ? "text-[#0f4c42]" : "text-[#657d7b] hover:text-[#183638]"}`}
                >
                  <Icon name={s.icon} size={17} />
                  {s.label}
                  {count != null && count > 0 && (
                    <span className={`rounded-full px-1.5 py-px text-[10px] font-bold ${on ? "bg-[#0f4c42] text-white" : "bg-[#eef3f2] text-[#3d5856]"}`}>{count}</span>
                  )}
                  {on && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#0f4c42]" />}
                </button>
              );
            })}
          </nav>

          <div className="p-4 sm:p-6">
            <div className="mb-5 flex flex-col gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#183638]">{section.label}</h2>
                <p className="mt-0.5 text-sm text-[#657d7b]">{section.description}</p>
              </div>
              {section.tabs.length > 1 && (
                <div role="tablist" aria-label={`${section.label} views`} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-[#f1f6f4] p-1 [scrollbar-width:none]">
                  {section.tabs.map((t) => {
                    const on = t === tab;
                    const count = subCounts[t];
                    return (
                      <button
                        key={t}
                        type="button"
                        role="tab"
                        aria-selected={on}
                        onClick={() => hub.goTab(t)}
                        className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${on ? "bg-white text-[#0f4c42] shadow-sm" : "text-[#3d5856] hover:text-[#183638]"}`}
                      >
                        {SUB_LABELS[t]}
                        {count != null && count > 0 && <span className={`rounded-full px-1.5 text-[10px] ${on ? "bg-[#e8f5ef] text-[#176b5b]" : "bg-white/70"}`}>{count}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {openError && (
              <div className="mb-4 space-y-2">
                <ErrorBanner message={openError.message} onDismiss={() => setOpenError(null)} />
                {openError.toCredits && (
                  <button type="button" onClick={() => hub.goTab("credits")} className="cursor-pointer text-xs font-semibold text-[#176b5b] underline">
                    Open Credits
                  </button>
                )}
              </div>
            )}
            {tab === "discover" && <TalentTab key={optionKey(scope)} hub={hub} paused={Boolean(candidate || readiness || verifyOpen)} />}
            {tab === "saved" && <SavedTab hub={hub} />}
            {tab === "recent" && <RecentTab hub={hub} />}
            {tab === "connections" && <ConnectionsTab hub={hub} />}
            {tab === "jobs" && <JobsTab hub={hub} />}
            {tab === "applicants" && <ApplicantsTab hub={hub} />}
            {tab === "engagement" && <EngagementTab hub={hub} />}
            {tab === "inbox" && <InboxTab hub={hub} />}
            {tab === "credits" && <CreditsTab hub={hub} />}
          </div>
        </section>

        {/* ── Side rail ── */}
        <aside className="grid gap-5 md:grid-cols-2 xl:grid-cols-1">
          <RailCard
            title="Your hiring brief"
            icon="sliders"
            action={
              <button type="button" onClick={() => onEditProfile(2)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#176b5b] hover:bg-[#eef7f3]">
                <Icon name="pencil" size={13} /> Edit
              </button>
            }
          >
            <ul className="space-y-2.5">
              {briefRows.map((r) => (
                <li key={r.label} className="flex items-start gap-2.5 text-sm">
                  <Icon name={r.icon} size={15} className="mt-0.5 text-[#8aa09d]" />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-medium text-[#657d7b]">{r.label}</span>
                    <span className={`block truncate ${r.value ? "font-semibold text-[#183638]" : "text-[#9aaeab] italic"}`}>{r.value || "Not set"}</span>
                  </span>
                </li>
              ))}
            </ul>
            {prefs.skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {prefs.skills.slice(0, 5).map((s) => (
                  <span key={s} className="rounded-full bg-[#f1f6f4] px-2.5 py-1 text-[11px] font-medium text-[#3d5856]">
                    {s}
                  </span>
                ))}
                {prefs.skills.length > 5 && <span className="px-1 py-1 text-[11px] text-[#657d7b]">+{prefs.skills.length - 5} more</span>}
              </div>
            )}
          </RailCard>

          <RailCard
            title="Trust & verification"
            icon="shield"
            action={!authorization ? (
              <button type="button" onClick={() => setVerifyOpen(true)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#176b5b] hover:bg-[#eef7f3]">
                Verify work email
              </button>
            ) : undefined}
          >
            <div className="mb-3 flex items-center gap-2">
              <VerificationBadge mode={scope.mode} />
            </div>
            <ul className="space-y-2.5">
              {trustRows.map((r) => (
                <li key={r.label} className="flex items-center gap-2.5 text-xs">
                  <StatusDot ok={r.ok} />
                  <span className="w-24 shrink-0 text-[#657d7b]">{r.label}</span>
                  <span className="min-w-0 truncate font-semibold text-[#183638]">{r.value}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-[#eef3f2] pt-3 text-[11px] leading-relaxed text-[#7b8f8c]">Verification is granted by the verifying owner and is separate from profile completion.</p>
          </RailCard>

          <button
            type="button"
            onClick={onOpenFindJob}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-[20px] border border-[#dce6e3] bg-white p-4 text-left shadow-sm transition hover:border-[#bfe3d5] md:col-span-2 xl:col-span-1"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef0ff] text-[#4f46e5]">
              <Icon name="search" size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#183638]">Looking for work instead?</span>
              <span className="block text-xs text-[#657d7b]">Switch to Find a Job</span>
            </span>
            <Icon name="arrowRight" size={16} className="text-[#b5c6c3] transition group-hover:translate-x-0.5 group-hover:text-[#176b5b]" />
          </button>
        </aside>
      </div>

      <SimulationPanel hub={hub} />

      {candidate && (
        <CandidateDialog
          key={`${scope.contextId}-${candidate.id}`}
          hub={hub}
          candidateId={candidate.id}
          via={candidate.via}
          sequence={sequence}
          onNavigate={(id) => hub.openCandidate(id, sequence)}
          onClose={() => setCandidate(null)}
        />
      )}
      {readiness && (
        <ReadinessDialog
          api={api}
          missing={readiness.missing}
          onClose={() => setReadiness(null)}
          onSaved={() => {
            const then = readiness.then;
            setReadiness(null);
            then();
          }}
        />
      )}
      {verifyOpen && <CompanyVerificationDialog api={api} initialCompany={state.profile.requirements.hiringCompanyName} onClose={() => setVerifyOpen(false)} />}
      {wizard && <VacancyWizard key={wizard.key} hub={hub} vacancyId={wizard.id} sessionKey={wizard.key} onClose={() => setWizard(null)} />}
      {applicant && <ApplicantDialog key={applicant} hub={hub} applicationId={applicant} onClose={() => setApplicant(null)} />}
      {chat && <ChatDialog hub={hub} conversationKey={chat} onClose={() => setChat(null)} />}
    </div>
  );
}
