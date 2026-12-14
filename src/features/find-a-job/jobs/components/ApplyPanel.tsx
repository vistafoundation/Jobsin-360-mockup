"use client";

import { useState } from "react";
import { SkillsInput } from "../../components/SkillsInput";
import { ResumeDocument } from "../../components/ResumeDocument";
import { btnPrimary, btnSecondary, Field, inputClass, SelectInput, SuggestInput } from "../../components/ui";
import { DESIGNATION_SUGGESTIONS, EXPERIENCE_RANGES, QUALIFICATIONS } from "../../data/options";
import type { ProfessionalDetails, ProfessionalProfileRecord } from "../../types";
import { validateProfessionalDetails } from "../../utils/validation";
import {
  buildSharingPreview,
  CONSENT_POLICY_VERSION,
  preflight,
  RecruitmentError,
  submitApplication,
} from "../services/applicationService";
import { getCareerSnapshot } from "../services/careerStore";
import { MISSING_ITEM_COPY } from "../services/profilePort";
import type { Application, CareerState, MissingItem, SharingPreview, Vacancy } from "../types";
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
  onPatchDetails: (fields: Partial<ProfessionalDetails>) => boolean;
  onCommit: (next: CareerState) => void;
  onOpenResumeStep: () => void;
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
          <button type="button" className={btnPrimary} onClick={() => setPhase("apply")}>
            {application?.state === "WITHDRAWN" ? "Apply again · free" : "Interested · Apply free"}
          </button>
          <button type="button" className="cursor-pointer text-xs font-bold text-[#176b5b] underline" onClick={() => setPhase("apply")}>
            Manage what is shared
          </button>
        </div>
      </div>
    );
  }

  const pf = preflight(vacancy, record, now);
  if (!pf.ready) {
    return (
      <MissingItems
        missing={pf.missing}
        record={record}
        onPatchDetails={props.onPatchDetails}
        onOpenResumeStep={props.onOpenResumeStep}
        onCancel={() => setPhase("idle")}
      />
    );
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

// ───────────── Missing items (shared edits) ─────────────

const DETAIL_ITEMS: MissingItem[] = ["fullName", "location", "designation", "qualification", "workExperienceType", "skills", "age"];

function MissingItems({
  missing,
  record,
  onPatchDetails,
  onOpenResumeStep,
  onCancel,
}: {
  missing: MissingItem[];
  record: ProfessionalProfileRecord;
  onPatchDetails: (fields: Partial<ProfessionalDetails>) => boolean;
  onOpenResumeStep: () => void;
  onCancel: () => void;
}) {
  const detailMissing = missing.filter((m) => DETAIL_ITEMS.includes(m));
  const [draft, setDraft] = useState<ProfessionalDetails>(record.details);
  const [baseVersion, setBaseVersion] = useState(record.updatedAt);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");

  const all = validateProfessionalDetails(draft);
  const errors: Partial<Record<string, string>> = {};
  if (detailMissing.includes("fullName")) errors.fullName = all.fullName;
  if (detailMissing.includes("location")) errors.location = all.location;
  if (detailMissing.includes("designation")) errors.designation = all.designation;
  if (detailMissing.includes("qualification")) errors.qualification = all.qualification;
  if (detailMissing.includes("workExperienceType")) {
    errors.workExperienceType = all.workExperienceType;
    errors.totalExperience = all.totalExperience;
  }
  if (detailMissing.includes("skills")) errors.skills = all.skills;
  if (detailMissing.includes("age")) errors.isAdultConfirmed = all.isAdultConfirmed;
  const invalid = Object.values(errors).some(Boolean);
  const show = (k: string) => (tried ? errors[k] : undefined);

  function save() {
    setTried(true);
    if (invalid) return;
    // expectedVersion check: refuse to overwrite edits made elsewhere (PROFILE_STALE_VERSION).
    if (record.updatedAt !== baseVersion) {
      setError("Your profile changed in another tab. Check the values below and save again.");
      setBaseVersion(record.updatedAt);
      return;
    }
    const patch: Partial<ProfessionalDetails> = {};
    if (detailMissing.includes("fullName")) patch.fullName = draft.fullName.trim();
    if (detailMissing.includes("location")) patch.location = draft.location.trim();
    if (detailMissing.includes("designation")) patch.designation = draft.designation.trim();
    if (detailMissing.includes("qualification")) patch.qualification = draft.qualification;
    if (detailMissing.includes("workExperienceType")) {
      patch.workExperienceType = draft.workExperienceType;
      patch.totalExperience = draft.workExperienceType === "Experienced" ? draft.totalExperience : "";
    }
    if (detailMissing.includes("skills")) patch.skills = draft.skills;
    if (detailMissing.includes("age")) patch.isAdultConfirmed = true;
    if (!onPatchDetails(patch)) setError("Could not save to browser storage. Free up space and try again.");
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#f0dca8] bg-[#fffbf0] p-4">
      <div>
        <h3 className="text-base font-bold text-[#183638]">A few details before you apply</h3>
        <p className="mt-0.5 text-xs text-[#657d7b]">
          Only what this application needs. Saving here <strong>updates your professional profile everywhere</strong> it is used.
          You&apos;ll come straight back to this job.
        </p>
      </div>
      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {detailMissing.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {detailMissing.includes("fullName") && (
            <Field id="fjApplyName" label="Full name" error={show("fullName")} hint={MISSING_ITEM_COPY.fullName.benefit}>
              <input id="fjApplyName" className={inputClass(Boolean(show("fullName")))} value={draft.fullName} maxLength={60}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} />
            </Field>
          )}
          {detailMissing.includes("location") && (
            <Field id="fjApplyLocation" label="PIN code or location" error={show("location")} hint={MISSING_ITEM_COPY.location.benefit}>
              <input id="fjApplyLocation" className={inputClass(Boolean(show("location")))} value={draft.location} maxLength={60}
                placeholder="e.g. 560068 or Bengaluru" onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
            </Field>
          )}
          {detailMissing.includes("designation") && (
            <Field id="fjApplyDesignation" label="Current profession / role" error={show("designation")} hint={MISSING_ITEM_COPY.designation.benefit}>
              <SuggestInput id="fjApplyDesignation" value={draft.designation} options={DESIGNATION_SUGGESTIONS} placeholder="e.g. Teacher"
                hasError={Boolean(show("designation"))} maxLength={60} onChange={(v) => setDraft({ ...draft, designation: v })} />
            </Field>
          )}
          {detailMissing.includes("qualification") && (
            <Field id="fjApplyQualification" label="Highest qualification" error={show("qualification")} hint={MISSING_ITEM_COPY.qualification.benefit}>
              <SelectInput id="fjApplyQualification" value={draft.qualification} options={QUALIFICATIONS} placeholder="Select qualification"
                hasError={Boolean(show("qualification"))} onChange={(v) => setDraft({ ...draft, qualification: v })} />
            </Field>
          )}
          {detailMissing.includes("workExperienceType") && (
            <div className="sm:col-span-2">
              <fieldset>
                <legend className="mb-1 block text-xs font-bold text-[#183638]">Work experience</legend>
                <div className="flex flex-wrap gap-4">
                  {(["Fresher", "Experienced"] as const).map((t) => (
                    <label key={t} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="radio" name="fjApplyExp" checked={draft.workExperienceType === t} className="accent-[#176b5b]"
                        onChange={() => setDraft({ ...draft, workExperienceType: t })} />
                      {t}
                    </label>
                  ))}
                </div>
                {show("workExperienceType") && <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">{show("workExperienceType")}</p>}
              </fieldset>
              {draft.workExperienceType === "Experienced" && (
                <Field id="fjApplyTotalExp" label="Total experience" error={show("totalExperience")} className="mt-2 max-w-xs">
                  <SelectInput id="fjApplyTotalExp" value={draft.totalExperience} options={EXPERIENCE_RANGES} placeholder="Select experience"
                    hasError={Boolean(show("totalExperience"))} onChange={(v) => setDraft({ ...draft, totalExperience: v })} />
                </Field>
              )}
            </div>
          )}
          {detailMissing.includes("skills") && (
            <Field id="fjApplySkills" label="Key skills" error={show("skills")} hint={MISSING_ITEM_COPY.skills.benefit} className="sm:col-span-2">
              <SkillsInput id="fjApplySkills" skills={draft.skills} hasError={Boolean(show("skills"))}
                onChange={(skills) => setDraft({ ...draft, skills })} />
            </Field>
          )}
          {detailMissing.includes("age") && (
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-2 text-sm text-[#183638]">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#176b5b]" checked={draft.isAdultConfirmed}
                  onChange={(e) => setDraft({ ...draft, isAdultConfirmed: e.target.checked })} />
                I confirm that I am 18 years of age or older.
              </label>
              {show("isAdultConfirmed") && <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">{show("isAdultConfirmed")}</p>}
            </div>
          )}
        </div>
      )}

      {missing.includes("textResume") && (
        <div className="rounded-xl border border-[#dce6e3] bg-white p-3">
          <div className="text-sm font-bold text-[#183638]">📄 {MISSING_ITEM_COPY.textResume.label}</div>
          <p className="mt-0.5 text-xs text-[#657d7b]">
            {record.resume
              ? "Your Text Resume has changes that aren't confirmed yet. Review it and choose Save & Finish."
              : "Create your AI Text Resume (takes a few seconds), then choose Save & Finish."}{" "}
            {MISSING_ITEM_COPY.textResume.benefit}
          </p>
          <button type="button" className={`${btnSecondary} mt-2`} onClick={onOpenResumeStep}>
            {record.resume ? "Review Text Resume" : "Create Text Resume"} →
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {detailMissing.length > 0 && (
          <button type="button" className={btnPrimary} onClick={save}>
            Save &amp; continue
          </button>
        )}
        <button type="button" className={btnSecondary} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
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
