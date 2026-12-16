/**
 * SIMULATION ONLY — stands in for hirer, scheduler and Trust and Safety
 * events that would normally arrive from Hire Talent / other owners through
 * the Recruitment backend. Used by the "Simulation controls" panel so the
 * candidate-side flows (status tracking, interest, invitations, expiry,
 * republish, closure, report status) can be exercised without a backend.
 */

import type { ApplicationStage, CareerState, RecruiterInvitation, ReportStatus } from "../types";
import { appendEvents, bumpFeed, INVITATION_EXPIRY_DAYS, RecruitmentError } from "./applicationService";
import { allocateId, getVacancyOverrides, setVacancyOverride } from "./careerStore";

const nowIso = () => new Date().toISOString();

export function simulateStage(s: CareerState, appId: string, stage: ApplicationStage): CareerState {
  const app = s.applications[appId];
  if (!app || app.state !== "ACTIVE" || app.stage === stage) return s;
  const at = nowIso();
  return bumpFeed({
    ...s,
    applications: {
      ...s.applications,
      [appId]: {
        ...app,
        stage,
        version: app.version + 1,
        viewedAt: app.viewedAt ?? at,
        joiningConfirmedAt: stage === "HIRED" ? at : app.joiningConfirmedAt,
        lastActivityAt: at,
        events: appendEvents(app.events, [
          { type: "STAGE", fromValue: app.stage, toValue: stage, actorKind: "HIRER", occurredAt: at, meaningful: true },
        ]),
      },
    },
  });
}

/** VIEWED is an audited first-view indicator, not a stage. */
export function simulateViewed(s: CareerState, appId: string): CareerState {
  const app = s.applications[appId];
  if (!app || app.viewedAt) return s;
  const at = nowIso();
  return {
    ...s,
    applications: {
      ...s.applications,
      [appId]: {
        ...app,
        viewedAt: at,
        events: appendEvents(app.events, [
          { type: "VIEWED", actorKind: "HIRER", occurredAt: at, meaningful: false },
        ]),
      },
    },
  };
}

export function simulateInterest(s: CareerState, appId: string): CareerState {
  const app = s.applications[appId];
  if (!app || app.state !== "ACTIVE") return s;
  if (app.interest && app.interest.submissionRevision === app.submissionCount) {
    throw new RecruitmentError("STATE_CONFLICT", "Interest is limited to one per application submission.");
  }
  const [id, next] = allocateId(s);
  const at = nowIso();
  return bumpFeed({
    ...next,
    applications: {
      ...next.applications,
      [appId]: {
        ...app,
        version: app.version + 1,
        lastActivityAt: at,
        interest: {
          id,
          submissionRevision: app.submissionCount,
          version: 1,
          initiatorName: app.vacancySummary.hirerName,
          status: "PENDING",
          sentAt: at,
          respondedAt: null,
        },
        events: appendEvents(app.events, [
          { type: "INTEREST_SENT", actorKind: "HIRER", occurredAt: at, meaningful: true },
        ]),
      },
    },
  });
}

const SAMPLE_INVITES = [
  { title: "Academic Coordinator", hirer: "Greenfield Academy", mode: "OFFICIAL" as const, city: "Bengaluru" },
  { title: "Video Content Producer", hirer: "Nexora Technologies", mode: "OFFICIAL" as const, city: "Bengaluru" },
  { title: "Weekend Workshop Facilitator", hirer: "Kavya Rao", mode: "PERSONAL" as const, city: "Mysuru" },
  { title: "Customer Success Associate", hirer: "Bright Future School", mode: "COMPANY_SELF_SERVICE" as const, city: "Remote" },
];

export function simulateInvitation(s: CareerState): CareerState {
  const pick = SAMPLE_INVITES[Object.keys(s.invitations).length % SAMPLE_INVITES.length];
  const pendingSame = Object.values(s.invitations).some(
    (i) => i.state === "PENDING" && i.opportunityTitle === pick.title && i.hirerName === pick.hirer
  );
  if (pendingSame) throw new RecruitmentError("STATE_CONFLICT", "A pending invitation for this opportunity already exists.");
  const [id, next] = allocateId(s);
  const created = new Date();
  const inv: RecruiterInvitation = {
    id,
    opportunityTitle: pick.title,
    hirerName: pick.hirer,
    representationMode: pick.mode,
    cityLabel: pick.city,
    message: `Hi! We came across your profile and think you'd be a great fit for our ${pick.title} opportunity. Would you like to talk?`,
    state: "PENDING",
    createdAt: created.toISOString(),
    expiresAt: new Date(created.getTime() + INVITATION_EXPIRY_DAYS * 86_400_000).toISOString(),
    respondedAt: null,
    declineReasonPrivate: null,
  };
  return { ...next, invitations: { ...next.invitations, [id]: inv } };
}

/** Moves a pending invitation into its final 24 hours (reminder window) or past expiry. */
export function simulateInvitationClock(s: CareerState, id: string, mode: "reminder" | "expire"): CareerState {
  const inv = s.invitations[id];
  if (!inv || inv.state !== "PENDING") return s;
  const expiresAt =
    mode === "expire" ? new Date(Date.now() - 60_000) : new Date(Date.now() + 20 * 3_600_000);
  return { ...s, invitations: { ...s.invitations, [id]: { ...inv, expiresAt: expiresAt.toISOString() } } };
}

export function simulateReportStatus(s: CareerState, id: string): CareerState {
  const r = s.reports[id];
  if (!r || r.status === "RESOLVED") return s;
  const status: ReportStatus = r.status === "RECEIVED" ? "UNDER_REVIEW" : "RESOLVED";
  return { ...s, reports: { ...s.reports, [id]: { ...r, status, updatedAt: nowIso() } } };
}

/** Hirer republishes a material change: Hide / Not interested no longer apply. */
export function simulateRepublish(vacancyId: string, currentRevision: number) {
  setVacancyOverride(vacancyId, { materialRevision: currentRevision + 1 });
}

export function simulateVacancyStatus(vacancyId: string, status: "PUBLISHED" | "CLOSED") {
  setVacancyOverride(vacancyId, { status });
}

export function resetVacancySimulation() {
  for (const id of Object.keys(getVacancyOverrides())) {
    setVacancyOverride(id, { status: undefined, materialRevision: undefined });
  }
}
