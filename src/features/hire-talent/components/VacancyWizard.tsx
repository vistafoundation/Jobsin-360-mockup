"use client";

import { useState } from "react";
import {
  CITIES,
  EMPLOYMENT_TYPE_LABELS,
  INDUSTRY_TERMS,
  PERIOD_LABELS,
  PROFESSIONS,
  WORK_MODE_LABELS,
  cityLabel,
  findCityInText,
  industryLabel,
  professionLabel,
  resolveCity,
  resolveProfession,
} from "@/features/find-a-job/jobs/data/taxonomy";
import { EXPERIENCE_LEVEL_MIN, LIMITS, QUALIFICATIONS } from "../data/options";
import { dualVerificationNotice, liveAuthorization } from "../services/contextService";
import { errorCode, errorMessage, HireError } from "../services/errors";
import { missingReadiness } from "../services/ownerAdapters";
import { scopedData } from "../services/htStore";
import {
  createVacancyDraft,
  EMPTY_VACANCY_FIELDS,
  isMaterialChange,
  transitionVacancy,
  updateVacancy,
  validateVacancy,
  type TransitionGuards,
  type VacancyErrors,
} from "../services/vacancyService";
import type { HiringRequirements, VacancyDraftFields } from "../types";
import type { Hub } from "./hubContext";
import {
  btnPrimary,
  btnSecondary,
  btnSmall,
  Chip,
  Dialog,
  ErrorBanner,
  Field,
  InfoNote,
  inputClass,
  OptionalMark,
  RequiredMark,
  VacancyStatusBadge,
  VerificationBadge,
} from "./ui";

const STEPS = ["Basics", "Location & pay", "Requirements", "Description", "Preview"];
const STEP_FIELDS: (keyof VacancyDraftFields)[][] = [
  ["title", "profession", "employmentType", "workMode", "openings"],
  ["city", "payMin", "payMax"],
  ["experienceMinYears", "skills"],
  ["description"],
  [],
];

const EMPLOYMENT_FROM_LABEL: Record<string, string> = { "Full-time": "FULL_TIME", "Part-time": "PART_TIME", Contract: "CONTRACT", Internship: "INTERNSHIP", Freelance: "FREELANCE" };

export function fieldsFromRequirements(r: HiringRequirements): VacancyDraftFields {
  const p = r.preferences;
  const profession = resolveProfession(r.lookingFor);
  const city = resolveCity(p.preferredLocation) ?? findCityInText(p.preferredLocation);
  return {
    ...EMPTY_VACANCY_FIELDS,
    title: r.lookingFor.trim(),
    profession: profession?.code ?? "",
    employmentType: EMPLOYMENT_FROM_LABEL[p.employmentType] ?? "",
    workMode: p.workMode ? p.workMode.toUpperCase() : "",
    city: city?.code ?? "",
    openings: Number(p.candidatesRequired) || 1,
    experienceMinYears: p.experienceLevel ? String(EXPERIENCE_LEVEL_MIN[p.experienceLevel] ?? "") : "",
    fresherFriendly: p.experienceLevel.startsWith("Fresher"),
    qualification: p.qualification,
    description: r.description,
    skills: p.skills.map((label) => ({ label, mandatory: true })),
  };
}

export function payText(f: VacancyDraftFields): string {
  if (f.payType === "NOT_DISCLOSED" || !f.payMin) return "Pay not disclosed";
  const fmt = (n: string) => `₹${Number(n).toLocaleString("en-IN")}`;
  return `${fmt(f.payMin)}${f.payMax ? ` – ${fmt(f.payMax)}` : ""} / ${PERIOD_LABELS[f.payPeriod]}`;
}

export function VacancyPreview({ f }: { f: VacancyDraftFields }) {
  return (
    <article className="rounded-2xl border border-[#dce6e3] bg-white p-4">
      <h3 className="text-lg font-bold text-[#183638]">{f.title || "Untitled vacancy"}</h3>
      <p className="text-sm text-[#3d5856]">
        {f.profession ? professionLabel(f.profession) : "—"}
        {f.industry ? ` · ${industryLabel(f.industry)}` : ""}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {f.workMode && <Chip tone="teal">{WORK_MODE_LABELS[f.workMode as keyof typeof WORK_MODE_LABELS] ?? f.workMode}</Chip>}
        {f.employmentType && <Chip>{EMPLOYMENT_TYPE_LABELS[f.employmentType as keyof typeof EMPLOYMENT_TYPE_LABELS] ?? f.employmentType}</Chip>}
        <Chip>📍 {f.city ? cityLabel(f.city) : "Remote"}{f.locality ? `, ${f.locality}` : ""}</Chip>
        <Chip tone="amber">{payText(f)}</Chip>
        <Chip>{f.openings} opening{f.openings === 1 ? "" : "s"}</Chip>
        {f.fresherFriendly && <Chip tone="blue">Fresher friendly</Chip>}
      </div>
      <p className="mt-3 whitespace-pre-line text-sm text-[#3d5856]">{f.description || "No description yet."}</p>
      {f.responsibilities && (
        <>
          <p className="mt-3 text-xs font-bold text-[#183638]">Responsibilities</p>
          <p className="whitespace-pre-line text-sm text-[#3d5856]">{f.responsibilities}</p>
        </>
      )}
      <p className="mt-3 text-xs font-bold text-[#183638]">Skills</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {f.skills.length ? f.skills.map((s) => <Chip key={s.label} tone={s.mandatory ? "teal" : "neutral"}>{s.label}{s.mandatory ? " · required" : ""}</Chip>) : <span className="text-xs text-[#8ca09d]">None</span>}
      </div>
      <p className="mt-2 text-xs text-[#657d7b]">
        Experience: {f.experienceMinYears ? `${f.experienceMinYears}+ years` : "Any"} · Qualification: {f.qualification || "Any"}
      </p>
    </article>
  );
}

export function makeTransitionGuards(hub: Hub, onReadinessDone: () => void): TransitionGuards {
  const { api } = hub;
  return {
    readiness: () => {
      const missing = missingReadiness(api.facts, "engage");
      if (missing.length) {
        hub.requireReady("engage", onReadinessDone);
        throw new HireError("READINESS_REQUIRED");
      }
    },
    liveCompanyAuthorizationId: () => liveAuthorization(api.state, api.facts)?.id ?? null,
  };
}

/** Step-by-step vacancy form: create, save draft, edit, preview, submit for approval. */
export function VacancyWizard({ hub, vacancyId, sessionKey, onClose }: { hub: Hub; vacancyId: string | null; sessionKey: string; onClose: () => void }) {
  const { api, scope } = hub;
  const existing = vacancyId ? hub.data.vacancies[vacancyId] : null;
  const [id, setId] = useState<string | null>(vacancyId);
  const [fields, setFields] = useState<VacancyDraftFields>(() => existing?.fields ?? fieldsFromRequirements(api.state.profile.requirements));
  const [step, setStep] = useState(existing && existing.status !== "DRAFT" ? 4 : 0);
  const [errors, setErrors] = useState<VacancyErrors>({});
  const [error, setError] = useState<{ message: string; code: string | null } | null>(null);
  const [skillDraft, setSkillDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const current = id ? hub.data.vacancies[id] : null;
  const editable = !current || !["CLOSED", "EXPIRED", "RESTRICTED"].includes(current.status);
  const live = current && (current.status === "PUBLISHED" || current.status === "PAUSED");
  const material = current ? isMaterialChange(current.fields, fields) : false;
  const set = (p: Partial<VacancyDraftFields>) => setFields((f) => ({ ...f, ...p }));
  const guards = makeTransitionGuards(hub, () => setError(null));

  function persist(): string {
    const latest = id ? scopedData(api.state, scope.contextId).vacancies[id] : null;
    if (!latest) {
      let created = "";
      api.commit((s) => {
        const [newId, next] = createVacancyDraft(s, scope, fields, sessionKey);
        created = newId;
        return next;
      });
      setId(created);
      return created;
    }
    if (JSON.stringify(latest.fields) !== JSON.stringify(fields)) {
      api.commit((s) => updateVacancy(s, scope, latest.id, latest.version, fields, guards).state);
    }
    return latest.id;
  }

  function fail(err: unknown) {
    setError({ message: errorMessage(err), code: errorCode(err) });
  }

  function saveDraft() {
    setError(null);
    try {
      persist();
      hub.notify(live && material ? "Changes saved — sent for re-approval." : "Saved.");
    } catch (err) {
      fail(err);
    }
  }

  function next() {
    const all = validateVacancy(fields, true);
    const stepErrors: VacancyErrors = {};
    for (const k of STEP_FIELDS[step]) if (all[k]) stepErrors[k] = all[k];
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length) return;
    setStep((s) => Math.min(4, s + 1));
  }

  function submit() {
    setError(null);
    const all = validateVacancy(fields, true);
    setErrors(all);
    if (Object.keys(all).length) {
      const first = STEP_FIELDS.findIndex((fs) => fs.some((k) => all[k]));
      setStep(first >= 0 ? first : 0);
      setError({ message: "Complete the highlighted details before submitting.", code: null });
      return;
    }
    setBusy(true);
    window.setTimeout(() => {
      try {
        if (live) {
          persist();
          hub.notify(material ? "Changes submitted for re-approval. The vacancy is hidden until approved." : "Changes saved.");
          onClose();
        } else {
          const vid = persist();
          api.commit((s) => {
            const v = scopedData(s, scope.contextId).vacancies[vid];
            return transitionVacancy(s, scope, vid, v.version, "SUBMIT", guards);
          });
          hub.notify("Submitted for review. It will be published only after approval — no charge on submission.");
          onClose();
        }
      } catch (err) {
        if (errorCode(err) !== "READINESS_REQUIRED") fail(err);
      }
      setBusy(false);
    }, 450);
  }

  const err = (k: keyof VacancyDraftFields) => errors[k];

  return (
    <Dialog
      title={current ? `Edit vacancy · ${current.fields.title}` : "Post a job"}
      onClose={onClose}
      wide
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" className={btnSecondary} onClick={() => setStep((s) => s - 1)}>
                ← Back
              </button>
            )}
            {editable && (
              <button type="button" className={btnSecondary} onClick={saveDraft} disabled={!fields.title.trim()}>
                {live ? "Save changes" : "Save as Draft"}
              </button>
            )}
          </div>
          {step < 4 ? (
            <button type="button" className={btnPrimary} onClick={next}>
              Next: {STEPS[step + 1]} →
            </button>
          ) : editable ? (
            <button type="button" className={btnPrimary} onClick={submit} disabled={busy || (current?.status === "PENDING_APPROVAL" && !material)}>
              {busy ? "Submitting…" : live ? (material ? "Submit changes for approval" : "Save changes") : current?.status === "PENDING_APPROVAL" ? "Update submission" : "Submit for approval"}
            </button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <VerificationBadge mode={current?.representationMode ?? scope.mode} />
          {current && <VacancyStatusBadge status={current.status} />}
          {current && <span className="text-[11px] text-[#657d7b]">Revision {current.materialRevision}</span>}
        </div>
        <ol className="flex flex-wrap gap-1.5" aria-label="Vacancy steps">
          {STEPS.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => (i < step ? setStep(i) : undefined)}
                aria-current={i === step ? "step" : undefined}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  i === step ? "border-[#2563eb] bg-[#2563eb] text-white" : i < step ? "cursor-pointer border-[#176b5b] text-[#176b5b]" : "border-[#dce6e3] text-[#8ca09d]"
                }`}
              >
                {i + 1}. {label}
              </button>
            </li>
          ))}
        </ol>

        {error && <ErrorBanner message={error.message} onDismiss={() => setError(null)} />}
        {error?.code === "VERIFICATION_REQUIRED_TO_PUBLISH" && (
          <button type="button" className={btnSmall} onClick={hub.openVerify}>
            Verify work email
          </button>
        )}
        {live && material && <InfoNote tone="amber">You changed key details. Saving sends a new revision for approval; the vacancy is hidden from candidates until it is approved again.</InfoNote>}
        {current?.status === "PENDING_APPROVAL" && material && <InfoNote tone="amber">Editing a pending vacancy creates a new revision; the review restarts on the latest revision.</InfoNote>}
        {!editable && <InfoNote>This vacancy is {current?.status.toLowerCase()} and can’t be edited.</InfoNote>}
        {!current && (api.state.profile.requirements.lookingFor || api.state.profile.requirements.preferences.skills.length > 0) && step === 0 && (
          <InfoNote tone="teal">Prefilled from your hiring requirements — review and adjust.</InfoNote>
        )}

        <fieldset disabled={!editable} className="space-y-4">
          {step === 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="vw-title" className="md:col-span-2" label={<>Job title <RequiredMark /></>} error={err("title")}>
                <input id="vw-title" maxLength={LIMITS.vacancyTitle} value={fields.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Mathematics Teacher (Grades 8–10)" className={inputClass(Boolean(err("title")))} />
              </Field>
              <Field id="vw-prof" label={<>Profession <RequiredMark /></>} error={err("profession")}>
                <select id="vw-prof" value={fields.profession} onChange={(e) => set({ profession: e.target.value })} className={`${inputClass(Boolean(err("profession")))} cursor-pointer`}>
                  <option value="">Select profession</option>
                  {PROFESSIONS.map((p) => (
                    <option key={p.code} value={p.code}>{p.label}</option>
                  ))}
                </select>
              </Field>
              <Field id="vw-ind" label={<>Industry <OptionalMark /></>}>
                <select id="vw-ind" value={fields.industry} onChange={(e) => set({ industry: e.target.value })} className={`${inputClass()} cursor-pointer`}>
                  <option value="">Select industry</option>
                  {INDUSTRY_TERMS.map((p) => (
                    <option key={p.code} value={p.code}>{p.label}</option>
                  ))}
                </select>
              </Field>
              <Field id="vw-etype" label={<>Employment type <RequiredMark /></>} error={err("employmentType")}>
                <select id="vw-etype" value={fields.employmentType} onChange={(e) => set({ employmentType: e.target.value })} className={`${inputClass(Boolean(err("employmentType")))} cursor-pointer`}>
                  <option value="">Select type</option>
                  {Object.entries(EMPLOYMENT_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field id="vw-mode" label={<>Work mode <RequiredMark /></>} error={err("workMode")}>
                <select id="vw-mode" value={fields.workMode} onChange={(e) => set({ workMode: e.target.value })} className={`${inputClass(Boolean(err("workMode")))} cursor-pointer`}>
                  <option value="">Select work mode</option>
                  {Object.entries(WORK_MODE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field id="vw-open" label={<>Openings <RequiredMark /></>} error={err("openings")}>
                <input id="vw-open" type="number" min={1} max={500} value={fields.openings} onChange={(e) => set({ openings: Math.floor(Number(e.target.value)) || 0 })} className={inputClass(Boolean(err("openings")))} />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="vw-city" label={<>City {fields.workMode === "REMOTE" ? <OptionalMark /> : <RequiredMark />}</>} error={err("city")}>
                <select id="vw-city" value={fields.city} onChange={(e) => set({ city: e.target.value })} className={`${inputClass(Boolean(err("city")))} cursor-pointer`}>
                  <option value="">Select city</option>
                  {CITIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
              </Field>
              <Field id="vw-loc" label={<>Area / locality <OptionalMark /></>}>
                <input id="vw-loc" maxLength={60} value={fields.locality} onChange={(e) => set({ locality: e.target.value })} placeholder="e.g. Koramangala" className={inputClass()} />
              </Field>
              <fieldset className="md:col-span-2">
                <legend className="mb-1 text-xs font-bold text-[#183638]">Pay</legend>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="radio" name="vw-pay" className="accent-[#176b5b]" checked={fields.payType === "RANGE"} onChange={() => set({ payType: "RANGE" })} />
                    Show pay range
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="radio" name="vw-pay" className="accent-[#176b5b]" checked={fields.payType === "NOT_DISCLOSED"} onChange={() => set({ payType: "NOT_DISCLOSED", payMin: "", payMax: "" })} />
                    Not disclosed
                  </label>
                </div>
              </fieldset>
              {fields.payType === "RANGE" && (
                <>
                  <Field id="vw-min" label={<>Minimum (₹) <RequiredMark /></>} error={err("payMin")}>
                    <input id="vw-min" inputMode="numeric" maxLength={9} value={fields.payMin} onChange={(e) => set({ payMin: e.target.value.replace(/\D/g, "") })} className={inputClass(Boolean(err("payMin")))} />
                  </Field>
                  <Field id="vw-max" label={<>Maximum (₹) <OptionalMark /></>} error={err("payMax")}>
                    <input id="vw-max" inputMode="numeric" maxLength={9} value={fields.payMax} onChange={(e) => set({ payMax: e.target.value.replace(/\D/g, "") })} className={inputClass(Boolean(err("payMax")))} />
                  </Field>
                  <Field id="vw-per" label="Per">
                    <select id="vw-per" value={fields.payPeriod} onChange={(e) => set({ payPeriod: e.target.value as VacancyDraftFields["payPeriod"] })} className={`${inputClass()} cursor-pointer`}>
                      {Object.entries(PERIOD_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </Field>
                </>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="vw-exp" label={<>Minimum experience (years) <OptionalMark /></>} error={err("experienceMinYears")}>
                <input id="vw-exp" inputMode="numeric" maxLength={2} value={fields.experienceMinYears} onChange={(e) => set({ experienceMinYears: e.target.value.replace(/\D/g, "") })} placeholder="e.g. 2" className={inputClass(Boolean(err("experienceMinYears")))} />
              </Field>
              <Field id="vw-qual" label={<>Qualification <OptionalMark /></>}>
                <select id="vw-qual" value={fields.qualification} onChange={(e) => set({ qualification: e.target.value })} className={`${inputClass()} cursor-pointer`}>
                  <option value="">Any qualification</option>
                  {QUALIFICATIONS.map((q) => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
              </Field>
              <label className="flex cursor-pointer items-center gap-2 text-sm md:col-span-2">
                <input type="checkbox" className="accent-[#176b5b]" checked={fields.fresherFriendly} onChange={(e) => set({ fresherFriendly: e.target.checked })} />
                Freshers can apply
              </label>
              <Field id="vw-skill" className="md:col-span-2" label={<>Skills <RequiredMark /></>} error={err("skills")} hint="Mark each skill as required or nice-to-have.">
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = skillDraft.trim();
                    if (!v || fields.skills.length >= 15 || fields.skills.some((s) => s.label.toLowerCase() === v.toLowerCase())) return;
                    set({ skills: [...fields.skills, { label: v, mandatory: true }] });
                    setSkillDraft("");
                  }}
                >
                  <input id="vw-skill" maxLength={40} value={skillDraft} onChange={(e) => setSkillDraft(e.target.value)} placeholder="Type a skill and press Enter" className={inputClass(Boolean(err("skills")))} />
                  <button type="submit" className={btnSmall}>Add</button>
                </form>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {fields.skills.map((s) => (
                    <li key={s.label} className="flex items-center gap-1 rounded-full border border-[#dce6e3] px-2 py-0.5 text-xs">
                      {s.label}
                      <button type="button" className="cursor-pointer text-[#176b5b] underline" onClick={() => set({ skills: fields.skills.map((x) => (x.label === s.label ? { ...x, mandatory: !x.mandatory } : x)) })}>
                        {s.mandatory ? "required" : "nice-to-have"}
                      </button>
                      <button type="button" aria-label={`Remove ${s.label}`} className="cursor-pointer text-[#b42332]" onClick={() => set({ skills: fields.skills.filter((x) => x.label !== s.label) })}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              </Field>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <Field id="vw-desc" label={<>Job description <RequiredMark /></>} error={err("description")}>
                <textarea id="vw-desc" rows={5} maxLength={LIMITS.vacancyDescription} value={fields.description} onChange={(e) => set({ description: e.target.value })} placeholder="What the role is about, who it suits, and what makes it attractive." className={inputClass(Boolean(err("description")))} />
                <p className="mt-1 text-right text-[11px] text-[#657d7b]">{fields.description.length} / {LIMITS.vacancyDescription}</p>
              </Field>
              <Field id="vw-resp" label={<>Responsibilities <OptionalMark /></>}>
                <textarea id="vw-resp" rows={4} maxLength={1000} value={fields.responsibilities} onChange={(e) => set({ responsibilities: e.target.value })} placeholder="One responsibility per line" className={inputClass()} />
              </Field>
              <InfoNote>Do not ask candidates for fees or payments. Vacancies are reviewed before they are published.</InfoNote>
            </div>
          )}
        </fieldset>

        {step === 4 && (
          <div className="space-y-3">
            <VacancyPreview f={fields} />
            <InfoNote>
              Submitting sends this vacancy for review. It is <b>not</b> published automatically and does not appear to candidates until it is approved. No credits are charged on submission; posting fees and the free-posting allowance are not active yet.
            </InfoNote>
            {scope.mode !== "OFFICIAL" && dualVerificationNotice(hub.accountKey, api.state) && (
              <InfoNote tone="amber">
                ⚠ {dualVerificationNotice(hub.accountKey, api.state)}
                <button type="button" className="ml-1 cursor-pointer font-semibold underline" onClick={() => hub.openVerify()}>
                  Verify now
                </button>
              </InfoNote>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
