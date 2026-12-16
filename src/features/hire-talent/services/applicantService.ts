/**
 * Employer-side applicant tracker (HLD §10–11, LLD §5.7–5.8).
 *
 * Applications to Hire Talent vacancies cannot arrive from Find a Job in this
 * mockup (no shared Recruitment backend), so incoming applications,
 * reapplications, withdrawals and candidate replies are SIMULATED here.
 * Submissions are immutable snapshots; reapplication appends a new revision.
 */

import { TALENT_BY_ID } from "../data/mockCandidates";
import { HireError } from "./errors";
import { htNow, nextId, scopedData, withScoped } from "./htStore";
import { digest } from "./ownerAdapters";
import type { AuthorizedScope } from "./contextService";
import { charge, quoteFixed, type ChargeResult } from "./creditService";
import { accessDecision } from "./talentService";
import type {
  ApplicationStage,
  Conversation,
  HireTalentState,
  HirerApplication,
  SnapshotField,
  Submission,
} from "../types";

export const ME = "me";

export const STAGE_ORDER: ApplicationStage[] = ["APPLIED", "SHORTLISTED", "SELECTED", "HIRED"];
export const FINAL_STAGES: ApplicationStage[] = ["REJECTED", "HIRED"];
export const MAX_PRIOR_REVISIONS = 20;

export interface TeamMember {
  id: string;
  label: string;
}

/** Organization recruiters available for assignment (simulated My Organization grants). */
export function teamFor(scope: AuthorizedScope): TeamMember[] {
  if (scope.mode !== "OFFICIAL") return [{ id: ME, label: "You" }];
  return [
    { id: ME, label: `You (${scope.membership?.role ?? "Member"})` },
    { id: "recruiter-priya", label: "Priya S. · Recruiter (simulated)" },
    { id: "recruiter-arun", label: "Arun K. · HR Executive (simulated)" },
  ];
}

export function memberLabel(scope: AuthorizedScope, id: string) {
  return teamFor(scope).find((m) => m.id === id)?.label ?? id;
}

function getApp(state: HireTalentState, scope: AuthorizedScope, id: string): HirerApplication {
  const a = scopedData(state, scope.contextId).applications[id];
  if (!a) throw new HireError("NOT_FOUND");
  return a;
}

function putApp(state: HireTalentState, scope: AuthorizedScope, a: HirerApplication): HireTalentState {
  return withScoped(state, scope.contextId, (d) => ({ ...d, applications: { ...d.applications, [a.id]: a } }));
}

function assertActor(scope: AuthorizedScope, a: HirerApplication) {
  if (a.assignedTo !== ME) {
    throw new HireError("CONTEXT_NOT_AUTHORIZED", `This applicant is assigned to ${memberLabel(scope, a.assignedTo)}. Only the assigned recruiter can act on it.`);
  }
}

function assertCurrent(a: HirerApplication, expectedVersion: number, revision: number) {
  if (a.state !== "ACTIVE") throw new HireError("STATE_CONFLICT", "The candidate withdrew this application.");
  if (a.version !== expectedVersion || a.activeRevision !== revision) throw new HireError("STALE_VERSION");
}

function addEvent(a: HirerApplication, type: string, actor: string, at: string, detail?: string): HirerApplication["events"] {
  return [...a.events, { seq: a.events.length + 1, type, actor, at, detail }];
}

// ───────────── simulated candidate side ─────────────

function buildSubmission(candidateId: string, revision: number, iso: string): Submission {
  const c = TALENT_BY_ID.get(candidateId);
  if (!c) throw new HireError("NOT_FOUND");
  const d = c.details;
  const updated = revision > 1;
  const skills = updated ? [...d.skills, `Updated skill (rev ${revision})`] : d.skills;
  const fields: SnapshotField[] = [
    { id: "fullName", label: "Full name", value: d.fullName },
    { id: "location", label: "Location", value: d.location },
    { id: "designation", label: "Current role", value: d.designation },
    { id: "qualification", label: "Qualification", value: d.qualification },
    { id: "experience", label: "Experience", value: d.workExperienceType === "Fresher" ? "Fresher" : d.totalExperience || `${c.years} years` },
    { id: "skills", label: "Skills", value: skills.join(", ") },
    { id: "availability", label: "Availability", value: c.preferences.availability || "Not specified" },
    {
      id: "summary",
      label: "Summary",
      value: updated ? `${d.summary} (Profile updated before reapplying — revision ${revision}.)` : d.summary,
    },
  ];
  // Optional contact sharing is the candidate's choice in Find a Job (unticked by default).
  if (Number(candidateId) % 2 === 0) fields.push({ id: "email", label: "Email (shared by candidate)", value: c.contact.email });
  const resume = structuredClone({ ...c.resume, skills });
  return {
    revision,
    submittedAt: iso,
    fields,
    resume,
    snapshotHash: digest(JSON.stringify(fields) + resume.updatedAt),
  };
}

/** Simulates a candidate applying (or reapplying) to a published vacancy. */
export function simulateApplication(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  vacancyId: string,
  candidateId: string
): HireTalentState {
  const data = scopedData(state, scope.contextId);
  const v = data.vacancies[vacancyId];
  if (!v) throw new HireError("NOT_FOUND");
  if (v.status !== "PUBLISHED") throw new HireError("VACANCY_TRANSITION_INVALID", "Candidates can apply only to published vacancies.");
  const c = TALENT_BY_ID.get(candidateId);
  if (!c) throw new HireError("NOT_FOUND");
  const decision = accessDecision(accountKey, state, scope, c, true);
  if (!decision.ok) throw new HireError("PRIVACY_DENIED", `${c.details.fullName} cannot apply here: ${decision.reason}`);
  const iso = new Date(htNow(state)).toISOString();
  const existing = Object.values(data.applications).find((a) => a.vacancyId === vacancyId && a.candidateId === candidateId);
  if (existing) {
    // D-12: unlimited reapplication — same application, new immutable revision.
    if (existing.stage === "HIRED") throw new HireError("STATE_CONFLICT", "This candidate has already been hired for this vacancy.");
    const revision = existing.activeRevision + 1;
    const next: HirerApplication = {
      ...existing,
      state: "ACTIVE",
      stage: "APPLIED",
      activeRevision: revision,
      version: existing.version + 1,
      submissions: [...existing.submissions, buildSubmission(candidateId, revision, iso)],
      viewedAt: null,
      joining: null,
      events: addEvent(existing, "REAPPLIED", `${c.details.fullName} (simulated)`, iso, `Revision ${revision} submitted`),
      lastActivityAt: iso,
    };
    return putApp(state, scope, next);
  }
  const [id, s1] = nextId(state);
  const app: HirerApplication = {
    id,
    vacancyId,
    candidateId,
    state: "ACTIVE",
    stage: "APPLIED",
    version: 1,
    activeRevision: 1,
    submissions: [buildSubmission(candidateId, 1, iso)],
    viewedAt: null,
    assignedTo: ME,
    notes: [],
    interest: null,
    joining: null,
    events: [{ seq: 1, type: "APPLIED", actor: `${c.details.fullName} (simulated)`, at: iso, detail: "Revision 1 submitted" }],
    lastActivityAt: iso,
  };
  return putApp(s1, scope, app);
}

export function simulateWithdrawal(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  const a = getApp(state, scope, id);
  if (a.state !== "ACTIVE") throw new HireError("STATE_CONFLICT", "Already withdrawn.");
  if (FINAL_STAGES.includes(a.stage)) throw new HireError("STATE_CONFLICT", "Final applications cannot be withdrawn.");
  const iso = new Date(htNow(state)).toISOString();
  let next = putApp(state, scope, {
    ...a,
    state: "WITHDRAWN",
    version: a.version + 1,
    events: addEvent(a, "WITHDRAWN", "Candidate (simulated)", iso),
    lastActivityAt: iso,
  });
  const key = `app:${id}`;
  const conv = scopedData(next, scope.contextId).conversations[key];
  if (conv) {
    next = withScoped(next, scope.contextId, (d) => ({
      ...d,
      conversations: {
        ...d.conversations,
        [key]: { ...conv, readOnly: true, messages: [...conv.messages, { from: "system", text: "The candidate withdrew the application. This chat is now read-only.", at: iso }] },
      },
    }));
  }
  return next;
}

// ───────────── hirer actions ─────────────

export function markViewed(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  const a = getApp(state, scope, id);
  if (a.viewedAt) return state;
  const iso = new Date(htNow(state)).toISOString();
  return putApp(state, scope, { ...a, viewedAt: iso, events: addEvent(a, "VIEWED", "You", iso, `Revision ${a.activeRevision}`) });
}

export function allowedStages(a: HirerApplication): ApplicationStage[] {
  if (a.state !== "ACTIVE" || FINAL_STAGES.includes(a.stage)) return [];
  const idx = STAGE_ORDER.indexOf(a.stage);
  return [...STAGE_ORDER.slice(idx + 1), "REJECTED"];
}

/** publishStage — forward-only dropdown, REJECTED from any open status, HIRED needs joining confirmation. */
export function publishStage(
  state: HireTalentState,
  scope: AuthorizedScope,
  id: string,
  input: { expectedVersion: number; revision: number; stage: ApplicationStage; joiningConfirmed: boolean }
): HireTalentState {
  const a = getApp(state, scope, id);
  assertCurrent(a, input.expectedVersion, input.revision);
  assertActor(scope, a);
  if (!allowedStages(a).includes(input.stage)) throw new HireError("STAGE_NOT_FORWARD");
  if (input.stage === "HIRED" && !input.joiningConfirmed) throw new HireError("JOINING_CONFIRMATION_REQUIRED");
  const iso = new Date(htNow(state)).toISOString();
  let next = putApp(state, scope, {
    ...a,
    stage: input.stage,
    version: a.version + 1,
    joining: input.stage === "HIRED" ? { confirmedBy: "You", confirmedAt: iso } : a.joining,
    events: addEvent(a, "STAGE", "You", iso, `${a.stage} → ${input.stage} (revision ${a.activeRevision})`),
    lastActivityAt: iso,
  });
  const key = `app:${id}`;
  const conv = scopedData(next, scope.contextId).conversations[key];
  if (conv) {
    next = withScoped(next, scope.contextId, (d) => ({
      ...d,
      conversations: { ...d.conversations, [key]: { ...conv, messages: [...conv.messages, { from: "system", text: `Status updated to ${input.stage}.`, at: iso }] } },
    }));
  }
  return next;
}

export function addPrivateNote(state: HireTalentState, scope: AuthorizedScope, id: string, text: string): HireTalentState {
  const a = getApp(state, scope, id);
  assertActor(scope, a);
  const clean = text.trim();
  if (clean.length < 2) throw new HireError("STATE_CONFLICT", "Write a note first.");
  if (clean.length > 500) throw new HireError("STATE_CONFLICT", "Notes can be up to 500 characters.");
  const [noteId, s1] = nextId(state);
  const iso = new Date(htNow(state)).toISOString();
  return putApp(s1, scope, { ...a, notes: [{ id: noteId, text: clean, author: "You", at: iso }, ...a.notes] });
}

export function reassignRecruiter(state: HireTalentState, scope: AuthorizedScope, id: string, expectedVersion: number, assignee: string): HireTalentState {
  if (scope.mode !== "OFFICIAL") throw new HireError("CONTEXT_NOT_AUTHORIZED", "Recruiter assignment is available only for organization hiring.");
  if (!scope.membership?.isAdmin) throw new HireError("CONTEXT_NOT_AUTHORIZED", "Only an organization admin can reassign applicants.");
  const a = getApp(state, scope, id);
  if (a.version !== expectedVersion) throw new HireError("STALE_VERSION");
  if (!teamFor(scope).some((m) => m.id === assignee)) throw new HireError("NOT_FOUND");
  if (a.assignedTo === assignee) return state;
  const iso = new Date(htNow(state)).toISOString();
  return putApp(state, scope, {
    ...a,
    assignedTo: assignee,
    version: a.version + 1,
    events: addEvent(a, "REASSIGNED", "You", iso, `${memberLabel(scope, a.assignedTo)} → ${memberLabel(scope, assignee)}`),
  });
}

/** sendApplicationInterest — one per application, charged through the credit saga. */
export function sendApplicationInterest(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  id: string,
  input: { expectedVersion: number; revision: number; priceRevision: number }
): { state: HireTalentState; result: ChargeResult } {
  const a = getApp(state, scope, id);
  assertCurrent(a, input.expectedVersion, input.revision);
  assertActor(scope, a);
  if (a.interest) throw new HireError("INTEREST_ALREADY_SENT");
  const c = TALENT_BY_ID.get(a.candidateId);
  if (!c) throw new HireError("NOT_FOUND");
  const quote = { ...quoteFixed(state, "APPLICATION_INTEREST", `int:${id}`), priceRevision: input.priceRevision };
  const result = charge(state, scope.payerId, quote, `${c.details.fullName} · application ${id}`, (s) => {
    const live = getApp(s, scope, id);
    if (live.state !== "ACTIVE" || live.activeRevision !== input.revision) throw new HireError("STALE_VERSION");
    const decision = accessDecision(accountKey, s, scope, c, true);
    if (!decision.ok) throw new HireError("PRIVACY_DENIED", decision.reason);
  });
  if (result.operation.state !== "COMPLETED") return { state: result.state, result };
  const [interestId, s1] = nextId(result.state);
  const iso = new Date(htNow(s1)).toISOString();
  const fresh = getApp(s1, scope, id);
  const next = putApp(s1, scope, {
    ...fresh,
    interest: { id: interestId, revision: fresh.activeRevision, status: "PENDING", sentAt: iso, respondedAt: null },
    version: fresh.version + 1,
    events: addEvent(fresh, "INTEREST_SENT", "You", iso, `Revision ${fresh.activeRevision}`),
    lastActivityAt: iso,
  });
  return { state: next, result };
}

export function simulateInterestResponse(state: HireTalentState, scope: AuthorizedScope, id: string, accept: boolean): HireTalentState {
  const a = getApp(state, scope, id);
  if (!a.interest || a.interest.status !== "PENDING") throw new HireError("STATE_CONFLICT", "No pending interest to respond to.");
  const c = TALENT_BY_ID.get(a.candidateId);
  const iso = new Date(htNow(state)).toISOString();
  let next = putApp(state, scope, {
    ...a,
    interest: { ...a.interest, status: accept ? "ACCEPTED" : "REJECTED", respondedAt: iso },
    version: a.version + 1,
    events: addEvent(a, accept ? "INTEREST_ACCEPTED" : "INTEREST_DECLINED", `${c?.details.fullName ?? "Candidate"} (simulated)`, iso),
    lastActivityAt: iso,
  });
  if (accept && c) {
    const v = scopedData(next, scope.contextId).vacancies[a.vacancyId];
    next = openConversation(next, scope, {
      key: `app:${id}`,
      candidateId: c.id,
      title: c.details.fullName,
      subtitle: `Application · ${v?.fields.title ?? "Vacancy"}`,
      readOnly: false,
      messages: [{ from: "system", text: `${c.details.fullName} accepted your interest. Arrange interviews and terms here in chat.`, at: iso }],
    });
  }
  return next;
}

// ───────────── chat (M17 entry point stand-in) ─────────────

export function openConversation(state: HireTalentState, scope: AuthorizedScope, conv: Conversation): HireTalentState {
  return withScoped(state, scope.contextId, (d) => (d.conversations[conv.key] ? d : { ...d, conversations: { ...d.conversations, [conv.key]: conv } }));
}

export function sendChatMessage(state: HireTalentState, scope: AuthorizedScope, key: string, text: string, from: "me" | "them" = "me"): HireTalentState {
  const conv = scopedData(state, scope.contextId).conversations[key];
  if (!conv) throw new HireError("NOT_FOUND");
  if (conv.readOnly) throw new HireError("STATE_CONFLICT", "This conversation is read-only.");
  const clean = text.trim();
  if (!clean) throw new HireError("STATE_CONFLICT", "Type a message first.");
  if (clean.length > 500) throw new HireError("STATE_CONFLICT", "Messages can be up to 500 characters.");
  const iso = new Date(htNow(state)).toISOString();
  return withScoped(state, scope.contextId, (d) => ({
    ...d,
    conversations: { ...d.conversations, [key]: { ...conv, messages: [...conv.messages, { from, text: clean, at: iso }] } },
  }));
}

export function simulateInvitationResponse(state: HireTalentState, scope: AuthorizedScope, invitationId: string, accept: boolean): HireTalentState {
  const data = scopedData(state, scope.contextId);
  const inv = data.invitations[invitationId];
  if (!inv) throw new HireError("NOT_FOUND");
  if (inv.state !== "PENDING") throw new HireError("STATE_CONFLICT", "This interest is no longer pending.");
  const iso = new Date(htNow(state)).toISOString();
  let next = withScoped(state, scope.contextId, (d) => ({
    ...d,
    invitations: { ...d.invitations, [invitationId]: { ...inv, state: accept ? "ACCEPTED" : "DECLINED", respondedAt: iso } },
  }));
  const c = TALENT_BY_ID.get(inv.candidateId);
  if (accept && c) {
    next = openConversation(next, scope, {
      key: `inv:${invitationId}`,
      candidateId: c.id,
      title: c.details.fullName,
      subtitle: inv.opportunityId.startsWith("vac:") ? `Invitation · ${inv.opportunityTitle}` : "Interest from your hiring team",
      readOnly: false,
      messages: [
        ...(inv.message ? [{ from: "me" as const, text: inv.message, at: inv.createdAt }] : []),
        { from: "system" as const, text: `${c.details.fullName} accepted your interest.`, at: iso },
      ],
    });
  }
  return next;
}
