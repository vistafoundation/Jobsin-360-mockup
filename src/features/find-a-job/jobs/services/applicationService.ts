/**
 * Mock Recruitment command handlers for the candidate side (LLD §5.3–5.8).
 * Each function is pure over `CareerState` and either returns the next state
 * or throws a `RecruitmentError` carrying the documented error code. The
 * hook commits results through `careerStore.updateCareer` (one "transaction").
 *
 * SIMULATED: signatures and digests are deterministic browser hashes, and the
 * snapshot is stored as plain JSON with a SHA-256 hash — production encrypts
 * it with a per-candidate key. Nothing here talks to a real backend.
 */

import type { ProfessionalProfileRecord } from "../../types";
import { cityLabel } from "../data/taxonomy";
import type {
  Application,
  ApplicationEvent,
  ApplicationStage,
  CareerState,
  Conversation,
  JobFeedback,
  JobReport,
  PreflightResult,
  RecruitmentErrorCode,
  RecruiterInvitation,
  SharedField,
  SharingPreview,
  Vacancy,
} from "../types";
import { allocateId } from "./careerStore";
import { isLive } from "./discoveryService";
import { checkApplyReadiness, confirmedResumeRevision, profileProjection } from "./profilePort";

export const CONSENT_POLICY_VERSION = 3;
export const DAILY_APPLY_CAP = 30;
export const INVITATION_EXPIRY_DAYS = 7;
const PREVIEW_TTL_MS = 10 * 60 * 1000;
const FINAL_STAGES: ApplicationStage[] = ["REJECTED", "HIRED"];

export class RecruitmentError extends Error {
  constructor(
    public code: RecruitmentErrorCode,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

/** FNV-1a 32-bit — deterministic digest for the simulated signed preview. */
export function digest(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

async function sha256(input: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return digest(input).repeat(8);
  }
}

const nowIso = () => new Date().toISOString();

function recipientOf(v: Vacancy): SharingPreview["recipient"] {
  return v.representationMode === "PERSONAL"
    ? { kind: "PERSONAL_HIRER", name: v.hirerName }
    : { kind: "ORGANIZATION", name: v.hirerName };
}

// ───────────── Preflight (§5.3) ─────────────

export function preflight(
  vacancy: Vacancy | undefined,
  record: ProfessionalProfileRecord,
  now: number
): PreflightResult {
  if (!vacancy || !isLive(vacancy, now)) {
    return { ready: false, missing: [], error: "VACANCY_NOT_ACCEPTING" };
  }
  const missing = checkApplyReadiness(record);
  if (missing.includes("age")) return { ready: false, missing, error: "AGE_ELIGIBILITY_REQUIRED" };
  if (missing.length) return { ready: false, missing, error: "APPLY_NOT_READY" };
  return { ready: true, missing: [] };
}

// ───────────── Sharing preview (§5.6) ─────────────

const LOCKED = ["fullName", "qualification", "skills", "textResume"] as const;
/** Included by default; candidate may untick. Field set is an open Product/Privacy gate. */
const DEFAULT_ON = ["location", "designation", "experience", "currentCompany"] as const;
/** RE-04: email and mobile optional and unchecked by default. */
const DEFAULT_OFF = ["email", "phone", "photo"] as const;

const FIELD_LABELS: Record<string, string> = {
  fullName: "Full name",
  qualification: "Education / qualification",
  skills: "Skills",
  textResume: "Text Resume",
  location: "Location",
  designation: "Current profession",
  experience: "Work experience",
  currentCompany: "Current / previous company",
  email: "Email",
  phone: "Mobile number",
  photo: "Profile photo",
};

export function buildSharingPreview(
  vacancy: Vacancy,
  record: ProfessionalProfileRecord,
  state: CareerState,
  now: number
): SharingPreview {
  const p = profileProjection(record);
  const resumeRevision = confirmedResumeRevision(record);
  const values: Record<string, string> = {
    ...p,
    textResume: resumeRevision ? `AI Text Resume · revision of ${new Date(resumeRevision).toLocaleString()}` : "",
  };
  const lockedFields: SharedField[] = LOCKED.map((id) => ({
    id,
    label: FIELD_LABELS[id],
    value: values[id],
    locked: true,
  }));
  const pref = new Set(state.sharingPreference.optionalFieldIds);
  const optionalFields = [...DEFAULT_ON, ...DEFAULT_OFF].map((id) => ({
    id,
    label: FIELD_LABELS[id],
    value: values[id],
    locked: false,
    available: Boolean(values[id]),
  }));
  const allValues = [...lockedFields, ...optionalFields].map((f) => `${f.id}=${f.value}`).join("|");
  const expiresAt = now + PREVIEW_TTL_MS;
  const d = digest(
    [vacancy.id, vacancy.materialRevision, CONSENT_POLICY_VERSION, resumeRevision, allValues].join("#")
  );
  return {
    previewRef: `pv.${vacancy.id}.${expiresAt}.${d}`,
    vacancyId: vacancy.id,
    expiresAt,
    consentPolicyVersion: CONSENT_POLICY_VERSION,
    resumeRevision,
    recipient: recipientOf(vacancy),
    lockedFields,
    optionalFields,
    defaultSelectedIds: initialSelection(optionalFields, pref, state.sharingPreference.version > 1),
    digest: d,
  };
}

function initialSelection(
  fields: { id: string; available: boolean }[],
  saved: Set<string>,
  hasSavedPreference: boolean
): string[] {
  return fields
    .filter((f) => f.available)
    .filter((f) =>
      hasSavedPreference ? saved.has(f.id) : (DEFAULT_ON as readonly string[]).includes(f.id)
    )
    .map((f) => f.id);
}

// ───────────── Submit (§5.4) ─────────────

export interface SubmitInput {
  vacancy: Vacancy | undefined;
  record: ProfessionalProfileRecord;
  preview: SharingPreview;
  selectedOptionalFieldIds: string[];
  idempotencyKey: string;
  now: number;
}

export async function submitApplication(
  state: CareerState,
  input: SubmitInput
): Promise<{ state: CareerState; applicationId: string; reapplied: boolean }> {
  const { vacancy, record, preview, selectedOptionalFieldIds, idempotencyKey, now } = input;
  const fingerprint = digest(`${preview.vacancyId}|${[...selectedOptionalFieldIds].sort().join(",")}`);

  const replay = state.idempotency[idempotencyKey];
  if (replay) {
    if (replay.fingerprint !== fingerprint) {
      throw new RecruitmentError("STATE_CONFLICT", "This request was already used for a different submission.");
    }
    return { state, applicationId: replay.applicationId, reapplied: false };
  }

  const pf = preflight(vacancy, record, now);
  if (!pf.ready || !vacancy) {
    throw new RecruitmentError(pf.error ?? "APPLY_NOT_READY", "Not ready to apply.", pf.missing);
  }

  // Verify the signed preview still matches the protected facts (409 otherwise).
  const fresh = buildSharingPreview(vacancy, record, state, now);
  const allowed = new Set(preview.optionalFields.filter((f) => f.available).map((f) => f.id));
  if (
    preview.vacancyId !== vacancy.id ||
    preview.expiresAt < now ||
    fresh.digest !== preview.digest ||
    selectedOptionalFieldIds.some((id) => !allowed.has(id))
  ) {
    throw new RecruitmentError(
      "SHARING_SELECTION_STALE",
      "Your details or this job changed since the preview. Review what will be shared and apply again."
    );
  }

  const existing = Object.values(state.applications).find((a) => a.vacancyId === vacancy.id);
  if (existing?.state === "ACTIVE") {
    throw new RecruitmentError("ALREADY_APPLIED", "You have already applied for this job.");
  }

  const since = now - 24 * 60 * 60 * 1000;
  const recent = state.applyLog.filter((t) => new Date(t).getTime() > since);
  if (recent.length >= DAILY_APPLY_CAP) {
    throw new RecruitmentError("RATE_LIMITED", `You can apply for up to ${DAILY_APPLY_CAP} jobs a day.`);
  }

  const at = new Date(now).toISOString();
  const fields: SharedField[] = [
    ...preview.lockedFields,
    ...preview.optionalFields
      .filter((f) => selectedOptionalFieldIds.includes(f.id))
      .map(({ id, label, value }) => ({ id, label, value, locked: false })),
  ];
  const resume = record.resume ? structuredClone(record.resume) : null;
  const snapshotBody = JSON.stringify({ fields, resume, vacancy: vacancy.id, at });
  const snapshotHash = await sha256(snapshotBody);

  let next = state;
  let appId = existing?.id;
  if (!appId) {
    [appId, next] = allocateId(next);
  }
  const prev = existing;
  const revision = (prev?.submissionCount ?? 0) + 1;
  const submission = {
    revision,
    submittedAt: at,
    selectedFieldIds: fields.map((f) => f.id),
    fields,
    resume,
    consentPolicyVersion: preview.consentPolicyVersion,
    consentEvidence: {
      previewDigest: preview.digest,
      confirmedAt: at,
      statement: `I agree to share the selected details with ${preview.recipient.name} for this job.`,
    },
    profileVersions: { profileUpdatedAt: record.updatedAt, resumeRevision: preview.resumeRevision },
    snapshotHash,
    recipient: preview.recipient,
  };

  const app: Application = prev
    ? {
        ...prev,
        state: "ACTIVE",
        stage: "APPLIED",
        withdrawReason: null,
        submissionCount: revision,
        version: prev.version + 1,
        viewedAt: null,
        // Interest is bound to the submission it was sent for; a new revision starts without one.
        interest: null,
        lastActivityAt: at,
        submissions: [...prev.submissions, submission],
        events: appendEvents(prev.events, [
          { type: "REAPPLIED", toValue: `Revision ${revision}`, actorKind: "CANDIDATE", occurredAt: at, meaningful: true },
          { type: "STAGE", fromValue: prev.stage, toValue: "APPLIED", actorKind: "SYSTEM", occurredAt: at, meaningful: true },
        ]),
      }
    : {
        id: appId,
        vacancyId: vacancy.id,
        vacancySummary: {
          title: vacancy.title,
          hirerName: vacancy.hirerName,
          cityLabel: cityLabel(vacancy.cityCode),
          representationMode: vacancy.representationMode,
        },
        state: "ACTIVE",
        stage: "APPLIED",
        withdrawReason: null,
        submissionCount: 1,
        version: 1,
        viewedAt: null,
        joiningConfirmedAt: null,
        lastActivityAt: at,
        firstSubmittedAt: at,
        submissions: [submission],
        events: appendEvents([], [
          { type: "SUBMITTED", toValue: "APPLIED", actorKind: "CANDIDATE", occurredAt: at, meaningful: true },
        ]),
        interest: null,
      };

  // Old chat permission is never restored by reapplication (HLD §10).
  const conversations = { ...next.conversations };
  if (prev) {
    for (const key of Object.keys(conversations)) {
      if (key.startsWith(`app:${app.id}:`)) conversations[key] = { ...conversations[key], readOnly: true };
    }
  }

  next = {
    ...next,
    applications: { ...next.applications, [app.id]: app },
    conversations,
    feedGeneration: next.feedGeneration + 1,
    lastSeenFeedGeneration: next.feedGeneration + 1,
    applyLog: [...recent, at],
    idempotency: { ...next.idempotency, [idempotencyKey]: { fingerprint, applicationId: app.id } },
  };
  return { state: next, applicationId: app.id, reapplied: Boolean(prev) };
}

function appendEvents(
  events: ApplicationEvent[],
  added: Omit<ApplicationEvent, "sequence">[]
): ApplicationEvent[] {
  let seq = events.length ? events[events.length - 1].sequence : 0;
  return [...events, ...added.map((e) => ({ ...e, sequence: (seq += 1) }))];
}

// ───────────── Withdraw (§5.5) ─────────────

export function canWithdraw(app: Application): boolean {
  return app.state === "ACTIVE" && !FINAL_STAGES.includes(app.stage);
}

export function withdrawApplication(state: CareerState, appId: string, expectedVersion: number): CareerState {
  const app = state.applications[appId];
  if (!app) throw new RecruitmentError("NOT_FOUND", "Application not found.");
  if (app.version !== expectedVersion) {
    throw new RecruitmentError("STALE_VERSION", "This application changed. Review the latest status first.");
  }
  if (!canWithdraw(app)) {
    throw new RecruitmentError("STATE_CONFLICT", "This application can no longer be withdrawn.");
  }
  const at = nowIso();
  const updated: Application = {
    ...app,
    state: "WITHDRAWN",
    withdrawReason: "CANDIDATE",
    version: app.version + 1,
    lastActivityAt: at,
    events: appendEvents(app.events, [
      { type: "WITHDRAWN", toValue: "WITHDRAWN", actorKind: "CANDIDATE", occurredAt: at, meaningful: true },
    ]),
  };
  const conversations = { ...state.conversations };
  const key = `app:${app.id}:rev:${app.submissionCount}`;
  if (conversations[key]) {
    conversations[key] = {
      ...conversations[key],
      readOnly: true,
      messages: [...conversations[key].messages, { from: "system", text: "Application withdrawn. This conversation is now read-only.", at }],
    };
  }
  return bumpFeed({ ...state, applications: { ...state.applications, [appId]: updated }, conversations }, true);
}

function bumpFeed(state: CareerState, own = false): CareerState {
  const gen = state.feedGeneration + 1;
  return { ...state, feedGeneration: gen, lastSeenFeedGeneration: own ? gen : state.lastSeenFeedGeneration };
}

// ───────────── Interest and invitation responses (§5.7) ─────────────

export function respondToInterest(
  state: CareerState,
  appId: string,
  decision: "ACCEPT" | "REJECT",
  expectedVersion: number
): CareerState {
  const app = state.applications[appId];
  if (!app || !app.interest) throw new RecruitmentError("NOT_FOUND", "Interest not found.");
  if (app.state !== "ACTIVE") throw new RecruitmentError("STATE_CONFLICT", "The application is not active.");
  if (app.interest.version !== expectedVersion) {
    throw new RecruitmentError("STALE_VERSION", "This interest changed. Refresh and try again.");
  }
  if (app.interest.status !== "PENDING") {
    throw new RecruitmentError("STATE_CONFLICT", "You have already responded to this interest.");
  }
  const at = nowIso();
  const status = decision === "ACCEPT" ? "ACCEPTED" : "REJECTED";
  const updated: Application = {
    ...app,
    interest: { ...app.interest, status, version: app.interest.version + 1, respondedAt: at },
    lastActivityAt: at,
    version: app.version + 1,
    events: appendEvents(app.events, [
      { type: "INTEREST_RESPONDED", toValue: status, actorKind: "CANDIDATE", occurredAt: at, meaningful: true },
    ]),
  };
  let conversations = state.conversations;
  if (decision === "ACCEPT") {
    const key = `app:${app.id}:rev:${app.interest.submissionRevision}`;
    conversations = {
      ...conversations,
      [key]: {
        key,
        title: app.vacancySummary.hirerName,
        subtitle: `Application · ${app.vacancySummary.title}`,
        readOnly: false,
        messages: [
          { from: "system", text: "You accepted the hirer's interest. You can now talk here — interviews and offers are arranged in chat.", at },
          // Sample jobs get a simulated greeting; Hire Talent jobs (`ht:` ids) have a real hirer who replies in their inbox.
          ...(app.vacancyId.startsWith("ht:")
            ? []
            : [{ from: "them" as const, text: `Hello! Thanks for accepting. We'd like to discuss the ${app.vacancySummary.title} role with you.`, at }]),
        ],
      },
    };
  }
  return bumpFeed({ ...state, applications: { ...state.applications, [appId]: updated }, conversations }, true);
}

export function respondToInvitation(
  state: CareerState,
  invitationId: string,
  decision: "ACCEPT" | "DECLINE",
  privateReason: string,
  now: number
): CareerState {
  const inv = state.invitations[invitationId];
  if (!inv) throw new RecruitmentError("NOT_FOUND", "Invitation not found.");
  if (inv.state === "EXPIRED" || (inv.state === "PENDING" && new Date(inv.expiresAt).getTime() <= now)) {
    throw new RecruitmentError("INVITATION_EXPIRED", "This invitation has expired.");
  }
  if (inv.state !== "PENDING") throw new RecruitmentError("STATE_CONFLICT", "You have already responded.");
  const at = new Date(now).toISOString();
  const updated: RecruiterInvitation = {
    ...inv,
    state: decision === "ACCEPT" ? "ACCEPTED" : "DECLINED",
    respondedAt: at,
    declineReasonPrivate: decision === "DECLINE" ? privateReason.trim().slice(0, 500) || null : null,
  };
  let conversations = state.conversations;
  if (decision === "ACCEPT") {
    const key = `inv:${inv.id}`;
    conversations = {
      ...conversations,
      [key]: {
        key,
        title: inv.hirerName,
        subtitle: `Opportunity · ${inv.opportunityTitle}`,
        readOnly: false,
        messages: [
          { from: "system", text: "You accepted this invitation. Accepting does not create a job application.", at },
          { from: "them", text: `Thank you! When would be a good time to talk about the ${inv.opportunityTitle} opportunity?`, at },
        ],
      },
    };
  }
  return { ...state, invitations: { ...state.invitations, [invitationId]: updated }, conversations };
}

/** Marks pending invitations past expiry as EXPIRED (scheduler stand-in). */
export function sweepExpiredInvitations(state: CareerState, now: number): CareerState {
  let changed = false;
  const invitations = { ...state.invitations };
  for (const inv of Object.values(invitations)) {
    if (inv.state === "PENDING" && new Date(inv.expiresAt).getTime() <= now) {
      invitations[inv.id] = { ...inv, state: "EXPIRED" };
      changed = true;
    }
  }
  return changed ? { ...state, invitations } : state;
}

// ───────────── Feedback and recently viewed (§5.2) ─────────────

const EMPTY_FEEDBACK: JobFeedback = {
  saved: false,
  savedAt: null,
  hidden: false,
  hiddenAt: null,
  hiddenMaterialRevision: null,
  notInterestedReason: null,
  notInterestedAt: null,
  notInterestedMaterialRevision: null,
};

function withFeedback(state: CareerState, vacancyId: string, patch: Partial<JobFeedback>): CareerState {
  const current = state.feedback[vacancyId] ?? EMPTY_FEEDBACK;
  return { ...state, feedback: { ...state.feedback, [vacancyId]: { ...current, ...patch } } };
}

export const setSaved = (s: CareerState, id: string, saved: boolean) =>
  withFeedback(s, id, { saved, savedAt: saved ? nowIso() : null });

export const hideJob = (s: CareerState, v: Vacancy) =>
  withFeedback(s, v.id, { hidden: true, hiddenAt: nowIso(), hiddenMaterialRevision: v.materialRevision });

export const unhideJob = (s: CareerState, id: string) =>
  withFeedback(s, id, { hidden: false, hiddenAt: null, hiddenMaterialRevision: null });

export const markNotInterested = (s: CareerState, v: Vacancy, reason: string) =>
  withFeedback(s, v.id, {
    notInterestedReason: reason || null,
    notInterestedAt: nowIso(),
    notInterestedMaterialRevision: v.materialRevision,
  });

export const undoNotInterested = (s: CareerState, id: string) =>
  withFeedback(s, id, { notInterestedReason: null, notInterestedAt: null, notInterestedMaterialRevision: null });

export function recordView(s: CareerState, v: Vacancy, source: string, now: number): CareerState {
  if (!isLive(v, now)) return s; // a denied detail request writes no view
  const at = new Date(now).toISOString();
  const prev = s.views[v.id];
  return {
    ...s,
    views: {
      ...s.views,
      [v.id]: prev
        ? { ...prev, lastViewedAt: at, openCount: prev.openCount + 1 }
        : { firstViewedAt: at, lastViewedAt: at, openCount: 1, source },
    },
  };
}

// ───────────── Reports (Trust and Safety stand-in) ─────────────

export function reportJob(
  s: CareerState,
  v: Vacancy,
  reason: string,
  details: string,
  evidence: string[]
): CareerState {
  const open = Object.values(s.reports).find((r) => r.vacancyId === v.id && r.status !== "RESOLVED");
  if (open) throw new RecruitmentError("STATE_CONFLICT", "You have already reported this job. We'll update you on its status.");
  const [id, next] = allocateId(s);
  const at = nowIso();
  const report: JobReport = {
    id,
    vacancyId: v.id,
    vacancyTitle: v.title,
    reason,
    details: details.trim().slice(0, 1000),
    evidence,
    status: "RECEIVED",
    createdAt: at,
    updatedAt: at,
  };
  return { ...next, reports: { ...next.reports, [id]: report } };
}

// ───────────── Conversations (M17 stand-in) ─────────────

export function sendMessage(s: CareerState, key: string, text: string): CareerState {
  const c: Conversation | undefined = s.conversations[key];
  if (!c || c.readOnly || !text.trim()) return s;
  return {
    ...s,
    conversations: {
      ...s.conversations,
      [key]: { ...c, messages: [...c.messages, { from: "me", text: text.trim().slice(0, 2000), at: nowIso() }] },
    },
  };
}

export { appendEvents, bumpFeed, FINAL_STAGES };
