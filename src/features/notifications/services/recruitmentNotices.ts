/**
 * Recruitment → Notifications (M18 intake stand-in, browser demo).
 *
 * Turns committed recruitment facts from Find a Job and Hire Talent into notices in the one
 * notification feed (My Organization's notice store), following the M18 registry:
 *
 *   Candidate (Jobs):   stage changed, interest received, invitation received, job closed/expired,
 *                       report under review/resolved
 *   Hirer (Hiring):     job approved / not approved / expired / restricted, interest accepted or declined
 *   ApplicationSubmitted, VacancyPaused/Resumed and first-view are tracker-only — no notice.
 *
 * Facts are read from each record's own event history, and every notice carries a business
 * effect key, so running this again never duplicates a notice.
 */

import { getCareerSnapshot } from "@/features/find-a-job/jobs/services/careerStore";
import { TALENT_BY_ID } from "@/features/hire-talent/data/mockCandidates";
import { PERSONAL_CONTEXT_ID } from "@/features/hire-talent/services/contextService";
import { getHireTalentSnapshot, scopedData } from "@/features/hire-talent/services/htStore";
import { memberships } from "@/features/hire-talent/services/ownerAdapters";
import { deliverNotices, workspaceUrl, type Notice } from "@/features/organization/notifications";

type NewNotice = Omit<Notice, "id" | "read">;

const CAREER_PREFIX = "jobsin360:find-a-job:career:v1:";
const SINCE_PREFIX = "jobsin360:notifications:since:v1:";
/** On first use, recent facts (last 7 days) are delivered once; older history is not. */
const BACKFILL_MS = 7 * 86_400_000;

const STAGE_LABEL: Record<string, string> = {
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  SELECTED: "Selected",
  REJECTED: "Not selected",
  HIRED: "Hired",
};

function since(account: string): string {
  const key = SINCE_PREFIX + account;
  const stored = window.localStorage.getItem(key);
  if (stored) return stored;
  const value = new Date(Date.now() - BACKFILL_MS).toISOString();
  window.localStorage.setItem(key, value);
  return value;
}

function careerAccounts(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const k = window.localStorage.key(i);
    if (k?.startsWith(CAREER_PREFIX)) keys.push(k.slice(CAREER_PREFIX.length));
  }
  return keys;
}

const seekerOf = (applicationId: string) => {
  if (!applicationId.startsWith("fj:")) return null;
  const encoded = applicationId.slice(3).split(":")[0];
  return encoded ? decodeURIComponent(encoded) : null;
};

const candidateName = (candidateId: string, actor?: string) =>
  TALENT_BY_ID.get(candidateId)?.details.fullName || actor?.replace(/\s*\((simulated|Find a Job)\)$/, "") || "The candidate";

/** Candidate-side notices for one job seeker (from their Find a Job records). */
function candidateNotices(account: string): NewNotice[] {
  const from = since(account);
  const career = getCareerSnapshot(account);
  const out: NewNotice[] = [];
  const base = { organization: "Find a Job", scope: "personal", category: "JOBS" as const };
  for (const app of Object.values(career.applications ?? {})) {
    const title = app.vacancySummary.title;
    for (const ev of app.events ?? []) {
      if (ev.occurredAt <= from || ev.actorKind === "CANDIDATE") continue;
      if (ev.type === "STAGE" && ev.toValue) {
        out.push({ ...base, key: `fj-app:${app.id}:ev:${ev.sequence}`, createdAt: ev.occurredAt, url: "section:find-a-job:applications",
          text: `Application update · ${title}: ${STAGE_LABEL[ev.toValue] ?? ev.toValue}` });
      }
      if (ev.type === "INTEREST_SENT") {
        out.push({ ...base, key: `fj-app:${app.id}:ev:${ev.sequence}`, createdAt: ev.occurredAt, url: "section:find-a-job:responses",
          text: `${app.interest?.initiatorName || app.vacancySummary.hirerName} is interested in your application · ${title}` });
      }
    }
  }
  for (const inv of Object.values(career.invitations ?? {})) {
    if (inv.createdAt <= from) continue;
    out.push({ ...base, key: `fj-inv:${inv.id}`, createdAt: inv.createdAt, url: "section:find-a-job:responses",
      text: `Invitation to apply · ${inv.opportunityTitle} — ${inv.hirerName}` });
  }
  for (const r of Object.values(career.reports ?? {})) {
    if (r.status === "RECEIVED" || r.updatedAt <= from) continue;
    out.push({ ...base, category: "GENERAL", key: `report:${r.id}:${r.status}`, createdAt: r.updatedAt, url: "section:find-a-job:hidden",
      text: `Your report about ${r.vacancyTitle} is ${r.status === "UNDER_REVIEW" ? "under review" : "resolved"}` });
  }
  return out;
}

/** Hiring-side notices for this account, plus closure notices for the jobs' Find a Job applicants. */
function hiringNotices(account: string, toSeekers: Map<string, NewNotice[]>): NewNotice[] {
  const from = since(account);
  const state = getHireTalentSnapshot(account);
  const contexts: { id: string; scope: string; source: string; workspaceId: string | null }[] = [
    { id: PERSONAL_CONTEXT_ID, scope: "hiring", source: "Personal hiring", workspaceId: null },
    ...memberships(account)
      .filter((m) => m.canRecruit)
      .map((m) => ({ id: m.contextId, scope: `org:${m.workspaceId}`, source: m.organizationName, workspaceId: m.workspaceId })),
  ];
  const out: NewNotice[] = [];
  for (const ctx of contexts) {
    const data = scopedData(state, ctx.id);
    const jobsUrl = ctx.workspaceId ? workspaceUrl(ctx.workspaceId, "Vacancies") : "section:hire-talent:jobs:personal";
    const applicantsUrl = ctx.workspaceId ? workspaceUrl(ctx.workspaceId, "Applicants") : "section:hire-talent:applicants:personal";
    const base = { organization: ctx.source, scope: ctx.scope, category: "HIRING" as const };
    for (const v of Object.values(data.vacancies)) {
      const title = v.fields.title || "Untitled job";
      for (const ev of v.events) {
        if (ev.at <= from) continue;
        const key = `vac:${ctx.id}:${v.id}:ev:${ev.seq}`;
        if (ev.type === "APPROVE") out.push({ ...base, key, createdAt: ev.at, url: jobsUrl, text: `Job approved and live · ${title}` });
        if (ev.type === "REJECT") out.push({ ...base, key, createdAt: ev.at, url: jobsUrl, text: `Job not approved · ${title}${ev.note ? ` — ${ev.note}` : ""}` });
        if (ev.type === "EXPIRY") out.push({ ...base, key, createdAt: ev.at, url: jobsUrl, text: `Job expired · ${title}` });
        if (ev.type === "RESTRICT") out.push({ ...base, key, createdAt: ev.at, url: jobsUrl, text: `Job restricted for policy review · ${title}` });
        // VacancyClosed / VacancyExpired → each affected Find a Job applicant, once per transition.
        if (ev.type === "CLOSE" || ev.type === "EXPIRY") {
          for (const a of Object.values(data.applications)) {
            const seeker = a.vacancyId === v.id ? seekerOf(a.id) : null;
            if (!seeker) continue;
            const list = toSeekers.get(seeker) ?? [];
            list.push({ organization: "Find a Job", scope: "personal", category: "JOBS", key: `vac:${ctx.id}:${v.id}:${ev.type}:${ev.seq}`,
              createdAt: ev.at, url: "section:find-a-job:applications",
              text: ev.type === "CLOSE" ? `${title} is closed and no longer accepts applications` : `${title} has expired` });
            toSeekers.set(seeker, list);
          }
        }
      }
    }
    for (const a of Object.values(data.applications)) {
      const title = data.vacancies[a.vacancyId]?.fields.title ?? "your job";
      for (const ev of a.events) {
        if (ev.at <= from || (ev.type !== "INTEREST_ACCEPTED" && ev.type !== "INTEREST_DECLINED")) continue;
        out.push({ ...base, key: `ht-app:${ctx.id}:${a.id}:ev:${ev.seq}`, createdAt: ev.at, url: applicantsUrl,
          text: `${candidateName(a.candidateId, ev.actor)} ${ev.type === "INTEREST_ACCEPTED" ? "accepted" : "declined"} your interest · ${title}` });
      }
    }
    for (const inv of Object.values(data.invitations)) {
      if (!inv.respondedAt || inv.respondedAt <= from || (inv.state !== "ACCEPTED" && inv.state !== "DECLINED")) continue;
      out.push({ ...base, key: `ht-inv:${ctx.id}:${inv.id}:${inv.state}`, createdAt: inv.respondedAt, url: applicantsUrl.replace("applicants", "engagement"),
        text: `${candidateName(inv.candidateId)} ${inv.state === "ACCEPTED" ? "accepted" : "declined"} your interest` });
    }
  }
  return out;
}

/** Delivers any new recruitment notices (idempotent). Safe to call after every store change. */
export function syncRecruitmentNotices(accountKey: string): void {
  if (typeof window === "undefined") return;
  try {
    const toSeekers = new Map<string, NewNotice[]>();
    deliverNotices(accountKey, hiringNotices(accountKey, toSeekers));
    for (const seeker of new Set([...careerAccounts(), ...toSeekers.keys()])) {
      const from = since(seeker);
      const closures = (toSeekers.get(seeker) ?? []).filter((n) => n.createdAt > from);
      deliverNotices(seeker, [...candidateNotices(seeker), ...closures]);
    }
  } catch {
    // Storage unavailable: notices are derived again on the next change.
  }
}
