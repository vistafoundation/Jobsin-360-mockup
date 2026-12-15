"use client";

import { useState } from "react";
import { ResumeDocument } from "../../components/ResumeDocument";
import { btnPrimary, btnSecondary } from "../../components/ui";
import type { ProfessionalProfileRecord, WizardStep } from "../../types";
import {
  buildSharingPreview,
  CONSENT_POLICY_VERSION,
  preflight,
  RecruitmentError,
  submitApplication,
} from "../services/applicationService";
import { getCareerSnapshot } from "../services/careerStore";
import type { Application, CareerState, SharingPreview, Vacancy } from "../types";
import { formatDate, newIdempotencyKey } from "../utils/jobFormat";
import { ErrorBanner, SimulatedTag, Spinner, StageBadge } from "./parts";

interface ApplyPanelProps {
  accountKey: string;
  vacancy: Vacancy;
  record: ProfessionalProfileRecord;
  state: CareerState;
  application?: Application;
  now: number;
  /** Starts in the consent step (used when returning from profile completion). */
  startApplying?: boolean;
  onCommit: (next: CareerState) => void;
  onCompleteProfile: (step: WizardStep) => void;
  onViewApplication: (appId: string) => void;
}

type Phase = "idle" | "apply" | "done";

export function ApplyPanel(props: ApplyPanelProps) {
  const { vacancy, record, application, now } = props;
  const [phase, setPhase] = useState<Phase>(props.startApplying ? "apply" : "idle");
  const [doneInfo, setDoneInfo] = useState<{ appId: string; reapplied: boolean } | null>(null);

  if (phase === "done" && doneInfo) {
    return (
      <div className="rounded-2xl border border-[#bfe3d5] bg-[#e8f5ef] p-4" role="status">
        <div className="text-base font-bold text-[#176b5b]">
          ✓ {doneInfo.reapplied ? "You have applied again" : "Application submitted"}
        </div>
        <p className="mt-1 text-sm text-[#245d52]">
          {vacancy.hirerName} can now review the details you chose to share. A copy of exactly what was shared is kept with your
          application and won&apos;t change if you edit your profile later.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => props.onViewApplication(doneInfo.appId)}>
            Track in My Applications
          </button>
        </div>
      </div>
    );
  }

  const live = vacancy.status === "PUBLISHED" && new Date(vacancy.expiresAt).getTime() > now;
  const active = application?.state === "ACTIVE";

  if (active && application) {
    return (
      <div className="rounded-2xl border border-[#dce6e3] bg-[#f6f9f8] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-[#183638]">You applied on {formatDate(application.submissions.at(-1)!.submittedAt)}</span>
          <StageBadge stage={application.stage} />
        </div>
        <p className="mt-1 text-xs text-[#657d7b]">One application per job. You can withdraw it from My Applications while it is still in progress.</p>
        <button type="button" className={`${btnSecondary} mt-3`} onClick={() => props.onViewApplication(application.id)}>
          View application
        </button>
      </div>
    );
  }

  if (!live) {
    return (
      <div className="rounded-2xl border border-[#f0dca8] bg-[#fdf7e6] p-4 text-sm text-[#7a5b12]">
        This job is no longer accepting applications.
      </div>
    );
  }

  const pf = preflight(vacancy, record, now);
  const requiredStep = pf.missing.some(item => item !== "textResume") ? 1 : 3;
  function beginApplying() {
    if (pf.ready) setPhase("apply");
    else if (pf.missing.length) props.onCompleteProfile(requiredStep);
  }

  if (phase === "idle") {
    return (
      <div className="rounded-2xl border border-[#dce6e3] bg-[#f6f9f8] p-4">
        {application?.state === "WITHDRAWN" && (
          <p className="mb-2 text-sm text-[#3d5856]">
            You withdrew your application. You can apply again — the hirer will receive a fresh copy of the details you choose now.
          </p>
        )}
        <p className="text-sm text-[#3d5856]">
          Your authorised professional details and Text Resume will be shared with <strong>{vacancy.hirerName}</strong>. You choose
          optional details before sending. <strong>Applying is free.</strong>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className={btnPrimary} onClick={beginApplying}>
            {application?.state === "WITHDRAWN" ? "Apply again · free" : "Interested · Apply free"}
          </button>
          <button type="button" className="cursor-pointer text-xs font-bold text-[#176b5b] underline" onClick={beginApplying}>
            Manage what is shared
          </button>
        </div>
      </div>
    );
  }

  if (!pf.ready) {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p role="status" className="text-sm text-amber-900">
        {requiredStep === 1 ? "Complete your professional details before applying." : "Confirm your Text Resume before applying."}
      </p>
      <button type="button" className={`${btnPrimary} mt-3`} onClick={beginApplying}>
        {requiredStep === 1 ? "Open Professional Details" : "Open Text Resume"}
      </button>
    </div>;
  }

  return (
    <ConsentStep
      {...props}
      onCancel={() => setPhase("idle")}
      onDone={(appId, reapplied) => {
        setDoneInfo({ appId, reapplied });
        setPhase("done");
      }}
    />
  );
}

// ───────────── Sharing preview + consent + submit ─────────────

function ConsentStep(
  props: ApplyPanelProps & { onCancel: () => void; onDone: (appId: string, reapplied: boolean) => void }
) {
  const { accountKey, vacancy, record, state, now } = props;
  const [preview, setPreview] = useState<SharingPreview>(() => buildSharingPreview(vacancy, record, state, now));
  const [selected, setSelected] = useState<string[]>(preview.defaultSelectedIds);
  const [remember, setRemember] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [showResume, setShowResume] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [idemKey] = useState(newIdempotencyKey);

  async function submit() {
    if (!agreed) {
      setError("Please confirm that you agree to share these details.");
      return;
    }
    setBusy(true);
    setError("");
    await new Promise((r) => window.setTimeout(r, 700)); // simulated network latency
    try {
      const current = getCareerSnapshot(accountKey);
      const result = await submitApplication(current, {
        vacancy,
        record,
        preview,
        selectedOptionalFieldIds: selected,
        idempotencyKey: idemKey,
        now: Date.now(),
      });
      let next = result.state;
      if (remember) {
        next = { ...next, sharingPreference: { version: next.sharingPreference.version + 1, optionalFieldIds: selected } };
      }
      props.onCommit(next);
      props.onDone(result.applicationId, result.reapplied);
    } catch (e) {
      if (e instanceof RecruitmentError && e.code === "SHARING_SELECTION_STALE") {
        const fresh = buildSharingPreview(vacancy, record, getCareerSnapshot(accountKey), Date.now());
        const available = new Set(fresh.optionalFields.filter((f) => f.available).map((f) => f.id));
        setPreview(fresh);
        setSelected((s) => s.filter((id) => available.has(id)));
        setAgreed(false);
      }
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id: string, on: boolean) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));

  return (
    <div className="space-y-4 rounded-2xl border border-[#cfe2dd] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#183638]">Review what you&apos;ll share</h3>
          <p className="text-xs text-[#657d7b]">
            Shared with <strong>{preview.recipient.name}</strong>
            {preview.recipient.kind === "PERSONAL_HIRER" ? " (personal hirer)" : ""} for this job only. Applying is free.
          </p>
        </div>
        <SimulatedTag label="Simulated submit" />
      </div>
      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <div>
        <div className="mb-1.5 text-xs font-bold text-[#183638]">Always included</div>
        <ul className="divide-y divide-[#eef3f2] rounded-xl border border-[#e5eeeb]">
          {preview.lockedFields.map((f) => (
            <li key={f.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
              <span className="font-semibold text-[#3d5856]">🔒 {f.label}</span>
              <span className="min-w-0 truncate text-right text-[#183638]">{f.value}</span>
            </li>
          ))}
        </ul>
        {record.resume && (
          <button type="button" className="mt-1.5 cursor-pointer text-xs font-bold text-[#176b5b] underline" onClick={() => setShowResume((s) => !s)}>
            {showResume ? "Hide Text Resume" : "Preview Text Resume"}
          </button>
        )}
        {showResume && record.resume && (
          <div className="mt-2 max-h-80 overflow-y-auto rounded-xl border border-[#e5eeeb] p-3">
            <ResumeDocument resume={record.resume} />
          </div>
        )}
      </div>

      <fieldset>
        <legend className="mb-1.5 text-xs font-bold text-[#183638]">Optional — you choose</legend>
        <ul className="divide-y divide-[#eef3f2] rounded-xl border border-[#e5eeeb]">
          {preview.optionalFields.map((f) => (
            <li key={f.id} className="px-3 py-2">
              <label className={`flex items-start gap-2 text-sm ${f.available ? "cursor-pointer" : "opacity-60"}`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-[#176b5b]"
                  disabled={!f.available}
                  checked={selected.includes(f.id)}
                  onChange={(e) => toggle(f.id, e.target.checked)}
                />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-[#3d5856]">{f.label}</span>
                  <span className="block truncate text-xs text-[#657d7b]">{f.available ? f.value : "Not in your profile"}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-[11px] text-[#657d7b]">
          Email and mobile are never shared unless you tick them. The hirer can message you in JOBSIN-360 chat after you accept their interest.
        </p>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-2 text-xs text-[#3d5856]">
        <input type="checkbox" className="h-4 w-4 accent-[#176b5b]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Use these optional choices as my default for future applications
      </label>

      <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-[#f6f9f8] p-3 text-sm text-[#183638]">
        <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#176b5b]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>
          I agree to share the details above with {preview.recipient.name} for this job. A copy is kept with my application.
          <span className="block text-[11px] text-[#657d7b]">Consent policy v{CONSENT_POLICY_VERSION} · preview expires in 10 minutes</span>
        </span>
      </label>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={submit} disabled={busy}>
          {busy ? <Spinner label="Submitting…" /> : props.application?.state === "WITHDRAWN" ? "Apply again · free" : "Submit application · free"}
        </button>
        <button type="button" className={btnSecondary} onClick={props.onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </div>
  );
}
