"use client";

import { useState } from "react";
import { cityLabel } from "@/features/find-a-job/jobs/data/taxonomy";
import { errorCode, errorMessage } from "../services/errors";
import { scopedData } from "../services/htStore";
import {
  deleteDraft,
  STATUS_LABELS,
  transitionVacancy,
  VACANCY_VALIDITY_DAYS,
  type HirerCommand,
} from "../services/vacancyService";
import type { HirerVacancy, VacancyStatus } from "../types";
import type { Hub } from "./hubContext";
import { makeTransitionGuards, payText, VacancyPreview } from "./VacancyWizard";
import {
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  btnSmallPrimary,
  Chip,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorBanner,
  formatDate,
  InfoNote,
  SimulatedTag,
  StatTile,
  Tabs,
  VacancyStatusBadge,
  VerificationBadge,
} from "./ui";

type Filter = "ALL" | "DRAFT" | "PENDING_APPROVAL" | "PUBLISHED" | "PAUSED" | "REJECTED" | "ENDED";

const FILTERS: { id: Filter; label: string; match: (s: VacancyStatus) => boolean }[] = [
  { id: "ALL", label: "All", match: () => true },
  { id: "DRAFT", label: "Drafts", match: (s) => s === "DRAFT" },
  { id: "PENDING_APPROVAL", label: "Pending approval", match: (s) => s === "PENDING_APPROVAL" },
  { id: "PUBLISHED", label: "Published", match: (s) => s === "PUBLISHED" },
  { id: "PAUSED", label: "Paused", match: (s) => s === "PAUSED" },
  { id: "REJECTED", label: "Rejected", match: (s) => s === "REJECTED" },
  { id: "ENDED", label: "Closed, expired & restricted", match: (s) => ["CLOSED", "EXPIRED", "RESTRICTED"].includes(s) },
];

const PAUSE_REASON: Record<string, string> = {
  HIRER_PAUSED: "Paused by you",
  AUTHORIZATION_REVOKED: "Paused automatically: your company work-email authorization was revoked. Verify again to resume.",
  RELEASED_FROM_RESTRICTION: "Released from a policy restriction — resume when ready.",
};

export function vacancyStats(hub: Hub, v: HirerVacancy) {
  const apps = Object.values(hub.data.applications).filter((a) => a.vacancyId === v.id);
  return {
    total: apps.length,
    active: apps.filter((a) => a.state === "ACTIVE").length,
    unviewed: apps.filter((a) => a.state === "ACTIVE" && !a.viewedAt).length,
    hired: apps.filter((a) => a.stage === "HIRED").length,
  };
}

function useVacancyActions(hub: Hub) {
  const [confirm, setConfirm] = useState<{ v: HirerVacancy; command: HirerCommand | "DELETE" } | null>(null);
  const [error, setError] = useState<{ message: string; code: string | null } | null>(null);
  const guards = makeTransitionGuards(hub, () => setError(null));

  function run(v: HirerVacancy, command: HirerCommand | "DELETE") {
    setError(null);
    try {
      if (command === "DELETE") {
        hub.api.commit((s) => deleteDraft(s, hub.scope, v.id));
        hub.notify("Draft deleted.");
      } else {
        hub.api.commit((s) => {
          const latest = scopedData(s, hub.scope.contextId).vacancies[v.id];
          return transitionVacancy(s, hub.scope, v.id, latest.version, command, guards);
        });
        hub.notify(
          {
            SUBMIT: "Submitted for review — not published until approved.",
            PAUSE: "Vacancy paused. Applicants are not notified.",
            RESUME: "Vacancy resumed — no charge.",
            CLOSE: "Vacancy closed.",
            WITHDRAW_SUBMISSION: "",
          }[command]
        );
      }
    } catch (err) {
      if (errorCode(err) !== "READINESS_REQUIRED") setError({ message: errorMessage(err), code: errorCode(err) });
    }
    setConfirm(null);
  }

  const ask = (v: HirerVacancy, command: HirerCommand | "DELETE") => (command === "CLOSE" || command === "DELETE" ? setConfirm({ v, command }) : run(v, command));

  const ui = (
    <>
      {error && (
        <div className="space-y-2">
          <ErrorBanner message={error.message} onDismiss={() => setError(null)} />
          {error.code === "VERIFICATION_REQUIRED_TO_PUBLISH" && (
            <button type="button" className={btnSmall} onClick={hub.openVerify}>
              Verify work email
            </button>
          )}
        </div>
      )}
      {confirm && (
        <ConfirmDialog
          title={confirm.command === "CLOSE" ? "Close this vacancy?" : "Delete this draft?"}
          confirmLabel={confirm.command === "CLOSE" ? "Close vacancy" : "Delete draft"}
          danger
          onClose={() => setConfirm(null)}
          onConfirm={() => run(confirm.v, confirm.command)}
        >
          {confirm.command === "CLOSE" ? (
            <p>
              “{confirm.v.fields.title}” will stop accepting applications. Closed vacancies can’t be reopened. Existing applicants stay in your tracker
              and receive one closure update.
            </p>
          ) : (
            <p>“{confirm.v.fields.title}” has never been submitted and will be deleted.</p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
  return { ask, ui };
}

function VacancyActions({ hub, v, ask, onDetails }: { hub: Hub; v: HirerVacancy; ask: (v: HirerVacancy, c: HirerCommand | "DELETE") => void; onDetails: () => void }) {
  const s = v.status;
  return (
    <div className="flex flex-wrap gap-1.5">
      <button type="button" className={btnSmall} onClick={onDetails}>
        Details
      </button>
      {["DRAFT", "REJECTED", "PENDING_APPROVAL", "PUBLISHED", "PAUSED"].includes(s) && (
        <button type="button" className={btnSmall} onClick={() => hub.openVacancyWizard(v.id)}>
          Edit
        </button>
      )}
      {(s === "DRAFT" || s === "REJECTED") && (
        <button type="button" className={btnSmallPrimary} onClick={() => hub.openVacancyWizard(v.id)}>
          {s === "REJECTED" ? "Fix & resubmit" : "Review & submit"}
        </button>
      )}
      {s === "PUBLISHED" && (
        <button type="button" className={btnSmall} onClick={() => ask(v, "PAUSE")}>
          Pause
        </button>
      )}
      {s === "PAUSED" && (
        <button type="button" className={btnSmallPrimary} onClick={() => ask(v, "RESUME")}>
          Resume
        </button>
      )}
      {(s === "PUBLISHED" || s === "PAUSED") && (
        <button type="button" className={btnSmallDanger} onClick={() => ask(v, "CLOSE")}>
          Close
        </button>
      )}
      {s === "PENDING_APPROVAL" && (
        <button type="button" className={btnSmall} disabled title="Withdrawing a submission is pending a Product decision.">
          Withdraw submission
        </button>
      )}
      {s === "DRAFT" && v.approvedRevision == null && (
        <button type="button" className={btnSmallDanger} onClick={() => ask(v, "DELETE")}>
          Delete
        </button>
      )}
      {vacancyStats(hub, v).total > 0 && (
        <button type="button" className={btnSmall} onClick={() => hub.goTab("applicants")}>
          Applicants
        </button>
      )}
    </div>
  );
}

export function VacancyDetailDialog({ hub, vacancyId, onClose }: { hub: Hub; vacancyId: string; onClose: () => void }) {
  const v = hub.data.vacancies[vacancyId];
  const { ask, ui } = useVacancyActions(hub);
  if (!v) return null;
  const st = vacancyStats(hub, v);
  return (
    <Dialog title={v.fields.title} onClose={onClose} variant="sheet">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <VacancyStatusBadge status={v.status} />
          <VerificationBadge mode={v.representationMode} />
          <span className="text-[11px] text-[#657d7b]">
            ID {v.id} · Revision {v.materialRevision}
            {v.approvedRevision ? ` · Approved revision ${v.approvedRevision}` : ""}
          </span>
        </div>
        {ui}
        {v.status === "REJECTED" && v.rejectionReason && (
          <InfoNote tone="amber">
            <b>Rejected:</b> {v.rejectionReason}. Edit the vacancy and resubmit — resubmission creates a new revision.
          </InfoNote>
        )}
        {v.status === "PENDING_APPROVAL" && <InfoNote tone="amber">Waiting for review of revision {v.materialRevision}. It is not visible to candidates yet.</InfoNote>}
        {v.status === "PAUSED" && v.pauseReason && <InfoNote>{PAUSE_REASON[v.pauseReason] ?? v.pauseReason}</InfoNote>}
        {v.status === "RESTRICTED" && <InfoNote tone="amber">Restricted under policy review ({v.restriction?.reference}). You can’t edit or resume it until it is released.</InfoNote>}
        {v.status === "EXPIRED" && <InfoNote>Expired {formatDate(v.expiresAt)}. Expired vacancies can’t be reactivated — post a new one.</InfoNote>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile label="Applicants" value={st.total} />
          <StatTile label="Not viewed" value={st.unviewed} />
          <StatTile label="Hired" value={st.hired} />
          <StatTile label="Views" value={v.views} hint="Simulated" />
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-[#3d5856]">
          <dt className="font-semibold">Posted as</dt>
          <dd>{v.hirerLabel}</dd>
          <dt className="font-semibold">Published</dt>
          <dd>{formatDate(v.publishedAt)}</dd>
          <dt className="font-semibold">Expires</dt>
          <dd>{v.expiresAt ? formatDate(v.expiresAt) : `${VACANCY_VALIDITY_DAYS} days after approval`}</dd>
          <dt className="font-semibold">Last updated</dt>
          <dd>{formatDate(v.updatedAt, true)}</dd>
        </dl>
        <VacancyActions hub={hub} v={v} ask={ask} onDetails={() => undefined} />
        <VacancyPreview f={v.fields} />

        <section className="rounded-2xl border border-dashed border-[#cbdad7] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1e3a5f]">🚀 Job Boost</h3>
            <Chip tone="amber">Awaiting approval</Chip>
          </div>
          <p className="mt-1 text-xs text-[#657d7b]">
            {v.status === "PUBLISHED"
              ? "Boosting is not available yet. Price, duration and checkout are awaiting Payments, Finance, Legal and Product approval."
              : "Only published vacancies can be boosted."}
          </p>
          <button type="button" className={`${btnSmall} mt-2`} disabled>
            Boost checkout disabled
          </button>
        </section>

        <section>
          <h3 className="text-sm font-bold text-[#1e3a5f]">History</h3>
          <ol className="mt-2 space-y-1.5 border-l-2 border-[#dce6e3] pl-3">
            {[...v.events].reverse().map((e) => (
              <li key={e.seq} className="text-xs text-[#3d5856]">
                <span className="font-semibold text-[#183638]">{e.type.replace(/_/g, " ").toLowerCase()}</span>
                {e.to && e.from !== e.to ? ` → ${STATUS_LABELS[e.to]}` : ""} · {e.actor} · {formatDate(e.at, true)}
                {e.note && <span className="block text-[#657d7b]">{e.note}</span>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Dialog>
  );
}

export function JobsTab({ hub }: { hub: Hub }) {
  const { data } = hub;
  const [filter, setFilter] = useState<Filter>("ALL");
  const [detailId, setDetailId] = useState<string | null>(null);
  const { ask, ui } = useVacancyActions(hub);
  const vacancies = Object.values(data.vacancies).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const shown = vacancies.filter((v) => FILTERS.find((f) => f.id === filter)!.match(v.status));
  const count = (s: VacancyStatus) => vacancies.filter((v) => v.status === s).length;



  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <StatTile label="Published" value={count("PUBLISHED")} onClick={() => setFilter("PUBLISHED")} />
        <StatTile label="Pending approval" value={count("PENDING_APPROVAL")} onClick={() => setFilter("PENDING_APPROVAL")} />
        <StatTile label="Drafts" value={count("DRAFT")} onClick={() => setFilter("DRAFT")} />
        <StatTile label="Paused" value={count("PAUSED")} onClick={() => setFilter("PAUSED")} />
        <StatTile label="Applicants" value={Object.values(data.applications).filter((a) => a.state === "ACTIVE").length} onClick={() => hub.goTab("applicants")} />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1e3a5f]">My vacancies</h3>
          <button type="button" className={btnPrimary} onClick={() => hub.openVacancyWizard(null)}>
            + Post a job
          </button>
        </div>
        <Tabs label="Vacancy status" tabs={FILTERS.map((f) => ({ id: f.id, label: f.label }))} active={filter} onChange={setFilter} />
        {ui}
        {shown.length === 0 ? (
          <EmptyState
            icon="📋"
            title={vacancies.length ? "No vacancies with this status" : "No vacancies yet"}
            text={vacancies.length ? "Choose another status filter." : "Post a job to receive applications. Vacancies are reviewed before they go live."}
            action={
              vacancies.length ? undefined : (
                <button type="button" className={btnPrimary} onClick={() => hub.openVacancyWizard(null)}>
                  + Post a job
                </button>
              )
            }
          />
        ) : (
          <ul className="space-y-2">
            {shown.map((v) => {
              const st = vacancyStats(hub, v);
              return (
                <li key={v.id} className="rounded-2xl border border-[#dce6e3] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button type="button" className="cursor-pointer text-left text-base font-bold text-[#183638] hover:underline" onClick={() => setDetailId(v.id)}>
                        {v.fields.title}
                      </button>
                      <p className="text-xs text-[#657d7b]">
                        {v.fields.city ? cityLabel(v.fields.city) : "Remote"} · {payText(v.fields)} · updated {formatDate(v.updatedAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VacancyStatusBadge status={v.status} />
                      {v.representationMode !== "PERSONAL" && <VerificationBadge mode={v.representationMode} />}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#3d5856]">
                    <span>👥 {st.total} applicant(s)</span>
                    {st.unviewed > 0 && <span className="font-semibold text-[#2456a6]">● {st.unviewed} new</span>}
                    <span>👁 {v.views} views</span>
                    <span>Revision {v.materialRevision}</span>
                    {v.status === "REJECTED" && <span className="font-semibold text-[#b42332]">Rejected: {v.rejectionReason?.split(" — ")[0]}</span>}
                    {v.status === "PAUSED" && v.pauseReason === "AUTHORIZATION_REVOKED" && <span className="font-semibold text-[#b42332]">Authorization revoked</span>}
                  </div>
                  <div className="mt-3">
                    <VacancyActions hub={hub} v={v} ask={ask} onDetails={() => setDetailId(v.id)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex justify-center">
        <SimulatedTag label="Approval is simulated in “Simulation controls”" />
      </div>

      {detailId && <VacancyDetailDialog hub={hub} vacancyId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
