/**
 * The vacancy lifecycle (HLD §7, LLD §5.2).
 * Staff (Module 11) approval, Trust and Safety and the scheduler are
 * SIMULATED by `simulate*` functions — hirers never get staff authority.
 */

import { HireError } from "./errors";
import { htNow, nextId, scopedData, withScoped } from "./htStore";
import type { AuthorizedScope } from "./contextService";
import type {
  HireTalentState,
  HirerVacancy,
  VacancyDraftFields,
  VacancyEvent,
  VacancyStatus,
} from "../types";

export const VACANCY_VALIDITY_DAYS = 30;
const DAY = 86_400_000;

export const STATUS_LABELS: Record<VacancyStatus, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending approval",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
  PAUSED: "Paused",
  RESTRICTED: "Restricted",
  CLOSED: "Closed",
  EXPIRED: "Expired",
};

export const STATUS_STYLES: Record<VacancyStatus, string> = {
  DRAFT: "border-[#cbdad7] bg-[#f4f8f7] text-[#3d5856]",
  PENDING_APPROVAL: "border-[#f0dca8] bg-[#fdf7e6] text-[#7a5b12]",
  PUBLISHED: "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]",
  REJECTED: "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]",
  PAUSED: "border-[#bcd3f5] bg-[#eef4ff] text-[#2456a6]",
  RESTRICTED: "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]",
  CLOSED: "border-[#d7dcdb] bg-[#f2f4f4] text-[#5b6b69]",
  EXPIRED: "border-[#d7dcdb] bg-[#f2f4f4] text-[#5b6b69]",
};

export const EMPTY_VACANCY_FIELDS: VacancyDraftFields = {
  title: "",
  profession: "",
  industry: "",
  employmentType: "",
  workMode: "",
  openings: 1,
  city: "",
  locality: "",
  payType: "RANGE",
  payMin: "",
  payMax: "",
  payPeriod: "MONTH",
  experienceMinYears: "",
  fresherFriendly: false,
  qualification: "",
  description: "",
  responsibilities: "",
  skills: [],
};

/** Changing any of these after publication requires re-approval (new material revision). */
const MATERIAL_FIELDS: (keyof VacancyDraftFields)[] = [
  "title",
  "profession",
  "industry",
  "employmentType",
  "workMode",
  "city",
  "payType",
  "payMin",
  "payMax",
  "payPeriod",
  "experienceMinYears",
  "fresherFriendly",
  "qualification",
  "description",
  "responsibilities",
  "skills",
];

export function isMaterialChange(a: VacancyDraftFields, b: VacancyDraftFields): boolean {
  return MATERIAL_FIELDS.some((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
}

export type VacancyErrors = Partial<Record<keyof VacancyDraftFields, string>>;

export function validateVacancy(f: VacancyDraftFields, forSubmit: boolean): VacancyErrors {
  const e: VacancyErrors = {};
  const title = f.title.trim();
  if (title.length < 3) e.title = "Enter a job title (at least 3 characters).";
  else if (title.length > 80) e.title = "Keep the title under 80 characters.";
  if (!forSubmit) return e;
  if (!f.profession) e.profession = "Select a profession.";
  if (!f.employmentType) e.employmentType = "Select an employment type.";
  if (!f.workMode) e.workMode = "Select a work mode.";
  if (!Number.isInteger(f.openings) || f.openings < 1 || f.openings > 500) e.openings = "Openings must be between 1 and 500.";
  if (f.workMode !== "REMOTE" && !f.city) e.city = "Select the job city.";
  if (f.payType === "RANGE") {
    const min = Number(f.payMin);
    const max = Number(f.payMax);
    if (!f.payMin || !Number.isFinite(min) || min <= 0) e.payMin = "Enter the minimum pay, or choose “Not disclosed”.";
    else if (f.payMax && (!Number.isFinite(max) || max < min)) e.payMax = "Maximum must be greater than or equal to minimum.";
  }
  if (f.experienceMinYears && !/^\d{1,2}$/.test(f.experienceMinYears)) e.experienceMinYears = "Enter whole years (0–40).";
  if (f.description.trim().length < 30) e.description = "Describe the role in at least 30 characters.";
  if (f.description.length > 2000) e.description = "Keep the description under 2,000 characters.";
  if (f.skills.length === 0) e.skills = "Add at least one skill.";
  return e;
}

function event(v: HirerVacancy, type: string, actor: VacancyEvent["actor"], at: string, to?: VacancyStatus, note?: string): VacancyEvent[] {
  return [...v.events, { seq: v.events.length + 1, type, from: v.status, to, actor, note, at }];
}

function getVacancy(state: HireTalentState, scope: AuthorizedScope, id: string): HirerVacancy {
  const v = scopedData(state, scope.contextId).vacancies[id];
  if (!v) throw new HireError("NOT_FOUND");
  return v;
}

function putVacancy(state: HireTalentState, scope: AuthorizedScope, v: HirerVacancy): HireTalentState {
  return withScoped(state, scope.contextId, (d) => ({ ...d, vacancies: { ...d.vacancies, [v.id]: v } }));
}

// ───────────── drafts ─────────────

const dupKey = (f: VacancyDraftFields) => `${f.title.trim().toLowerCase().replace(/\s+/g, " ")}|${f.city}|${f.employmentType}`;

export function createVacancyDraft(
  state: HireTalentState,
  scope: AuthorizedScope,
  fields: VacancyDraftFields,
  idempotencyKey: string
): [string, HireTalentState] {
  const data = scopedData(state, scope.contextId);
  const replay = data.idempotency[`vacancy:${idempotencyKey}`];
  if (replay && data.vacancies[replay]) return [replay, state];
  const errors = validateVacancy(fields, false);
  if (errors.title) throw new HireError("STATE_CONFLICT", errors.title);
  const duplicate = Object.values(data.vacancies).find(
    (v) => !["CLOSED", "EXPIRED"].includes(v.status) && dupKey(v.fields) === dupKey(fields)
  );
  if (duplicate) {
    throw new HireError(
      "STATE_CONFLICT",
      `A vacancy with the same title, city and employment type already exists (${STATUS_LABELS[duplicate.status]}). Edit that one instead.`
    );
  }
  const [id, s1] = nextId(state);
  const iso = new Date(htNow(state)).toISOString();
  const v: HirerVacancy = {
    id,
    contextId: scope.contextId,
    representationMode: scope.mode,
    authorizationId: scope.authorization?.id ?? null,
    hirerLabel: scope.mode === "PERSONAL" ? "Personal hiring" : scope.label.replace(/^Hiring for /, ""),
    fields,
    status: "DRAFT",
    version: 1,
    materialRevision: 1,
    approvedRevision: null,
    rejectionReason: null,
    pauseReason: null,
    restriction: null,
    publishedAt: null,
    expiresAt: null,
    views: 0,
    events: [{ seq: 1, type: "CREATED", to: "DRAFT", actor: "HIRER", at: iso }],
    createdAt: iso,
    updatedAt: iso,
  };
  return [
    id,
    withScoped(s1, scope.contextId, (d) => ({
      ...d,
      vacancies: { ...d.vacancies, [id]: v },
      idempotency: { ...d.idempotency, [`vacancy:${idempotencyKey}`]: id },
    })),
  ];
}

/** updateVacancy with expectedVersion; material edits of a published/paused vacancy go back to approval. */
export function updateVacancy(
  state: HireTalentState,
  scope: AuthorizedScope,
  id: string,
  expectedVersion: number,
  fields: VacancyDraftFields,
  guards: TransitionGuards
): { state: HireTalentState; reapproval: boolean } {
  const v = getVacancy(state, scope, id);
  if (v.version !== expectedVersion) throw new HireError("STALE_VERSION");
  if (["CLOSED", "EXPIRED", "RESTRICTED"].includes(v.status)) throw new HireError("VACANCY_TRANSITION_INVALID", "This vacancy can no longer be edited.");
  const errors = validateVacancy(fields, false);
  if (errors.title) throw new HireError("STATE_CONFLICT", errors.title);
  const data = scopedData(state, scope.contextId);
  const duplicate = Object.values(data.vacancies).find(
    (o) => o.id !== id && !["CLOSED", "EXPIRED"].includes(o.status) && dupKey(o.fields) === dupKey(fields)
  );
  if (duplicate) throw new HireError("STATE_CONFLICT", "Another vacancy already has the same title, city and employment type.");
  const material = isMaterialChange(v.fields, fields);
  const iso = new Date(htNow(state)).toISOString();
  if (!material) {
    return { state: putVacancy(state, scope, { ...v, fields, version: v.version + 1, updatedAt: iso, events: event(v, "EDIT", "HIRER", iso, v.status, "Non-material edit") }), reapproval: false };
  }
  if (v.status === "PUBLISHED" || v.status === "PAUSED") {
    // Re-submission follows the same checks as SUBMIT.
    const submitErrors = validateVacancy(fields, true);
    if (Object.keys(submitErrors).length) throw new HireError("STATE_CONFLICT", Object.values(submitErrors)[0]);
    guards.readiness();
    assertRepresentation(v, scope, guards);
    return {
      state: putVacancy(state, scope, {
        ...v,
        fields,
        status: "PENDING_APPROVAL",
        pauseReason: null,
        version: v.version + 1,
        materialRevision: v.materialRevision + 1,
        updatedAt: iso,
        events: event(v, "MATERIAL_EDIT", "HIRER", iso, "PENDING_APPROVAL", `Revision ${v.materialRevision + 1} needs approval; the previous approval no longer applies.`),
      }),
      reapproval: true,
    };
  }
  const bump = v.status === "PENDING_APPROVAL" || v.approvedRevision != null;
  return {
    state: putVacancy(state, scope, {
      ...v,
      fields,
      version: v.version + 1,
      materialRevision: bump ? v.materialRevision + 1 : v.materialRevision,
      updatedAt: iso,
      events: event(v, "EDIT", "HIRER", iso, v.status, bump ? `Material revision ${v.materialRevision + 1}` : undefined),
    }),
    reapproval: v.status === "PENDING_APPROVAL",
  };
}

export function deleteDraft(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (v.status !== "DRAFT" || v.approvedRevision != null) throw new HireError("VACANCY_TRANSITION_INVALID", "Only unsubmitted drafts can be deleted.");
  return withScoped(state, scope.contextId, (d) => {
    const vacancies = { ...d.vacancies };
    delete vacancies[id];
    return { ...d, vacancies };
  });
}

// ───────────── hirer transitions ─────────────

export interface TransitionGuards {
  /** RE-01 readiness — throws READINESS_REQUIRED. */
  readiness: () => void;
  /** Current live company authorization id for this vacancy's company, or null. */
  liveCompanyAuthorizationId: () => string | null;
}

function assertRepresentation(v: HirerVacancy, scope: AuthorizedScope, guards: TransitionGuards): string | null {
  if (v.representationMode === "OFFICIAL") {
    if (scope.mode !== "OFFICIAL" || scope.contextId !== v.contextId) throw new HireError("CONTEXT_NOT_AUTHORIZED");
    return null;
  }
  if (v.representationMode === "COMPANY_SELF_SERVICE") {
    const live = guards.liveCompanyAuthorizationId();
    if (!live) throw new HireError("VERIFICATION_REQUIRED_TO_PUBLISH");
    return live;
  }
  return null;
}

export type HirerCommand = "SUBMIT" | "PAUSE" | "RESUME" | "CLOSE" | "WITHDRAW_SUBMISSION";

export function transitionVacancy(
  state: HireTalentState,
  scope: AuthorizedScope,
  id: string,
  expectedVersion: number,
  command: HirerCommand,
  guards: TransitionGuards
): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (v.version !== expectedVersion) throw new HireError("STALE_VERSION");
  const now = htNow(state);
  const iso = new Date(now).toISOString();
  const invalid = () => new HireError("VACANCY_TRANSITION_INVALID");
  switch (command) {
    case "SUBMIT": {
      if (v.status !== "DRAFT" && v.status !== "REJECTED") throw invalid();
      const errors = validateVacancy(v.fields, true);
      if (Object.keys(errors).length) throw new HireError("STATE_CONFLICT", "Complete the required vacancy details before submitting.");
      guards.readiness();
      const authId = assertRepresentation(v, scope, guards);
      const resubmit = v.status === "REJECTED";
      return putVacancy(state, scope, {
        ...v,
        status: "PENDING_APPROVAL",
        authorizationId: authId ?? v.authorizationId,
        materialRevision: resubmit ? v.materialRevision + 1 : v.materialRevision,
        rejectionReason: null,
        version: v.version + 1,
        updatedAt: iso,
        events: event(v, "SUBMIT", "HIRER", iso, "PENDING_APPROVAL", "Submitted for review. No charge on submission."),
      });
    }
    case "WITHDRAW_SUBMISSION":
      throw new HireError("PRODUCT_DISABLED", "Withdrawing a submission is pending a Product decision.");
    case "PAUSE": {
      if (v.status !== "PUBLISHED") throw invalid();
      return putVacancy(state, scope, {
        ...v,
        status: "PAUSED",
        pauseReason: "HIRER_PAUSED",
        version: v.version + 1,
        updatedAt: iso,
        events: event(v, "PAUSE", "HIRER", iso, "PAUSED", "Paused by hirer. Applicants are not notified."),
      });
    }
    case "RESUME": {
      if (v.status !== "PAUSED") throw invalid();
      if (v.restriction) throw invalid();
      if (v.expiresAt && new Date(v.expiresAt).getTime() <= now) throw new HireError("VACANCY_TRANSITION_INVALID", "This vacancy has expired.");
      if (v.approvedRevision !== v.materialRevision) throw new HireError("VACANCY_TRANSITION_INVALID", "This revision is not approved yet.");
      const authId = assertRepresentation(v, scope, guards);
      return putVacancy(state, scope, {
        ...v,
        status: "PUBLISHED",
        authorizationId: authId ?? v.authorizationId,
        pauseReason: null,
        version: v.version + 1,
        updatedAt: iso,
        events: event(v, "RESUME", "HIRER", iso, "PUBLISHED", "Resumed — no charge."),
      });
    }
    case "CLOSE": {
      if (v.status !== "PUBLISHED" && v.status !== "PAUSED") throw invalid();
      return putVacancy(state, scope, {
        ...v,
        status: "CLOSED",
        pauseReason: null,
        version: v.version + 1,
        updatedAt: iso,
        events: event(v, "CLOSE", "HIRER", iso, "CLOSED", "Closed. Applicants receive one closure update."),
      });
    }
  }
}

// ───────────── simulated owners (Module 11 staff, Trust & Safety, scheduler) ─────────────

export function simulateStaffDecision(
  state: HireTalentState,
  scope: AuthorizedScope,
  id: string,
  decision: { approve: true; materialRevision: number } | { approve: false; materialRevision: number; reason: string },
  liveCompanyAuthorizationId: string | null
): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (v.status !== "PENDING_APPROVAL") throw new HireError("VACANCY_TRANSITION_INVALID");
  if (decision.materialRevision !== v.materialRevision) throw new HireError("STALE_VERSION", "The vacancy changed after review started. Review the latest revision.");
  const now = htNow(state);
  const iso = new Date(now).toISOString();
  if (!decision.approve) {
    if (!decision.reason) throw new HireError("STATE_CONFLICT", "A reason code is required to reject.");
    return putVacancy(state, scope, {
      ...v,
      status: "REJECTED",
      rejectionReason: decision.reason,
      version: v.version + 1,
      updatedAt: iso,
      events: event(v, "REJECT", "STAFF (simulated)", iso, "REJECTED", decision.reason),
    });
  }
  if (v.representationMode === "COMPANY_SELF_SERVICE" && (!liveCompanyAuthorizationId || liveCompanyAuthorizationId !== v.authorizationId)) {
    throw new HireError("VERIFICATION_REQUIRED_TO_PUBLISH", "The hirer's company authorization is no longer valid, so this revision cannot be published.");
  }
  const firstPublish = !v.publishedAt;
  return putVacancy(state, scope, {
    ...v,
    status: "PUBLISHED",
    approvedRevision: v.materialRevision,
    rejectionReason: null,
    publishedAt: v.publishedAt ?? iso,
    expiresAt: firstPublish || !v.expiresAt ? new Date(now + VACANCY_VALIDITY_DAYS * DAY).toISOString() : v.expiresAt,
    version: v.version + 1,
    updatedAt: iso,
    events: event(
      v,
      "APPROVE",
      "STAFF (simulated)",
      iso,
      "PUBLISHED",
      `Approved revision ${v.materialRevision}. Posting fee/allowance not applied — price policy is unpublished.`
    ),
  });
}

export function simulateRestrict(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (!["PENDING_APPROVAL", "PUBLISHED", "PAUSED"].includes(v.status)) throw new HireError("VACANCY_TRANSITION_INVALID");
  const iso = new Date(htNow(state)).toISOString();
  return putVacancy(state, scope, {
    ...v,
    status: "RESTRICTED",
    restriction: { reference: `TS-${v.id}-${v.version}`, priorStatus: v.status },
    version: v.version + 1,
    updatedAt: iso,
    events: event(v, "RESTRICT", "TRUST_AND_SAFETY (simulated)", iso, "RESTRICTED", "Under policy review"),
  });
}

export function simulateRelease(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (v.status !== "RESTRICTED" || !v.restriction) throw new HireError("VACANCY_TRANSITION_INVALID");
  const now = htNow(state);
  const iso = new Date(now).toISOString();
  const approvedAndValid =
    v.approvedRevision === v.materialRevision && (!v.expiresAt || new Date(v.expiresAt).getTime() > now) && v.restriction.priorStatus !== "PENDING_APPROVAL";
  const to: VacancyStatus = approvedAndValid ? "PAUSED" : "PENDING_APPROVAL";
  return putVacancy(state, scope, {
    ...v,
    status: to,
    restriction: null,
    pauseReason: to === "PAUSED" ? "RELEASED_FROM_RESTRICTION" : null,
    version: v.version + 1,
    updatedAt: iso,
    events: event(v, "RELEASE", "TRUST_AND_SAFETY (simulated)", iso, to, to === "PAUSED" ? "Released — resume when ready" : "Released — needs approval again"),
  });
}

export function simulateExpire(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (!["PUBLISHED", "PAUSED", "RESTRICTED"].includes(v.status)) throw new HireError("VACANCY_TRANSITION_INVALID");
  const iso = new Date(htNow(state)).toISOString();
  return putVacancy(state, scope, {
    ...v,
    status: "EXPIRED",
    restriction: null,
    pauseReason: null,
    expiresAt: iso,
    version: v.version + 1,
    updatedAt: iso,
    events: event(v, "EXPIRY", "SYSTEM", iso, "EXPIRED"),
  });
}

export function simulateViews(state: HireTalentState, scope: AuthorizedScope, id: string, n: number): HireTalentState {
  const v = getVacancy(state, scope, id);
  if (v.status !== "PUBLISHED") throw new HireError("VACANCY_TRANSITION_INVALID", "Only published vacancies receive views.");
  return putVacancy(state, scope, { ...v, views: v.views + n });
}
