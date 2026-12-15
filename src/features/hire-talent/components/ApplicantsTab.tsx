"use client";

import { useState } from "react";
import { TALENT_BY_ID } from "../data/mockCandidates";
import {
  addPrivateNote,
  allowedStages,
  MAX_PRIOR_REVISIONS,
  memberLabel,
  publishStage,
  reassignRecruiter,
  sendApplicationInterest,
  simulateInterestResponse,
  teamFor,
} from "../services/applicantService";
import { quoteFixed, TEST_TARIFF } from "../services/creditService";
import { errorCode, errorMessage } from "../services/errors";
import { isFindJobCandidate } from "../services/findJobBridge";
import { payerAccount } from "../services/htStore";
import type { ApplicationStage, HirerApplication } from "../types";
import type { Hub } from "./hubContext";
import { VideoThumb } from "./SavedVideo";

/** Applicants' profiles are free: "View full profile" in their video opens the applicant profile, not the paid one. */
function applicantProfileHub(hub: Hub): Hub {
  return { ...hub, openWatchedProfile: (id) => hub.openApplicantProfile(id) };
}
import {
  Avatar,
  btnPrimary,
  btnSmall,
  btnSmallPrimary,
  Chip,
  Dialog,
  EmptyState,
  ErrorBanner,
  formatDate,
  InfoNote,
  inputClass,
  SimulatedTag,
  StageBadge,
} from "./ui";

const STAGE_TEXT: Record<ApplicationStage, string> = {
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  SELECTED: "Selected",
  REJECTED: "Not selected",
  HIRED: "Hired",
};

export function ApplicantDialog({ hub, applicationId, onClose }: { hub: Hub; applicationId: string; onClose: () => void }) {
  const { api, accountKey, scope, data } = hub;
  const a = data.applications[applicationId];
  const [openedVersion, setOpenedVersion] = useState(a?.version ?? 0);
  const [openedRevision, setOpenedRevision] = useState(a?.activeRevision ?? 1);
  const [selectedRevision, setSelectedRevision] = useState<number | null>(null);
  const [stage, setStage] = useState<ApplicationStage | "">("");
  const [joining, setJoining] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ message: string; code: string | null } | null>(null);
  const [confirmInterest, setConfirmInterest] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!a) return null;
  const c = TALENT_BY_ID.get(a.candidateId);
  const v = data.vacancies[a.vacancyId];
  const stale = openedVersion !== a.version || openedRevision !== a.activeRevision;
  const revisions = [...a.submissions].sort((x, y) => y.revision - x.revision).slice(0, MAX_PRIOR_REVISIONS + 1);
  const shownRevision = selectedRevision ?? a.activeRevision;
  const snapshot = a.submissions.find((s) => s.revision === shownRevision) ?? a.submissions[a.submissions.length - 1];
  const options = allowedStages(a);
  const conversation = data.conversations[`app:${a.id}`];
  const fail = (err: unknown) => setError({ message: errorMessage(err), code: errorCode(err) });
  const canAct = a.assignedTo === "me";

  function refresh() {
    setOpenedVersion(a.version);
    setOpenedRevision(a.activeRevision);
    setSelectedRevision(null);
    setError(null);
  }

  function updateStage() {
    setError(null);
    if (!stage) return setError({ message: "Choose a new status.", code: null });
    try {
      api.commit((s) => publishStage(s, scope, a.id, { expectedVersion: openedVersion, revision: openedRevision, stage, joiningConfirmed: joining }));
      setOpenedVersion(a.version + 1);
      setStage("");
      setJoining(false);
      hub.notify(`Status updated to ${STAGE_TEXT[stage]}. The candidate sees this update.`);
    } catch (err) {
      fail(err);
    }
  }

  function sendInterest() {
    setBusy(true);
    setError(null);
    window.setTimeout(() => {
      try {
        const out = { state: "" };
        api.commit((s) => {
          const r = sendApplicationInterest(accountKey, s, scope, a.id, { expectedVersion: openedVersion, revision: openedRevision, priceRevision: s.demo.priceRevision });
          out.state = r.result.operation.state;
          return r.state;
        });
        if (out.state === "COMPLETED") {
          setOpenedVersion((x) => x + 1);
          hub.notify("Interest sent. The candidate can accept or decline.");
        } else setError({ message: "The charge failed and was reversed. Interest was not sent.", code: null });
      } catch (err) {
        fail(err);
      }
      setConfirmInterest(false);
      setBusy(false);
    }, 400);
  }

  const balance = payerAccount(api.state, scope.payerId).balance;

  return (
    <Dialog title={c?.details.fullName ?? "Applicant"} variant="sheet" onClose={onClose}>
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          {c?.videoResume ? <VideoThumb hub={applicantProfileHub(hub)} candidate={c} /> : <Avatar name={c?.details.fullName ?? "?"} size={48} />}
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#183638]">{v?.fields.title ?? "Vacancy"}</p>
            <p className="text-[11px] text-[#657d7b]">
              Application #{a.id} · Active submission revision {a.activeRevision} · Applied {formatDate(a.submissions[0]?.submittedAt)}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StageBadge stage={a.stage} withdrawn={a.state === "WITHDRAWN"} />
              {a.viewedAt && <Chip>Viewed</Chip>}
              {a.interest && <Chip tone={a.interest.status === "ACCEPTED" ? "teal" : a.interest.status === "REJECTED" ? "neutral" : "blue"}>Interest: {a.interest.status.toLowerCase()}</Chip>}
              {scope.mode === "OFFICIAL" && <Chip>Assigned: {memberLabel(scope, a.assignedTo)}</Chip>}
            </div>
            {c && a.state === "ACTIVE" && (
              <button type="button" className={`${btnSmall} mt-2.5`} onClick={() => hub.openApplicantProfile(a.candidateId)}>
                View candidate profile · free
              </button>
            )}
          </div>
        </div>

        {stale && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f0dca8] bg-[#fdf7e6] px-3 py-2 text-xs text-[#7a5b12]">
            <span>This application changed since you opened it (e.g. a new revision or update). Actions use the version you opened and will be refused.</span>
            <button type="button" className={btnSmall} onClick={refresh}>
              Refresh
            </button>
          </div>
        )}
        {error && <ErrorBanner message={error.message} onDismiss={() => setError(null)} />}
        {a.state === "WITHDRAWN" && <InfoNote>The candidate withdrew this application. You can read it, but no actions are possible.</InfoNote>}
        {!canAct && <InfoNote tone="amber">Assigned to {memberLabel(scope, a.assignedTo)}. Only the assigned recruiter can update status, notes or interest.</InfoNote>}

        {/* Snapshot */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1e3a5f]">Application snapshot</h3>
            {revisions.length > 1 && (
              <select
                aria-label="Submission revision"
                value={shownRevision}
                onChange={(e) => setSelectedRevision(Number(e.target.value))}
                className={`${inputClass()} w-auto cursor-pointer py-1 text-xs`}
              >
                {revisions.map((r) => (
                  <option key={r.revision} value={r.revision}>
                    Revision {r.revision}
                    {r.revision === a.activeRevision ? " (current)" : " (previous)"} · {formatDate(r.submittedAt)}
                  </option>
                ))}
              </select>
            )}
          </div>
          {shownRevision !== a.activeRevision && <p className="mt-1 text-[11px] font-semibold text-[#7a5b12]">Previous revision — read-only. Status and interest apply to the current revision.</p>}
          <dl className="mt-3 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-xs">
            {snapshot.fields.map((f) => (
              <div key={f.id} className="contents">
                <dt className="font-semibold text-[#657d7b]">{f.label}</dt>
                <dd className="text-[#183638]">{f.value || "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[10px] text-[#8ca09d]">
            Submitted {formatDate(snapshot.submittedAt, true)} · snapshot {snapshot.snapshotHash} · Snapshots never change when the candidate edits their profile.
          </p>
        </section>

        {/* Status */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <h3 className="text-sm font-bold text-[#1e3a5f]">Update status</h3>
          {options.length === 0 ? (
            <p className="mt-2 text-xs text-[#657d7b]">{a.state === "WITHDRAWN" ? "Withdrawn applications can’t be updated." : `${STAGE_TEXT[a.stage]} is final.`}</p>
          ) : (
            <div className="mt-2 space-y-2">
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="New status"
                  value={stage}
                  onChange={(e) => {
                    setStage(e.target.value as ApplicationStage);
                    setJoining(false);
                  }}
                  disabled={!canAct}
                  className={`${inputClass()} w-auto cursor-pointer`}
                >
                  <option value="">Select new status</option>
                  {options.map((o) => (
                    <option key={o} value={o}>
                      {STAGE_TEXT[o]}
                    </option>
                  ))}
                </select>
                <button type="button" className={btnSmallPrimary} onClick={updateStage} disabled={!canAct || !stage}>
                  Update
                </button>
              </div>
              {stage === "HIRED" && (
                <label className="flex cursor-pointer items-start gap-2 text-xs text-[#183638]">
                  <input type="checkbox" className="mt-0.5 accent-[#176b5b]" checked={joining} onChange={(e) => setJoining(e.target.checked)} />I confirm the candidate has joined. (Recorded with your name and the time.)
                </label>
              )}
              <p className="text-[11px] text-[#657d7b]">Status moves forward only. “Not selected” and “Hired” are final. Interviews and offers are arranged in chat.</p>
            </div>
          )}
          {a.joining && <p className="mt-2 text-xs font-semibold text-[#176b5b]">✓ Joining confirmed by {a.joining.confirmedBy} on {formatDate(a.joining.confirmedAt, true)}</p>}
        </section>

        {/* Interest + chat */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1e3a5f]">Interest &amp; chat</h3>
            {conversation && (
              <button type="button" className={btnSmall} onClick={() => hub.openChat(conversation.key)}>
                💬 Open chat
              </button>
            )}
          </div>
          {a.interest ? (
            <div className="mt-2 space-y-2 text-xs text-[#3d5856]">
              <p>
                Interest sent {formatDate(a.interest.sentAt, true)} for revision {a.interest.revision} — <b>{a.interest.status.toLowerCase()}</b>
                {a.interest.status === "REJECTED" && " (the candidate declined; the application itself stays open)"}.
              </p>
              {a.interest.status === "PENDING" && isFindJobCandidate(a.candidateId) && (
                <p className="text-[#657d7b]">Waiting for {c?.details.fullName ?? "the candidate"} to reply in Find a Job.</p>
              )}
              {a.interest.status === "PENDING" && !isFindJobCandidate(a.candidateId) && (
                <div className="flex flex-wrap items-center gap-2">
                  <SimulatedTag label="Candidate response" />
                  <button type="button" className={btnSmall} onClick={() => api.commit((s) => simulateInterestResponse(s, scope, a.id, true))}>
                    Accept
                  </button>
                  <button type="button" className={btnSmall} onClick={() => api.commit((s) => simulateInterestResponse(s, scope, a.id, false))}>
                    Decline
                  </button>
                </div>
              )}
              {!conversation && a.interest.status !== "ACCEPTED" && <p className="text-[#657d7b]">Chat opens when the candidate accepts your interest.</p>}
            </div>
          ) : confirmInterest ? (
            <div className="mt-2 rounded-xl border border-[#bcd3f5] bg-[#eef4ff] p-3 text-xs text-[#2456a6]">
              <p>
                Send interest for <b>{quoteFixed(api.state, "APPLICATION_INTEREST", `int:${a.id}`).units} mock credits</b> ({scope.payerLabel}, balance {balance}). One interest per application.
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" className={btnSmallPrimary} onClick={sendInterest} disabled={busy}>
                  {busy ? "Sending…" : "Confirm"}
                </button>
                <button type="button" className={btnSmall} onClick={() => setConfirmInterest(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={btnPrimary}
                disabled={!canAct || a.state !== "ACTIVE"}
                onClick={() => {
                  setError(null);
                  if (!api.state.demo.testPricingEnabled) {
                    setError({ message: "Sending interest is a paid action and the price policy is awaiting approval. Turn on the test-only mock tariff in Credits to try it.", code: "PRODUCT_DISABLED" });
                    return;
                  }
                  setConfirmInterest(true);
                }}
              >
                I’m interested · {TEST_TARIFF.applicationInterest} credits
              </button>
              <span className="text-[11px] text-[#657d7b]">Lets the candidate know you’d like to talk. Chat opens if they accept.</span>
            </div>
          )}
        </section>

        {/* Assignment */}
        {scope.mode === "OFFICIAL" && (
          <section className="rounded-2xl border border-[#dce6e3] p-4">
            <h3 className="text-sm font-bold text-[#1e3a5f]">Recruiter assignment</h3>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select
                aria-label="Assign recruiter"
                value={a.assignedTo}
                disabled={!scope.membership?.isAdmin}
                onChange={(e) => {
                  try {
                    api.commit((s) => reassignRecruiter(s, scope, a.id, a.version, e.target.value));
                    if (openedVersion === a.version) setOpenedVersion(a.version + 1);
                    hub.notify(`Assigned to ${memberLabel(scope, e.target.value)}.`);
                  } catch (err) {
                    fail(err);
                  }
                }}
                className={`${inputClass()} w-auto cursor-pointer`}
              >
                {teamFor(scope).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-[#657d7b]">{scope.membership?.isAdmin ? "Organization admins can reassign. The previous recruiter loses access immediately." : "Only organization admins can reassign."}</span>
            </div>
          </section>
        )}

        {/* Notes */}
        <section className="rounded-2xl border border-[#dce6e3] p-4">
          <h3 className="text-sm font-bold text-[#1e3a5f]">Private notes</h3>
          <p className="text-[11px] text-[#657d7b]">Visible only in this hiring context — never to the candidate.</p>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                api.commit((s) => addPrivateNote(s, scope, a.id, note));
                setNote("");
              } catch (err) {
                fail(err);
              }
            }}
          >
            <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Add a private note" className={inputClass()} disabled={!canAct} />
            <button type="submit" className={btnSmall} disabled={!canAct || !note.trim()}>
              Add
            </button>
          </form>
          <ul className="mt-2 space-y-1.5">
            {a.notes.map((n) => (
              <li key={n.id} className="rounded-lg bg-[#f6f9f8] px-3 py-2 text-xs text-[#3d5856]">
                {n.text}
                <span className="block text-[10px] text-[#8ca09d]">
                  {n.author} · {formatDate(n.at, true)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="text-sm font-bold text-[#1e3a5f]">Submission history</h3>
          <ol className="mt-2 space-y-1.5 border-l-2 border-[#dce6e3] pl-3">
            {[...a.events].reverse().map((e) => (
              <li key={e.seq} className="text-xs text-[#3d5856]">
                <span className="font-semibold text-[#183638]">{e.type.replace(/_/g, " ").toLowerCase()}</span> · {e.actor} · {formatDate(e.at, true)}
                {e.detail && <span className="block text-[#657d7b]">{e.detail}</span>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Dialog>
  );
}

export function ApplicantsTab({ hub }: { hub: Hub }) {
  const { data, scope } = hub;
  const applicantHub = applicantProfileHub(hub);
  const [vacancyId, setVacancyId] = useState("");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<ApplicationStage | "">("");
  const [state, setState] = useState<"ACTIVE" | "WITHDRAWN" | "">("ACTIVE");
  const [onlyNew, setOnlyNew] = useState(false);
  const [assignee, setAssignee] = useState("");
  const apps: HirerApplication[] = Object.values(data.applications).sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
  const vacancies = Object.values(data.vacancies).filter((v) => apps.some((a) => a.vacancyId === v.id) || v.status === "PUBLISHED");
  const q = query.trim().toLowerCase();
  const shown = apps.filter((a) => {
    const c = TALENT_BY_ID.get(a.candidateId);
    if (vacancyId && a.vacancyId !== vacancyId) return false;
    if (stage && a.stage !== stage) return false;
    if (state && a.state !== state) return false;
    if (onlyNew && a.viewedAt) return false;
    if (assignee && a.assignedTo !== assignee) return false;
    if (q && !`${c?.details.fullName} ${c?.details.designation} ${c?.details.skills.join(" ")}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (apps.length === 0) {
    return (
      <EmptyState
        icon="📥"
        title="No applicants yet"
        text="When candidates apply to your published vacancies they appear here. In this demo, use “Simulation controls → Simulate an application” on a published vacancy."
        action={
          <button type="button" className={btnSmall} onClick={() => hub.goTab("jobs")}>
            Go to vacancies
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search applicants" aria-label="Search applicants" className={`${inputClass()} col-span-2 md:col-span-1 xl:col-span-2`} />
        <select aria-label="Vacancy" value={vacancyId} onChange={(e) => setVacancyId(e.target.value)} className={`${inputClass()} cursor-pointer`}>
          <option value="">All vacancies</option>
          {vacancies.map((v) => (
            <option key={v.id} value={v.id}>
              {v.fields.title}
            </option>
          ))}
        </select>
        <select aria-label="Status" value={stage} onChange={(e) => setStage(e.target.value as ApplicationStage | "")} className={`${inputClass()} cursor-pointer`}>
          <option value="">Any status</option>
          {(Object.keys(STAGE_TEXT) as ApplicationStage[]).map((s) => (
            <option key={s} value={s}>
              {STAGE_TEXT[s]}
            </option>
          ))}
        </select>
        <select aria-label="Application state" value={state} onChange={(e) => setState(e.target.value as "ACTIVE" | "WITHDRAWN" | "")} className={`${inputClass()} cursor-pointer`}>
          <option value="ACTIVE">Active</option>
          <option value="WITHDRAWN">Withdrawn</option>
          <option value="">All</option>
        </select>
        {scope.mode === "OFFICIAL" ? (
          <select aria-label="Assigned to" value={assignee} onChange={(e) => setAssignee(e.target.value)} className={`${inputClass()} cursor-pointer`}>
            <option value="">Anyone</option>
            {teamFor(scope).map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        ) : (
          <label className="flex items-center gap-2 text-xs text-[#3d5856]">
            <input type="checkbox" className="accent-[#176b5b]" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} />
            Not viewed only
          </label>
        )}
      </div>
      {shown.length === 0 ? (
        <EmptyState icon="🔍" title="No applicants match" text="Change the filters to see more applicants." />
      ) : (
        <ul className="space-y-2">
          {shown.map((a) => {
            const c = TALENT_BY_ID.get(a.candidateId);
            const v = data.vacancies[a.vacancyId];
            return (
              <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-[#dce6e3] bg-white p-3 transition hover:border-[#176b5b]">
                {c?.videoResume && <VideoThumb hub={applicantHub} candidate={c} size="sm" />}
                <button type="button" onClick={() => hub.openApplicant(a.id)} className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-3 text-left">
                  {!c?.videoResume && <Avatar name={c?.details.fullName ?? "?"} size={38} />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      {!a.viewedAt && a.state === "ACTIVE" && <span className="h-2 w-2 rounded-full bg-[#2563eb]" aria-label="Not viewed" />}
                      <span className="truncate text-sm font-bold text-[#183638]">{c?.details.fullName}</span>
                    </span>
                    <span className="block truncate text-xs text-[#657d7b]">
                      {v?.fields.title} · revision {a.activeRevision}
                      {a.submissions.length > 1 ? ` (${a.submissions.length} submissions)` : ""} · {formatDate(a.lastActivityAt, true)}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    <StageBadge stage={a.stage} withdrawn={a.state === "WITHDRAWN"} />
                    {a.interest && <Chip tone="blue">Interest {a.interest.status.toLowerCase()}</Chip>}
                    {scope.mode === "OFFICIAL" && a.assignedTo !== "me" && <Chip>{memberLabel(scope, a.assignedTo).split(" ·")[0]}</Chip>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
