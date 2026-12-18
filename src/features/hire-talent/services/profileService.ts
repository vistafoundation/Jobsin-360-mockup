/**
 * My Hiring Profile (Phase 1). Professional facts belong to the profile
 * owner; Hire Talent keeps only a working copy of the Step 1 form plus the
 * confirmed shared edits, and its own hiring requirements (Recruitment
 * contextual details), kept separate from candidate job preferences.
 */

import { HireError } from "./errors";
import { htNow } from "./htStore";
import { memberships, type ProfessionalFacts } from "./ownerAdapters";
import { LIMITS } from "../data/options";
import type { HireTalentState, HiringRequirements, ProfessionalDraft } from "../types";

export type ProfessionalErrors = Partial<Record<"fullName" | "location" | "designation" | "company" | "isAdultConfirmed", string>>;
export type RequirementErrors = Partial<
  Record<"hiringFor" | "companyMode" | "organizationContextId" | "hiringCompanyName" | "projectName" | "lookingFor" | "description" | "candidatesRequired" | "budget", string>
>;

const NAME_RE = /^[\p{L}][\p{L} .'’-]*$/u;
const PIN_RE = /^\d{6}$/;

export function draftFromFacts(facts: ProfessionalFacts): ProfessionalDraft {
  return {
    fullName: facts.fullName,
    location: facts.location,
    designation: facts.designation,
    company: facts.company,
    isAdultConfirmed: facts.isAdultConfirmed,
    savedAt: "",
  };
}

/** Form values: the auto-saved working copy, else the canonical facts (prefill). */
export function professionalForm(state: HireTalentState, facts: ProfessionalFacts): ProfessionalDraft {
  const d = state.profile.professionalDraft;
  if (!d) return draftFromFacts(facts);
  // Age eligibility from the profile owner is reused and never asked again.
  return facts.source.isAdultConfirmed === "profile" ? { ...d, isAdultConfirmed: true } : d;
}

export function validateProfessional(d: ProfessionalDraft): ProfessionalErrors {
  const e: ProfessionalErrors = {};
  const name = d.fullName.trim();
  if (name.length < 2) e.fullName = "Enter your full name.";
  else if (name.length > LIMITS.fullName) e.fullName = `Use ${LIMITS.fullName} characters or fewer.`;
  else if (!NAME_RE.test(name)) e.fullName = "Use letters, spaces, dots, apostrophes or hyphens only.";
  const loc = d.location.trim();
  if (loc.length < 2) e.location = "Enter a 6-digit PIN code or your city.";
  else if (/^\d+$/.test(loc) && !PIN_RE.test(loc)) e.location = "PIN codes have 6 digits.";
  else if (loc.length > LIMITS.location) e.location = `Use ${LIMITS.location} characters or fewer.`;
  const des = d.designation.trim();
  if (des.length < 2) e.designation = "Select or type your current designation or role.";
  else if (des.length > LIMITS.designation) e.designation = `Use ${LIMITS.designation} characters or fewer.`;
  if (d.company.trim().length > LIMITS.company) e.company = `Use ${LIMITS.company} characters or fewer.`;
  if (!d.isAdultConfirmed) e.isAdultConfirmed = "You must be 18 or older to hire on JOBSIN-360.";
  return e;
}

export function validateRequirements(accountKey: string, r: HiringRequirements): RequirementErrors {
  const e: RequirementErrors = {};
  if (!r.hiringFor) e.hiringFor = "Choose who you are hiring for.";
  if (r.hiringFor === "COMPANY") {
    if (!r.companyMode) e.companyMode = "Choose how you hire for the company.";
    if (r.companyMode === "OFFICIAL") {
      const m = memberships(accountKey).find((x) => x.contextId === r.organizationContextId);
      if (!m) e.organizationContextId = "Select your organization.";
      else if (!m.canRecruit) e.organizationContextId = "Your role in this organization does not include recruitment permission.";
    }
    if (r.companyMode === "SELF_SERVICE" && r.hiringCompanyName.trim().length < 2) {
      e.hiringCompanyName = "Enter the company you are hiring for.";
    }
  }
  if (r.hiringCompanyName.length > LIMITS.company) e.hiringCompanyName = `Use ${LIMITS.company} characters or fewer.`;
  if (r.projectName.length > LIMITS.projectName) e.projectName = `Use ${LIMITS.projectName} characters or fewer.`;
  if (r.lookingFor.length > LIMITS.lookingFor) e.lookingFor = `Use ${LIMITS.lookingFor} characters or fewer.`;
  if (r.description.length > LIMITS.description) e.description = `Use ${LIMITS.description} characters or fewer.`;
  const n = r.preferences.candidatesRequired.trim();
  if (n && (!/^\d{1,3}$/.test(n) || Number(n) < 1)) e.candidatesRequired = "Enter a number between 1 and 999.";
  if (r.preferences.budget.length > LIMITS.budget) e.budget = `Use ${LIMITS.budget} characters or fewer.`;
  return e;
}

export interface CompletionItem {
  id: string;
  label: string;
  step: 1 | 2;
  done: boolean;
  /** What was entered, for the preview tile. */
  value?: string;
  /** Why it matters, shown while missing. */
  hint: string;
}

/** Applicable required items — computed from current values, never hard-coded. */
export function completionItems(accountKey: string, state: HireTalentState, facts: ProfessionalFacts): CompletionItem[] {
  const d = professionalForm(state, facts);
  const pe = validateProfessional(d);
  const r = state.profile.requirements;
  const re = validateRequirements(accountKey, r);
  const items: CompletionItem[] = [
    { id: "fullName", label: "Full name", step: 1, done: !pe.fullName, value: d.fullName.trim(), hint: "Candidates see who is reaching out." },
    { id: "location", label: "PIN code or location", step: 1, done: !pe.location, value: d.location.trim(), hint: "Suggests talent near you." },
    { id: "designation", label: "Designation / role", step: 1, done: !pe.designation, value: d.designation.trim(), hint: "Builds trust with candidates." },
    { id: "age", label: "Age confirmation (18+)", step: 1, done: !pe.isAdultConfirmed, value: "Confirmed 18+", hint: "Required to contact candidates." },
    {
      id: "hiringFor",
      label: "Hiring for",
      step: 2,
      done: !re.hiringFor,
      value: r.hiringFor === "COMPANY" ? "A company" : r.hiringFor === "INDEPENDENT" ? "Myself / independent" : "",
      hint: "Tailors posts and suggestions.",
    },
  ];
  if (r.hiringFor === "COMPANY") {
    items.push({
      id: "companyMode",
      label: "Hiring mode",
      step: 2,
      done: !re.companyMode,
      value: r.companyMode === "OFFICIAL" ? "Official organization" : r.companyMode === "SELF_SERVICE" ? "Self-service" : "",
      hint: "Official or on your own.",
    });
    if (r.companyMode === "OFFICIAL")
      items.push({
        id: "org",
        label: "Organization",
        step: 2,
        done: !re.organizationContextId,
        value: memberships(accountKey).find((x) => x.contextId === r.organizationContextId)?.organizationName ?? "",
        hint: "Posts go out under your organization.",
      });
    if (r.companyMode === "SELF_SERVICE")
      items.push({ id: "company", label: "Hiring company", step: 2, done: !re.hiringCompanyName, value: r.hiringCompanyName.trim(), hint: "Shown on your job posts." });
  }
  return items;
}

export function completionSummary(accountKey: string, state: HireTalentState, facts: ProfessionalFacts) {
  const items = completionItems(accountKey, state, facts);
  const done = items.filter((i) => i.done).length;
  const step1 = items.filter((i) => i.step === 1).every((i) => i.done) && Boolean(state.profile.professionalConfirmed || state.profile.completedAt);
  const step2 = items.filter((i) => i.step === 2).every((i) => i.done) && state.profile.status === "COMPLETED";
  return { items, percent: Math.round((done / items.length) * 100), step1, step2, complete: step1 && step2 };
}

// ───────────── mutations ─────────────

function touch(state: HireTalentState, explicitDraft: boolean): HireTalentState["profile"] {
  const iso = new Date(htNow(state)).toISOString();
  return {
    ...state.profile,
    status: state.profile.status === "COMPLETED" ? "COMPLETED" : "DRAFT",
    updatedAt: iso,
    lastDraftSavedAt: explicitDraft ? iso : state.profile.lastDraftSavedAt,
  };
}

export function saveProfessionalDraft(state: HireTalentState, draft: ProfessionalDraft, explicit = false): HireTalentState {
  return { ...state, profile: { ...touch(state, explicit), professionalDraft: { ...draft, savedAt: new Date(htNow(state)).toISOString() } } };
}

export function confirmProfessional(state: HireTalentState, draft: ProfessionalDraft): HireTalentState {
  const errors = validateProfessional(draft);
  if (Object.keys(errors).length) throw new HireError("READINESS_REQUIRED", Object.values(errors)[0]);
  const saved = { ...draft, fullName: draft.fullName.trim(), location: draft.location.trim(), designation: draft.designation.trim(), company: draft.company.trim(), savedAt: new Date(htNow(state)).toISOString() };
  return { ...state, profile: { ...touch(state, false), professionalDraft: saved, professionalConfirmed: saved, step: 2 } };
}

export function saveRequirements(state: HireTalentState, requirements: HiringRequirements, explicit = false): HireTalentState {
  return { ...state, profile: { ...touch(state, explicit), requirements } };
}

export function setStep(state: HireTalentState, step: 1 | 2): HireTalentState {
  return { ...state, profile: { ...state.profile, step } };
}

export function completeProfile(accountKey: string, state: HireTalentState): HireTalentState {
  const errors = validateRequirements(accountKey, state.profile.requirements);
  if (Object.keys(errors).length) throw new HireError("READINESS_REQUIRED", Object.values(errors)[0]);
  const iso = new Date(htNow(state)).toISOString();
  return {
    ...state,
    profile: { ...state.profile, status: "COMPLETED", completedAt: state.profile.completedAt ?? iso, updatedAt: iso, step: 2 },
  };
}

export function skipSetup(state: HireTalentState): HireTalentState {
  return { ...state, profile: { ...state.profile, setupSkippedAt: new Date(htNow(state)).toISOString() } };
}

/** Inline readiness prompt: confirm only the missing items (SHARED_EDIT_HIRE_TALENT). */
export function saveReadinessItems(state: HireTalentState, facts: ProfessionalFacts, patch: Partial<ProfessionalDraft>): HireTalentState {
  const base = state.profile.professionalConfirmed ?? draftFromFacts(facts);
  const merged: ProfessionalDraft = { ...base, ...patch, savedAt: new Date(htNow(state)).toISOString() };
  const errors = validateProfessional(merged);
  if (Object.keys(errors).length) throw new HireError("READINESS_REQUIRED", Object.values(errors)[0]);
  return { ...state, profile: { ...state.profile, professionalConfirmed: merged, professionalDraft: merged } };
}
