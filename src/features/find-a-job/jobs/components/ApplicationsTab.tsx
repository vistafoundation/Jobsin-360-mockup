"use client";

import { useEffect, useRef, useState } from "react";
import { btnPrimary, btnSecondary } from "../../components/ui";
import { canWithdraw } from "../services/applicationService";
import { isLive } from "../services/discoveryService";
import type { Application, ApplicationStage, CareerState, Vacancy } from "../types";
import { formatDate, formatDateTime, STAGE_LABELS } from "../utils/jobFormat";
import { EmptyState, StageBadge, VerificationBadge } from "./parts";

type Filter = "ALL" | "ACTIVE" | "WITHDRAWN" | "CLOSED";

const PROGRESS: ApplicationStage[] = ["APPLIED", "SHORTLISTED", "SELECTED", "HIRED"];

interface ApplicationsTabProps {
  state: CareerState;
  byId: Map<string, Vacancy>;
  now: number;
  highlightId: string | null;
  onOpenJob: (vacancyId: string, startApply?: boolean) => void;
  onWithdraw: (app: Application) => void;
  onViewSnapshot: (app: Application) => void;
  onRespondInterest: (app: Application, decision: "ACCEPT" | "REJECT") => void;
  onOpenChat: (key: string) => void;
  onBrowse: () => void;
}

export function ApplicationsTab(props: ApplicationsTabProps) {
  const { state, byId, highlightId } = props;
  const [filter, setFilter] = useState<Filter>("ALL");
  const apps = Object.values(state.applications).sort(
    (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime() || Number(b.id) - Number(a.id)
  );
  const isClosed = (a: Application) => a.state === "ACTIVE" && (a.stage === "REJECTED" || a.stage === "HIRED");
  const shown = apps.filter((a) =>
    filter === "ALL"
      ? true
      : filter === "ACTIVE"
        ? a.state === "ACTIVE" && !isClosed(a)
        : filter === "WITHDRAWN"
          ? a.state === "WITHDRAWN"
          : isClosed(a)
  );

  if (apps.length === 0) {
    return (
      <EmptyState
        icon="📨"
        title="No applications yet"
        text="When you apply for a job it appears here, with its status and exactly what you shared."
        action={
          <button type="button" className={btnPrimary} onClick={props.onBrowse}>
            Browse jobs
          </button>
        }
      />
    );
  }

  const counts: Record<Filter, number> = {
    ALL: apps.length,
    ACTIVE: apps.filter((a) => a.state === "ACTIVE" && !isClosed(a)).length,
    WITHDRAWN: apps.filter((a) => a.state === "WITHDRAWN").length,
    CLOSED: apps.filter(isClosed).length,
  };
  const labels: Record<Filter, string> = { ALL: "All", ACTIVE: "In progress", WITHDRAWN: "Withdrawn", CLOSED: "Completed" };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter applications">
        {(Object.keys(labels) as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
              filter === f ? "border-[#176b5b] bg-[#176b5b] text-white" : "border-[#cbdad7] bg-white text-[#183638]"
            }`}
          >
            {labels[f]} ({counts[f]})
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState icon="🗂" title={`No ${labels[filter].toLowerCase()} applications`} text="Try another filter." />
      ) : (
        shown.map((a) => (
          <ApplicationCard key={a.id} {...props} app={a} vacancy={byId.get(a.vacancyId)} highlighted={a.id === highlightId} />
        ))
      )}
    </div>
  );
}

function ApplicationCard({
  app,
  vacancy,
  now,
  highlighted,
  state,
  onOpenJob,
  onWithdraw,
  onViewSnapshot,
  onRespondInterest,
  onOpenChat,
}: ApplicationsTabProps & { app: Application; vacancy: Vacancy | undefined; highlighted: boolean }) {
  const [showTimeline, setShowTimeline] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlighted]);

  const withdrawn = app.state === "WITHDRAWN";
  const vacancyLive = vacancy ? isLive(vacancy, now) : false;
  const latest = app.submissions.at(-1)!;
  const chatKey = `app:${app.id}:rev:${app.submissionCount}`;
  const currentChat = state.conversations[chatKey];
  const olderChats = Object.values(state.conversations).filter(
    (c) => c.key.startsWith(`app:${app.id}:`) && c.key !== chatKey
  );
  const stageIndex = PROGRESS.indexOf(app.stage);

  return (
    <article
      ref={ref}
      className={`rounded-2xl border bg-white p-4 shadow-sm ${highlighted ? "border-[#176b5b] ring-2 ring-[#bfe3d5]" : "border-[#dce6e3]"}`}
      aria-label={`${app.vacancySummary.title} application`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => onOpenJob(app.vacancyId)}
            className="cursor-pointer text-left text-base font-bold text-[#1e3a5f] hover:underline"
          >
            {app.vacancySummary.title}
          </button>
          <div className="text-sm text-[#3d5856]">
            {app.vacancySummary.hirerName} · {app.vacancySummary.cityLabel}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <VerificationBadge mode={app.vacancySummary.representationMode} />
            {!vacancyLive && <span className="rounded-full bg-[#f2f4f4] px-2 py-0.5 text-[11px] font-semibold text-[#5b6b69]">Job closed</span>}
          </div>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <StageBadge stage={app.stage} withdrawn={withdrawn} />
          {app.viewedAt && !withdrawn && <span className="text-[11px] text-[#2456a6]">👁 Viewed by hirer</span>}
        </div>
      </div>

      {/* Progress tracker (stages from the hirer; VIEWED is only an indicator) */}
      {!withdrawn && app.stage !== "REJECTED" && (
        <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="Application progress">
          {PROGRESS.map((s, i) => (
            <li key={s} className="text-center">
              <div className={`h-1.5 rounded-full ${i <= stageIndex ? "bg-[#176b5b]" : "bg-[#e5eeeb]"}`} />
              <span className={`mt-1 block text-[10px] font-semibold sm:text-[11px] ${i <= stageIndex ? "text-[#176b5b]" : "text-[#8ca09d]"}`}>
                {STAGE_LABELS[s]}
              </span>
            </li>
          ))}
        </ol>
      )}
      {app.stage === "REJECTED" && !withdrawn && (
        <p className="mt-3 rounded-lg bg-[#fbeeee] px-3 py-2 text-sm text-[#b42332]">
          The hirer has decided not to move forward. Keep exploring — new jobs are added every day.
        </p>
      )}

      <div className="mt-3 text-xs text-[#657d7b]">
        Applied {formatDate(app.firstSubmittedAt)}
        {app.submissionCount > 1 && ` · applied ${app.submissionCount} times, latest ${formatDate(latest.submittedAt)}`} · Last update{" "}
        {formatDateTime(app.lastActivityAt)}
      </div>

      {/* Hirer interest */}
      {app.interest && (
        <div
          className={`mt-3 rounded-xl border px-3 py-2.5 text-sm ${
            app.interest.status === "PENDING" ? "border-[#bcd3f5] bg-[#eef4ff]" : "border-[#e5eeeb] bg-[#f6f9f8]"
          }`}
        >
          {app.interest.status === "PENDING" && !withdrawn ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#1e3a5f]">
                ⭐ <strong>{app.interest.initiatorName}</strong> is interested in your application.
              </span>
              <div className="flex gap-2">
                <button type="button" className={`${btnPrimary} px-3 py-1.5 text-xs`} onClick={() => onRespondInterest(app, "ACCEPT")}>
                  Accept &amp; chat
                </button>
                <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onRespondInterest(app, "REJECT")}>
                  Decline
                </button>
              </div>
            </div>
          ) : (
            <span className="text-[#3d5856]">
              Hirer interest: {app.interest.status === "ACCEPTED" ? "accepted" : app.interest.status === "REJECTED" ? "declined" : "pending"}
              {app.interest.respondedAt ? ` on ${formatDate(app.interest.respondedAt)}` : ""}.
              {app.interest.status === "REJECTED" && " Your application stays open."}
            </span>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onViewSnapshot(app)}>
          What I shared
        </button>
        {currentChat && (
          <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onOpenChat(chatKey)}>
            💬 {currentChat.readOnly ? "View chat" : "Open chat"}
          </button>
        )}
        {olderChats.map((c) => (
          <button key={c.key} type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onOpenChat(c.key)}>
            💬 Earlier chat (read-only)
          </button>
        ))}
        <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => setShowTimeline((s) => !s)} aria-expanded={showTimeline}>
          {showTimeline ? "Hide history" : "History"}
        </button>
        {canWithdraw(app) && (
          <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs text-[#b42332]`} onClick={() => onWithdraw(app)}>
            Withdraw
          </button>
        )}
        {withdrawn &&
          (vacancyLive ? (
            <button type="button" className={`${btnPrimary} px-3 py-1.5 text-xs`} onClick={() => onOpenJob(app.vacancyId, true)}>
              Apply again
            </button>
          ) : (
            <span className="self-center text-xs text-[#657d7b]">This job is closed, so you can&apos;t apply again.</span>
          ))}
      </div>

      {showTimeline && (
        <ol className="mt-3 space-y-1.5 border-l-2 border-[#e5eeeb] pl-4 text-xs text-[#3d5856]">
          {[...app.events].reverse().map((e) => (
            <li key={e.sequence}>
              <span className="font-semibold">{describeEvent(e.type, e.toValue)}</span>
              <span className="text-[#8ca09d]"> · {formatDateTime(e.occurredAt)}</span>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

function describeEvent(type: string, to?: string): string {
  switch (type) {
    case "SUBMITTED":
      return "You applied";
    case "REAPPLIED":
      return `You applied again (${to})`;
    case "WITHDRAWN":
      return "You withdrew your application";
    case "VIEWED":
      return "Hirer viewed your application";
    case "STAGE":
      return `Status: ${STAGE_LABELS[to as ApplicationStage] ?? to}`;
    case "INTEREST_SENT":
      return "Hirer showed interest";
    case "INTEREST_RESPONDED":
      return `You ${to === "ACCEPTED" ? "accepted" : "declined"} the hirer's interest`;
    default:
      return type;
  }
}
