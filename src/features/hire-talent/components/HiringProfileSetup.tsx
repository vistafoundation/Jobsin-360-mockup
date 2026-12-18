"use client";

import { HiringStatusToggle } from "./HiringStatusToggle";
import { useRef, useState } from "react";
import type { HireTalentApi } from "../hooks/useHireTalent";
import { errorMessage } from "../services/errors";
import { memberships } from "../services/ownerAdapters";
import { liveAuthorization, PERSONAL_CONTEXT_ID, selectContext } from "../services/contextService";
import {
  completeProfile,
  completionSummary,
  confirmProfessional,
  professionalForm,
  saveProfessionalDraft,
  saveRequirements,
  setStep,
  validateProfessional,
  validateRequirements,
} from "../services/profileService";
import {
  AVAILABILITY_OPTIONS,
  CANDIDATE_AVAILABILITY,
  DESIGNATION_SUGGESTIONS,
  HIRER_DESIGNATIONS,
  HIRING_EXPERIENCE_LEVELS,
  HIRING_TIMELINES,
  HIRING_WORK_MODES,
  JOB_TYPES,
  LIMITS,
  PREFERRED_LOCATIONS,
  QUALIFICATIONS,
} from "../data/options";
import type { HireTalentState, HiringPreferences, HiringRequirements, ProfessionalDraft } from "../types";
import { HiringProgressCard, VerificationCard, WhyCompleteCard } from "./HiringProfileCards";
import { CompanyVerificationDialog } from "./CompanyVerificationDialog";
import {
  btnPrimary,
  btnSecondary,
  ErrorBanner,
  Field,
  inputClass,
  InfoNote,
  OptionalMark,
  RequiredMark,
  SectionCard,
  SelectInput,
  SkillsInput,
  SuggestInput,
  Toast,
  useToast,
} from "./ui";

const STEPS = [
  { step: 1 as const, label: "Professional Details" },
  { step: 2 as const, label: "Hiring Requirements" },
];

const HIRER_ROLE_OPTIONS = Array.from(new Set([...HIRER_DESIGNATIONS, ...DESIGNATION_SUGGESTIONS]));

function savedLabel(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

/** Phase 1 — My Hiring Profile: two separate steps with a shared progress indicator. */
export function HiringProfileSetup({
  api,
  accountKey,
  onDone,
  onSkip,
  editing,
}: {
  api: HireTalentApi;
  accountKey: string;
  onDone: (message: string) => void;
  onSkip: () => void;
  editing: boolean;
}) {
  const { state, facts, commit, storageError } = api;
  const toast = useToast();
  const topRef = useRef<HTMLDivElement>(null);
  const [showErrors1, setShowErrors1] = useState(false);
  const [showErrors2, setShowErrors2] = useState(false);
  const [error, setError] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);

  const step = state.profile.step;
  const form = professionalForm(state, facts);
  const req = state.profile.requirements;
  const e1 = validateProfessional(form);
  const e2 = validateRequirements(accountKey, req);
  const summary = completionSummary(accountKey, state, facts);
  const orgs = memberships(accountKey);
  const ageFromProfile = facts.source.isAdultConfirmed === "profile";

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const patch1 = (p: Partial<ProfessionalDraft>) => commit((s) => saveProfessionalDraft(s, { ...professionalForm(s, facts), ...p }));
  const patch2 = (p: Partial<HiringRequirements>) => commit((s) => saveRequirements(s, { ...s.profile.requirements, ...p }));
  const patchPrefs = (p: Partial<HiringPreferences>) =>
    commit((s) => saveRequirements(s, { ...s.profile.requirements, preferences: { ...s.profile.requirements.preferences, ...p } }));

  function saveDraft() {
    commit((s) => (step === 1 ? saveProfessionalDraft(s, professionalForm(s, facts), true) : saveRequirements(s, s.profile.requirements, true)));
    toast.show(storageError ? "Saved for this session only — browser storage is unavailable." : "Draft saved. You can continue later.");
  }

  function continueFrom1() {
    setShowErrors1(true);
    if (Object.keys(e1).length) {
      setError("Please fix the highlighted fields.");
      return;
    }
    setError("");
    try {
      commit((s) => confirmProfessional(s, form));
      // Prefill the hiring company from the professional company when empty.
      if (!req.hiringCompanyName && form.company) patch2({ hiringCompanyName: form.company });
      scrollTop();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function goTo(target: 1 | 2) {
    if (target === 2 && (Object.keys(e1).length || !state.profile.professionalConfirmed)) {
      continueFrom1();
      return;
    }
    commit((s) => setStep(s, target));
    scrollTop();
  }

  function finish() {
    setShowErrors2(true);
    if (Object.keys(e2).length) {
      setError("Please fix the highlighted fields.");
      return;
    }
    setError("");
    try {
      let note = "Hiring profile saved.";
      commit((s) => {
        let next: HireTalentState = completeProfile(accountKey, s);
        const r = next.profile.requirements;
        try {
          if (r.hiringFor === "COMPANY" && r.companyMode === "OFFICIAL") {
            next = selectContext(accountKey, next, facts, { contextId: r.organizationContextId, mode: "OFFICIAL" });
            note = `Hiring profile saved. You are hiring for ${next.contexts[r.organizationContextId]?.label ?? "your organization"}.`;
          } else if (r.hiringFor === "COMPANY" && liveAuthorization(next, facts)) {
            next = selectContext(accountKey, next, facts, { contextId: PERSONAL_CONTEXT_ID, mode: "COMPANY_SELF_SERVICE" });
          } else {
            next = selectContext(accountKey, next, facts, { contextId: PERSONAL_CONTEXT_ID, mode: "PERSONAL" });
            if (r.hiringFor === "COMPANY") note = "Hiring profile saved. Verify your work email to hire for your company — until then you are in Personal hiring.";
          }
        } catch {
          next = selectContext(accountKey, next, facts, { contextId: PERSONAL_CONTEXT_ID, mode: "PERSONAL" });
        }
        return next;
      });
      onDone(note);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const err1 = (k: keyof typeof e1) => (showErrors1 ? e1[k] : undefined);
  const err2 = (k: keyof typeof e2) => (showErrors2 ? e2[k] : undefined);

  return (
    <div ref={topRef} className="mx-auto max-w-[1340px] scroll-mt-24 p-4 sm:p-6">
      <Toast message={toast.message} />
      {verifyOpen && <CompanyVerificationDialog api={api} initialCompany={req.hiringCompanyName || form.company} onClose={() => setVerifyOpen(false)} />}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d5dfc] to-[#5344d8] text-xl text-white">
                👥
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#183638] sm:text-2xl">My Hiring Profile</h1>
                <p className="text-sm text-[#657d7b]">Set up your profile and hiring requirements to find the right talent.</p>
              </div>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <HiringStatusToggle api={api} tone="light" className="w-full sm:w-[280px]" />
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                  summary.complete ? "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]" : "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]"
                }`}
              >
                <span aria-hidden="true">●</span> Profile: {summary.complete ? "Complete" : "Incomplete"} ({summary.percent}%)
              </span>
              <span className="text-[11px] text-[#657d7b]" aria-live="polite">
                {storageError
                  ? `⚠ ${storageError}`
                  : state.profile.updatedAt
                    ? `✓ Auto-saved${state.profile.lastDraftSavedAt ? ` · Draft ${savedLabel(state.profile.lastDraftSavedAt)}` : ""}`
                    : "Changes save automatically"}
              </span>
            </div>
          </div>

          <nav aria-label="Hiring profile progress" className="mt-6 border-b border-[#e5eeeb] pb-5">
            <p className="mb-3 text-center text-xs font-semibold text-[#657d7b] md:hidden">Step {step} of 2</p>
            <ol className="flex items-center justify-center gap-2 md:gap-8">
              {STEPS.map(({ step: s, label }, i) => {
                const active = s === step;
                const done = !active && (s === 1 ? summary.step1 : summary.step2);
                return (
                  <li key={s} className="flex items-center gap-2 md:gap-8">
                    <button
                      type="button"
                      onClick={() => goTo(s)}
                      aria-current={active ? "step" : undefined}
                      className="flex cursor-pointer items-center gap-2 text-sm font-semibold"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          active ? "bg-[#2563eb] text-white" : done ? "bg-[#176b5b] text-white" : "bg-[#d5dde4] text-[#475569]"
                        }`}
                      >
                        {done ? "✓" : s}
                      </span>
                      <span className={`whitespace-nowrap ${active ? "inline text-[#2563eb]" : "hidden text-[#64748b] md:inline"}`}>{label}</span>
                    </button>
                    {i < STEPS.length - 1 && <span aria-hidden="true" className="h-px w-5 bg-[#d5dde4] md:w-8" />}
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="mt-6 space-y-6">
            {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

            {step === 1 && (
              <SectionCard icon="💼" title="1. Professional Details" badge="mandatory" description="We reuse what’s already in your profile — only fill in what’s missing.">
                <div className="grid gap-4 md:grid-cols-2">
                  <Field id="hp-name" label={<>Full Name <RequiredMark /></>} error={err1("fullName")} hint={facts.source.fullName === "profile" ? "From your professional profile" : undefined}>
                    <input
                      id="hp-name"
                      value={form.fullName}
                      maxLength={LIMITS.fullName}
                      onChange={(e) => patch1({ fullName: e.target.value })}
                      placeholder="Enter your full name"
                      autoComplete="name"
                      aria-invalid={Boolean(err1("fullName")) || undefined}
                      className={inputClass(Boolean(err1("fullName")))}
                    />
                  </Field>
                  <Field id="hp-loc" label={<>PIN Code or Location <RequiredMark /></>} error={err1("location")} hint={facts.source.location ? "Prefilled from your account" : "e.g. 560068, Bengaluru"}>
                    <SuggestInput
                      id="hp-loc"
                      value={form.location}
                      onChange={(v) => patch1({ location: v })}
                      options={PREFERRED_LOCATIONS}
                      placeholder="Enter PIN code or location"
                      maxLength={LIMITS.location}
                      hasError={Boolean(err1("location"))}
                      icon="📍"
                    />
                  </Field>
                  <Field id="hp-role" label={<>What do you currently do? (Designation / Role) <RequiredMark /></>} error={err1("designation")} hint="Pick from the list or type your own.">
                    <SuggestInput
                      id="hp-role"
                      value={form.designation}
                      onChange={(v) => patch1({ designation: v })}
                      options={HIRER_ROLE_OPTIONS}
                      placeholder="e.g. Founder, Manager, Freelancer, HR"
                      maxLength={LIMITS.designation}
                      hasError={Boolean(err1("designation"))}
                    />
                  </Field>
                  <Field id="hp-company" label={<>Company / Institution Name <OptionalMark /></>} error={err1("company")}>
                    <input
                      id="hp-company"
                      value={form.company}
                      maxLength={LIMITS.company}
                      onChange={(e) => patch1({ company: e.target.value })}
                      placeholder="Enter company or institution name (if applicable)"
                      className={inputClass(Boolean(err1("company")))}
                    />
                  </Field>
                </div>
                <div className="mt-4">
                  {ageFromProfile ? (
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#176b5b]">✓ 18+ age eligibility already confirmed in your profile.</p>
                  ) : (
                    <label className="flex cursor-pointer items-start gap-2 text-sm font-semibold text-[#183638]">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 accent-[#176b5b]"
                        checked={form.isAdultConfirmed}
                        onChange={(e) => patch1({ isAdultConfirmed: e.target.checked })}
                        aria-invalid={Boolean(err1("isAdultConfirmed")) || undefined}
                      />
                      <span>
                        I confirm that I am 18 years of age or older. <RequiredMark />
                      </span>
                    </label>
                  )}
                  {err1("isAdultConfirmed") && <p className="mt-1 text-[11px] font-semibold text-[#c63636]">{err1("isAdultConfirmed")}</p>}
                </div>
                <p className="mt-4 text-[11px] text-[#657d7b]">
                  Changes here are kept with your hiring profile and used for hiring actions. They are not yet written back to My Profile (profile
                  write access is not connected in this demo).
                </p>
              </SectionCard>
            )}

            {step === 2 && (
              <>
                <SectionCard icon="🎯" title="2. Hiring Requirements" badge="mandatory">
                  <fieldset>
                    <legend className="mb-2 text-xs font-bold text-[#183638]">
                      Who are you hiring for? <RequiredMark />
                    </legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(
                        [
                          { id: "COMPANY", icon: "🏢", title: "Hiring for a company / organization", text: "Post jobs on behalf of your employer or organization." },
                          { id: "INDEPENDENT", icon: "👤", title: "Hiring independently", text: "For your own project or personal requirement." },
                        ] as const
                      ).map((o) => {
                        const on = req.hiringFor === o.id;
                        return (
                          <label
                            key={o.id}
                            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${
                              on ? "border-[#2563eb] bg-[#eef4ff]" : "border-[#dce6e3] hover:border-[#176b5b]"
                            }`}
                          >
                            <input
                              type="radio"
                              name="hiringFor"
                              className="mt-1 accent-[#2563eb]"
                              checked={on}
                              onChange={() => patch2({ hiringFor: o.id, companyMode: o.id === "INDEPENDENT" ? "" : req.companyMode })}
                            />
                            <span>
                              <span className="block text-sm font-bold text-[#183638]">
                                <span aria-hidden="true">{o.icon}</span> {o.title}
                              </span>
                              <span className="block text-xs text-[#657d7b]">{o.text}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    {err2("hiringFor") && <p className="mt-1 text-[11px] font-semibold text-[#c63636]">{err2("hiringFor")}</p>}
                  </fieldset>

                  {req.hiringFor === "COMPANY" && (
                    <fieldset className="mt-4 rounded-2xl border border-[#dce6e3] p-3">
                      <legend className="px-1 text-xs font-bold text-[#183638]">
                        How do you hire for the company? <RequiredMark />
                      </legend>
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${req.companyMode === "SELF_SERVICE" ? "border-[#2563eb] bg-[#eef4ff]" : "border-[#dce6e3]"}`}>
                          <input type="radio" name="companyMode" className="mt-1 accent-[#2563eb]" checked={req.companyMode === "SELF_SERVICE"} onChange={() => patch2({ companyMode: "SELF_SERVICE" })} />
                          <span>
                            <span className="block text-sm font-bold text-[#183638]">Company self-service</span>
                            <span className="block text-xs text-[#657d7b]">Verify your work email to post for your employer. Uses your personal credits; no organization access.</span>
                          </span>
                        </label>
                        <label
                          className={`flex items-start gap-2 rounded-xl border p-3 ${orgs.length ? "cursor-pointer" : "cursor-not-allowed opacity-60"} ${
                            req.companyMode === "OFFICIAL" ? "border-[#2563eb] bg-[#eef4ff]" : "border-[#dce6e3]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="companyMode"
                            className="mt-1 accent-[#2563eb]"
                            disabled={!orgs.length}
                            checked={req.companyMode === "OFFICIAL"}
                            onChange={() => patch2({ companyMode: "OFFICIAL", organizationContextId: req.organizationContextId || orgs.find((o) => o.canRecruit)?.contextId || "" })}
                          />
                          <span>
                            <span className="block text-sm font-bold text-[#183638]">Official organization hiring</span>
                            <span className="block text-xs text-[#657d7b]">
                              {orgs.length ? "Use your organization workspace, its recruiters and organization credits." : "You are not a member of any organization in My Organization."}
                            </span>
                          </span>
                        </label>
                      </div>
                      {err2("companyMode") && <p className="mt-1 text-[11px] font-semibold text-[#c63636]">{err2("companyMode")}</p>}

                      {req.companyMode === "OFFICIAL" && (
                        <Field id="hp-org" className="mt-3" label={<>Organization <RequiredMark /></>} error={err2("organizationContextId")} hint="Membership and recruitment permission come from My Organization.">
                          <select
                            id="hp-org"
                            value={req.organizationContextId}
                            onChange={(e) => patch2({ organizationContextId: e.target.value })}
                            className={`${inputClass(Boolean(err2("organizationContextId")))} cursor-pointer`}
                          >
                            <option value="">Select your organization</option>
                            {orgs.map((o) => (
                              <option key={o.contextId} value={o.contextId} disabled={!o.canRecruit}>
                                {o.organizationName} · {o.role}
                                {o.canRecruit ? "" : " (no recruitment permission)"}
                              </option>
                            ))}
                          </select>
                        </Field>
                      )}
                      {req.companyMode === "SELF_SERVICE" && (
                        <div className="mt-3">
                          {liveAuthorization(state, facts) ? (
                            <InfoNote tone="teal">✓ Work email verified for {liveAuthorization(state, facts)?.company}.</InfoNote>
                          ) : (
                            <InfoNote tone="amber">
                              Work-email verification is needed only when you submit or resume a company vacancy.{" "}
                              <button type="button" className="cursor-pointer font-bold underline" onClick={() => setVerifyOpen(true)}>
                                Verify now
                              </button>{" "}
                              or later from Hire Talent.
                            </InfoNote>
                          )}
                        </div>
                      )}
                    </fieldset>
                  )}

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {req.companyMode !== "OFFICIAL" && (
                      <Field
                        id="hp-hcompany"
                        label={<>Hiring Company / Organization Name {req.hiringFor === "COMPANY" && req.companyMode === "SELF_SERVICE" ? <RequiredMark /> : <OptionalMark />}</>}
                        error={err2("hiringCompanyName")}
                      >
                        <input
                          id="hp-hcompany"
                          value={req.hiringCompanyName}
                          maxLength={LIMITS.company}
                          onChange={(e) => patch2({ hiringCompanyName: e.target.value })}
                          placeholder="Enter company or organization name"
                          className={inputClass(Boolean(err2("hiringCompanyName")))}
                        />
                      </Field>
                    )}
                    <Field id="hp-project" label={<>Project / Requirement Name <OptionalMark /></>} error={err2("projectName")}>
                      <input
                        id="hp-project"
                        value={req.projectName}
                        maxLength={LIMITS.projectName}
                        onChange={(e) => patch2({ projectName: e.target.value })}
                        placeholder="e.g. Website Development, Content Team"
                        className={inputClass(Boolean(err2("projectName")))}
                      />
                    </Field>
                    <Field id="hp-looking" label={<>Who are you looking to hire? <OptionalMark /></>} error={err2("lookingFor")} hint="Used to personalise talent suggestions.">
                      <SuggestInput
                        id="hp-looking"
                        value={req.lookingFor}
                        onChange={(v) => patch2({ lookingFor: v })}
                        options={DESIGNATION_SUGGESTIONS}
                        placeholder="e.g. Video Editor, Teacher, Accountant"
                        maxLength={LIMITS.lookingFor}
                      />
                    </Field>
                  </div>
                  <Field id="hp-desc" className="mt-4" label={<>Briefly describe your requirement <OptionalMark /></>} error={err2("description")}>
                    <textarea
                      id="hp-desc"
                      rows={3}
                      maxLength={LIMITS.description}
                      value={req.description}
                      onChange={(e) => patch2({ description: e.target.value })}
                      placeholder="Tell us what you are looking for, key responsibilities, required skills, and any other details…"
                      className={inputClass(Boolean(err2("description")))}
                    />
                    <p className="mt-1 text-right text-[11px] text-[#657d7b]">
                      {req.description.length} / {LIMITS.description}
                    </p>
                  </Field>
                </SectionCard>

                <section className="rounded-2xl border border-[#dce6e3]">
                  <button
                    type="button"
                    aria-expanded={moreOpen}
                    onClick={() => setMoreOpen((o) => !o)}
                    className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 text-left"
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-[#1e3a5f]">
                      <span aria-hidden="true">＋</span> Add More Hiring Preferences
                      <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[11px] font-bold text-[#176b5b]">(Optional)</span>
                    </span>
                    <span className="text-xs text-[#657d7b]">Skills, experience, work mode, budget… {moreOpen ? "▲" : "▼"}</span>
                  </button>
                  {moreOpen && (
                    <div className="grid gap-4 border-t border-[#e5eeeb] p-4 md:grid-cols-2">
                      <Field id="hp-skills" className="md:col-span-2" label="Required skills">
                        <SkillsInput id="hp-skills" skills={req.preferences.skills} onChange={(skills) => patchPrefs({ skills })} />
                      </Field>
                      <Field id="hp-exp" label="Experience level">
                        <SelectInput id="hp-exp" value={req.preferences.experienceLevel} onChange={(v) => patchPrefs({ experienceLevel: v })} options={HIRING_EXPERIENCE_LEVELS} placeholder="Any experience" />
                      </Field>
                      <Field id="hp-qual" label="Educational qualification">
                        <SelectInput id="hp-qual" value={req.preferences.qualification} onChange={(v) => patchPrefs({ qualification: v })} options={QUALIFICATIONS} placeholder="Any qualification" />
                      </Field>
                      <Field id="hp-ploc" label="Preferred candidate location">
                        <SuggestInput id="hp-ploc" value={req.preferences.preferredLocation} onChange={(v) => patchPrefs({ preferredLocation: v })} options={PREFERRED_LOCATIONS} placeholder="e.g. Bengaluru" maxLength={LIMITS.location} />
                      </Field>
                      <Field id="hp-etype" label="Employment type">
                        <SelectInput id="hp-etype" value={req.preferences.employmentType} onChange={(v) => patchPrefs({ employmentType: v })} options={JOB_TYPES} placeholder="Any type" />
                      </Field>
                      <Field id="hp-wmode" label="Work mode">
                        <SelectInput id="hp-wmode" value={req.preferences.workMode} onChange={(v) => patchPrefs({ workMode: v })} options={HIRING_WORK_MODES} placeholder="Onsite, Remote or Hybrid" />
                      </Field>
                      <Field id="hp-budget" label="Compensation / budget" error={err2("budget")} hint="Free text, e.g. ₹25,000–35,000 per month">
                        <input id="hp-budget" value={req.preferences.budget} maxLength={LIMITS.budget} onChange={(e) => patchPrefs({ budget: e.target.value })} placeholder="e.g. ₹25,000–35,000 / month" className={inputClass(Boolean(err2("budget")))} />
                      </Field>
                      <Field id="hp-count" label="Number of candidates required" error={err2("candidatesRequired")}>
                        <input
                          id="hp-count"
                          inputMode="numeric"
                          value={req.preferences.candidatesRequired}
                          maxLength={3}
                          onChange={(e) => patchPrefs({ candidatesRequired: e.target.value.replace(/\D/g, "") })}
                          placeholder="e.g. 2"
                          className={inputClass(Boolean(err2("candidatesRequired")))}
                        />
                      </Field>
                      <Field id="hp-timeline" label="Hiring timeline">
                        <SelectInput id="hp-timeline" value={req.preferences.timeline} onChange={(v) => patchPrefs({ timeline: v })} options={HIRING_TIMELINES} placeholder="When do you need them?" />
                      </Field>
                      <Field id="hp-avail" label="Candidate availability">
                        <SelectInput
                          id="hp-avail"
                          value={req.preferences.availability}
                          onChange={(v) => patchPrefs({ availability: v })}
                          options={Array.from(new Set([...CANDIDATE_AVAILABILITY, ...AVAILABILITY_OPTIONS.slice(0, 1)]))}
                          placeholder="Any availability"
                        />
                      </Field>
                    </div>
                  )}
                </section>
              </>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-[#e5eeeb] pt-4 md:flex-row md:items-center md:justify-between">
              <div className="grid grid-cols-2 gap-2 md:flex">
                {step === 2 && (
                  <button type="button" onClick={() => goTo(1)} className={`${btnSecondary} whitespace-nowrap`}>
                    ← Back
                  </button>
                )}
                <button type="button" onClick={saveDraft} className={`${btnSecondary} whitespace-nowrap ${step === 1 ? "col-span-2" : ""}`}>
                  Save as Draft
                </button>
              </div>
              <div className="flex flex-col gap-2 md:flex-row">
                {!editing && state.profile.status !== "COMPLETED" && (
                  <button type="button" onClick={onSkip} className={btnSecondary}>
                    Skip for now — browse talent
                  </button>
                )}
                {editing && (
                  <button type="button" onClick={onSkip} className={btnSecondary}>
                    Cancel
                  </button>
                )}
                <button type="button" onClick={step === 1 ? continueFrom1 : finish} className={btnPrimary}>
                  Save &amp; Continue →
                </button>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <HiringProgressCard api={api} accountKey={accountKey} onEdit={(s) => goTo(s)} />
          <VerificationCard api={api} accountKey={accountKey} onRequestVerification={() => setVerifyOpen(true)} />
          <WhyCompleteCard />
        </aside>
      </div>
    </div>
  );
}
