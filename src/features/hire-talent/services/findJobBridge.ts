/**
 * Find a Job ⇄ Hire Talent bridge (browser demo stand-in for the Recruitment backend).
 *
 * Pull: applications that job seekers submit in Find a Job to a Hire Talent job
 *       become applicants in the owning hiring context (new revisions, withdrawals
 *       and interest replies included).
 * Push: what the hirer does here (viewed, status, interest) is mirrored to the
 *       seeker's Find a Job application.
 *
 * Find a Job is only used through its exported services; none of its files change.
 * The applicant's profile is built only from what they chose to share when applying.
 */

import { EMPTY_DETAILS, EMPTY_PREFERENCES, type ResumeData } from "@/features/find-a-job";
import { getCareerSnapshot, updateCareer } from "@/features/find-a-job/jobs/services/careerStore";
import { simulateInterest, simulateStage, simulateViewed } from "@/features/find-a-job/jobs/services/hirerSimulator";
import type { Application as SeekerApplication, CareerState } from "@/features/find-a-job/jobs/types";
import { TALENT_BY_ID, type TalentCandidate } from "../data/mockCandidates";
import type { HirerApplication, HireTalentState, Submission } from "../types";
import { ME } from "./applicantService";
import { getHireTalentSnapshot, htNow, scopedData, SHARED_OWNER, updateHireTalent, withScoped } from "./htStore";
import { parseFindJobVacancyId } from "./jobBoard";

/** Find a Job's storage namespace for candidate career data (read to find applicants). */
const CAREER_PREFIX = "jobsin360:find-a-job:career:v1:";
export const FIND_JOB_CANDIDATE_PREFIX = "fj:";

export const isFindJobCandidate = (candidateId: string) => candidateId.startsWith(FIND_JOB_CANDIDATE_PREFIX);
const candidateIdFor = (seekerKey: string) => `${FIND_JOB_CANDIDATE_PREFIX}${encodeURIComponent(seekerKey)}`;
const applicationIdFor = (seekerKey: string, seekerAppId: string) => `${FIND_JOB_CANDIDATE_PREFIX}${encodeURIComponent(seekerKey)}:${seekerAppId}`;

function parseApplicationId(id: string): { seekerKey: string; seekerAppId: string } | null {
  if (!isFindJobCandidate(id)) return null;
  const [seeker, appId] = id.slice(FIND_JOB_CANDIDATE_PREFIX.length).split(":");
  return seeker && appId ? { seekerKey: decodeURIComponent(seeker), seekerAppId: appId } : null;
}

interface Incoming {
  seekerKey: string;
  app: SeekerApplication;
  contextId: string;
  vacancyId: string;
}

function seekerKeys(): string[] {
  if (typeof window === "undefined") return [];
  const keys: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(CAREER_PREFIX)) keys.push(k.slice(CAREER_PREFIX.length));
    }
  } catch {
    // storage unavailable — no applicants to read
  }
  return keys;
}

/** Applications submitted in Find a Job to this hirer account's jobs. */
function incomingFor(ownerAccountKey: string): Incoming[] {
  const out: Incoming[] = [];
  for (const seekerKey of seekerKeys()) {
    const career = getCareerSnapshot(seekerKey);
    for (const app of Object.values(career.applications ?? {})) {
      const target = parseFindJobVacancyId(app.vacancyId);
      // Organization jobs are shared by every member; any member's session keeps them in sync.
      if (target && (target.accountKey === ownerAccountKey || target.accountKey === SHARED_OWNER)) out.push({ seekerKey, app, contextId: target.contextId, vacancyId: target.vacancyId });
    }
  }
  return out;
}

// ───────────── chat mirroring (M17 stand-in: one conversation seen from both inboxes) ─────────────

type ChatMessage = { from: "me" | "them" | "system"; text: string; at: string };

/** The seeker's conversation for an accepted application interest. */
const seekerConversationKey = (app: SeekerApplication) =>
  app.interest?.status === "ACCEPTED" ? `app:${app.id}:rev:${app.interest.submissionRevision}` : null;

/** Messages the other side wrote ("me" there) that are not in `target` yet, as "them" here. */
function missingFrom(source: ChatMessage[], target: ChatMessage[]): ChatMessage[] {
  return source
    .filter((m) => m.from === "me" && !target.some((t) => t.at === m.at && t.text === m.text))
    .map((m) => ({ ...m, from: "them" as const }));
}

const byTime = (a: ChatMessage, b: ChatMessage) => a.at.localeCompare(b.at);

// ───────────── applicant profile (from the shared snapshot only) ─────────────

const field = (app: SeekerApplication, id: string) => app.submissions[app.submissions.length - 1]?.fields.find((f) => f.id === id)?.value ?? "";

function fallbackResume(app: SeekerApplication): ResumeData {
  const at = app.firstSubmittedAt;
  return {
    fullName: field(app, "fullName"),
    headline: field(app, "designation"),
    location: field(app, "location"),
    email: "",
    phone: "",
    photoDataUrl: "",
    summary: "",
    skills: field(app, "skills").split(",").map((s) => s.trim()).filter(Boolean),
    experience: [],
    education: field(app, "qualification"),
    careerObjective: "",
    generatedAt: at,
    updatedAt: at,
    source: "mock-ai",
    edited: false,
  };
}

function candidateFrom(seekerKey: string, app: SeekerApplication, codes: { profession: string; city: string }): TalentCandidate {
  const latest = app.submissions[app.submissions.length - 1];
  const resume = latest?.resume ?? fallbackResume(app);
  const experience = field(app, "experience");
  const email = field(app, "email");
  const phone = field(app, "phone");
  return {
    id: candidateIdFor(seekerKey),
    accountKey: seekerKey,
    details: {
      ...EMPTY_DETAILS,
      isAdultConfirmed: true,
      fullName: field(app, "fullName") || resume.fullName || "Find a Job applicant",
      location: field(app, "location"),
      designation: field(app, "designation"),
      qualification: field(app, "qualification"),
      totalExperience: experience,
      currentCompany: field(app, "currentCompany"),
      skills: field(app, "skills").split(",").map((s) => s.trim()).filter(Boolean),
      summary: resume.summary,
    },
    preferences: EMPTY_PREFERENCES,
    resume,
    professionCode: codes.profession,
    cityCode: codes.city,
    years: Number(experience.match(/\d+/)?.[0] ?? 0),
    videos: [],
    hasVideo: false,
    languages: [],
    lastActiveDays: 0,
    // Only contact details the candidate chose to share with this application.
    contact: { email, phone },
    policy: {
      discoverable: false,
      contactConsent: Boolean(email || phone),
      verifiedChannel: true,
      blockedContextKinds: [],
      excludedCompanies: [],
      restricted: false,
      deleted: false,
    },
  };
}

function toSubmissions(app: SeekerApplication, fallback: ResumeData): Submission[] {
  return app.submissions.map((s) => ({
    revision: s.revision,
    submittedAt: s.submittedAt,
    fields: s.fields.map(({ id, label, value }) => ({ id, label, value })),
    resume: s.resume ?? fallback,
    snapshotHash: s.snapshotHash,
  }));
}

/**
 * Snapshot for useSyncExternalStore: a string that changes whenever an incoming
 * application changes. Also keeps the applicants' profiles registered so every
 * Hire Talent screen can show them.
 */
export function findJobApplicantsSignature(ownerAccountKey: string, state: HireTalentState | null): string {
  if (!state) return "";
  const parts: string[] = [];
  for (const { seekerKey, app, contextId, vacancyId } of incomingFor(ownerAccountKey)) {
    const v = scopedData(state, contextId).vacancies[vacancyId];
    if (!v) continue;
    const candidate = candidateFrom(seekerKey, app, { profession: v.fields.profession, city: v.fields.city });
    const known = TALENT_BY_ID.get(candidate.id);
    if (!known || known.details.fullName !== candidate.details.fullName || known.resume !== candidate.resume) TALENT_BY_ID.set(candidate.id, candidate);
    const chatKey = seekerConversationKey(app);
    const chatLength = chatKey ? (getCareerSnapshot(seekerKey).conversations?.[chatKey]?.messages.length ?? 0) : 0;
    parts.push([app.id, app.submissionCount, app.state, app.stage, app.viewedAt ? 1 : 0, app.interest?.status ?? "", app.interest?.submissionRevision ?? "", chatLength].join("|"));
  }
  return parts.sort().join(";");
}

// ───────────── pull: Find a Job → Hire Talent ─────────────

function addEvent(a: HirerApplication, type: string, actor: string, at: string, detail?: string): HirerApplication["events"] {
  return [...a.events, { seq: a.events.length + 1, type, actor, at, detail }];
}

/** Upserts incoming applications into their hiring context. Returns `state` unchanged when nothing is new. */
export function pullFindJobApplications(ownerAccountKey: string, state: HireTalentState): HireTalentState {
  let next = state;
  const iso = new Date(htNow(state)).toISOString();
  for (const { seekerKey, app, contextId, vacancyId } of incomingFor(ownerAccountKey)) {
    const data = scopedData(next, contextId);
    const v = data.vacancies[vacancyId];
    if (!v) continue;
    const id = applicationIdFor(seekerKey, app.id);
    const candidateId = candidateIdFor(seekerKey);
    const candidate = TALENT_BY_ID.get(candidateId) ?? candidateFrom(seekerKey, app, { profession: v.fields.profession, city: v.fields.city });
    TALENT_BY_ID.set(candidateId, candidate);
    const name = candidate.details.fullName;
    const existing = data.applications[id];
    let updated: HirerApplication | null = null;

    if (!existing) {
      updated = {
        id,
        vacancyId,
        candidateId,
        state: app.state,
        stage: "APPLIED",
        version: 1,
        activeRevision: app.submissionCount,
        submissions: toSubmissions(app, candidate.resume),
        viewedAt: null,
        assignedTo: ME,
        notes: [],
        interest: null,
        joining: null,
        events: [{ seq: 1, type: "APPLIED", actor: `${name} (Find a Job)`, at: app.firstSubmittedAt, detail: `Revision ${app.submissionCount} submitted` }],
        lastActivityAt: app.lastActivityAt,
      };
    } else {
      let a = existing;
      if (app.submissionCount > a.activeRevision) {
        // D-12: reapplication is a new immutable revision of the same application.
        a = {
          ...a,
          state: "ACTIVE",
          stage: "APPLIED",
          activeRevision: app.submissionCount,
          version: a.version + 1,
          submissions: toSubmissions(app, candidate.resume),
          viewedAt: null,
          joining: null,
          events: addEvent(a, "REAPPLIED", `${name} (Find a Job)`, iso, `Revision ${app.submissionCount} submitted`),
          lastActivityAt: iso,
        };
      }
      if (app.state === "WITHDRAWN" && a.state !== "WITHDRAWN") {
        a = { ...a, state: "WITHDRAWN", version: a.version + 1, events: addEvent(a, "WITHDRAWN", `${name} (Find a Job)`, iso), lastActivityAt: iso };
      }
      const reply = app.interest;
      if (a.interest?.status === "PENDING" && reply && reply.status !== "PENDING" && reply.submissionRevision === a.interest.revision) {
        a = {
          ...a,
          interest: { ...a.interest, status: reply.status, respondedAt: reply.respondedAt ?? iso },
          version: a.version + 1,
          events: addEvent(a, reply.status === "ACCEPTED" ? "INTEREST_ACCEPTED" : "INTEREST_DECLINED", `${name} (Find a Job)`, iso),
          lastActivityAt: iso,
        };
        if (reply.status === "ACCEPTED" && !data.conversations[`app:${id}`]) {
          const key = `app:${id}`;
          next = withScoped(next, contextId, (d) => ({
            ...d,
            conversations: {
              ...d.conversations,
              [key]: {
                key,
                candidateId,
                title: name,
                subtitle: `Application · ${v.fields.title}`,
                readOnly: false,
                messages: [{ from: "system", text: `${name} accepted your interest in Find a Job. Arrange interviews and terms here in chat.`, at: iso }],
              },
            },
          }));
        }
      }
      if (a !== existing) updated = a;
    }
    if (updated) {
      const app2 = updated;
      next = withScoped(next, contextId, (d) => ({ ...d, applications: { ...d.applications, [app2.id]: app2 } }));
    }
    // Messages the candidate sent from Find a Job reach the hirer's conversation.
    const chatKey = seekerConversationKey(app);
    const seekerChat = chatKey ? getCareerSnapshot(seekerKey).conversations?.[chatKey] : undefined;
    const hirerChat = scopedData(next, contextId).conversations[`app:${id}`];
    if (seekerChat && hirerChat) {
      const add = missingFrom(seekerChat.messages, hirerChat.messages);
      if (add.length) {
        next = withScoped(next, contextId, (d) => ({
          ...d,
          conversations: { ...d.conversations, [hirerChat.key]: { ...hirerChat, messages: [...hirerChat.messages, ...add].sort(byTime) } },
        }));
      }
    }
  }
  return next;
}

// ───────────── push: Hire Talent → Find a Job ─────────────

/** Mirrors viewed / status / interest from Hire Talent applicants to the seekers' Find a Job applications. */
export function pushToFindJob(state: HireTalentState): void {
  const bySeeker = new Map<string, ((s: CareerState) => CareerState)[]>();
  for (const data of Object.values(state.scoped)) {
    for (const a of Object.values(data.applications)) {
      const ref = parseApplicationId(a.id);
      if (!ref) continue;
      const seekerApp = getCareerSnapshot(ref.seekerKey).applications?.[ref.seekerAppId];
      if (!seekerApp) continue;
      const steps: ((s: CareerState) => CareerState)[] = [];
      // Messages the hirer sent reach the candidate's Find a Job conversation.
      const chatKey = seekerConversationKey(seekerApp);
      const hirerChat = data.conversations[`app:${a.id}`];
      if (chatKey && hirerChat) {
        const seekerChat = getCareerSnapshot(ref.seekerKey).conversations?.[chatKey];
        const add = seekerChat ? missingFrom(hirerChat.messages, seekerChat.messages) : [];
        if (seekerChat && add.length) {
          steps.push((s) => {
            const c = s.conversations[chatKey];
            return c ? { ...s, conversations: { ...s.conversations, [chatKey]: { ...c, messages: [...c.messages, ...missingFrom(hirerChat.messages, c.messages)].sort(byTime) } } } : s;
          });
        }
      }
      if (seekerApp.state !== "ACTIVE" || seekerApp.submissionCount !== a.activeRevision) {
        if (steps.length) bySeeker.set(ref.seekerKey, [...(bySeeker.get(ref.seekerKey) ?? []), ...steps]);
        continue;
      }
      if (a.viewedAt && !seekerApp.viewedAt) steps.push((s) => simulateViewed(s, ref.seekerAppId));
      if (a.stage !== seekerApp.stage) steps.push((s) => simulateStage(s, ref.seekerAppId, a.stage));
      const seekerHasInterest = seekerApp.interest?.submissionRevision === seekerApp.submissionCount;
      if (a.interest && a.interest.revision === a.activeRevision && !seekerHasInterest) steps.push((s) => simulateInterest(s, ref.seekerAppId));
      if (steps.length) bySeeker.set(ref.seekerKey, [...(bySeeker.get(ref.seekerKey) ?? []), ...steps]);
    }
  }
  for (const [seekerKey, steps] of bySeeker) {
    try {
      updateCareer(seekerKey, (s) => steps.reduce((acc, step) => step(acc), s));
    } catch {
      // A rejected mirror step leaves the seeker's data unchanged; the next sync retries.
    }
  }
}

/** Runs both directions once for this account (used by the inbox, which may be open without Hire Talent). */
export function syncRecruitmentChats(accountKey: string): void {
  updateHireTalent(accountKey, (s) => pullFindJobApplications(accountKey, s));
  pushToFindJob(getHireTalentSnapshot(accountKey));
}
