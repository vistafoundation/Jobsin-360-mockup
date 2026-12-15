/**
 * Public job board — publishes Hire Talent's PUBLISHED vacancies to Find a Job.
 *
 * Kept dependency-light on purpose: Find a Job imports this file, so it may only
 * import types from Find a Job (no runtime imports), which avoids an import cycle.
 * Demo only: reads every account's Hire Talent data from this browser's storage.
 */

import type { EmploymentType, Vacancy, WorkMode } from "@/features/find-a-job/jobs/types";
import type { ContextData, HirerVacancy } from "../types";
import { isOrganizationDeleted } from "@/features/organization/model";
import { watchWorkspace } from "@/features/organization/workspace-data";
import { HIRE_TALENT_STORAGE_PREFIX, isSharedContext, ORG_CONTEXT_PREFIX, subscribeHireTalent } from "./htStore";

const JOB_ID_PREFIX = "ht:";
const CTX_MARK = ":ctx:";

export const NO_JOBS: Vacancy[] = [];

/** Find a Job vacancy id for a Hire Talent vacancy: `ht:<account>:<context>:<vacancy>`. */
export function findJobVacancyId(accountKey: string, contextId: string, vacancyId: string): string {
  return `${JOB_ID_PREFIX}${encodeURIComponent(accountKey)}:${encodeURIComponent(contextId)}:${vacancyId}`;
}

export function parseFindJobVacancyId(id: string): { accountKey: string; contextId: string; vacancyId: string } | null {
  if (!id.startsWith(JOB_ID_PREFIX)) return null;
  const [account, context, vacancyId] = id.slice(JOB_ID_PREFIX.length).split(":");
  if (!account || !context || !vacancyId) return null;
  return { accountKey: decodeURIComponent(account), contextId: decodeURIComponent(context), vacancyId };
}

const lines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

const toNumber = (value: string) => {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) ? n : undefined;
};

export function toFindJobVacancy(accountKey: string, contextId: string, v: HirerVacancy): Vacancy {
  const f = v.fields;
  const pay = f.payType === "RANGE";
  return {
    id: findJobVacancyId(accountKey, contextId, v.id),
    contextId,
    hirerName: v.hirerLabel,
    representationMode: v.representationMode,
    title: f.title,
    description: f.description,
    responsibilities: lines(f.responsibilities),
    requirements: [f.qualification ? `Qualification: ${f.qualification}` : ""].filter(Boolean),
    professionCode: f.profession,
    industryCode: f.industry,
    cityCode: f.city,
    locality: f.locality || undefined,
    workMode: (f.workMode || "ONSITE") as WorkMode,
    employmentType: (f.employmentType || "FULL_TIME") as EmploymentType,
    experienceMinYears: toNumber(f.experienceMinYears) ?? null,
    fresherFriendly: f.fresherFriendly,
    compensationMin: pay ? toNumber(f.payMin) : undefined,
    compensationMax: pay ? toNumber(f.payMax) : undefined,
    compensationPeriod: pay ? f.payPeriod : undefined,
    skills: f.skills.map((s) => ({ label: s.label, mandatory: s.mandatory })),
    openings: f.openings,
    status: "PUBLISHED",
    materialRevision: v.approvedRevision ?? v.materialRevision,
    publishedAt: v.publishedAt ?? v.updatedAt,
    expiresAt: v.expiresAt ?? v.updatedAt,
  };
}

let board: Vacancy[] | null = null;
let hooked = false;

function readBoard(): Vacancy[] {
  if (typeof window === "undefined") return NO_JOBS;
  const jobs: Vacancy[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(HIRE_TALENT_STORAGE_PREFIX) || !key.includes(CTX_MARK)) continue;
      const [accountKey, contextId] = key.slice(HIRE_TALENT_STORAGE_PREFIX.length).split(CTX_MARK);
      if (contextId && isSharedContext(contextId) && isOrganizationDeleted(contextId.slice(ORG_CONTEXT_PREFIX.length))) continue;
      const data = JSON.parse(window.localStorage.getItem(key) ?? "null") as ContextData | null;
      for (const v of Object.values(data?.vacancies ?? {})) {
        if (v.status === "PUBLISHED") jobs.push(toFindJobVacancy(accountKey, contextId, v));
      }
    }
  } catch {
    return NO_JOBS;
  }
  jobs.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return jobs.length ? jobs : NO_JOBS;
}

/** useSyncExternalStore subscribe: fires when any Hire Talent data changes (this tab or another). */
export function subscribePublishedJobs(listener: () => void): () => void {
  if (!hooked) {
    hooked = true;
    // Registered first, so the cache is cleared before other listeners read it.
    subscribeHireTalent(() => {
      board = null;
    });
    watchWorkspace(() => {
      board = null;
    });
  }
  const stopHiring = subscribeHireTalent(listener);
  const stopWorkspace = watchWorkspace(listener);
  return () => { stopHiring(); stopWorkspace(); };
}

/** Published Hire Talent vacancies in Find a Job's shape. Stable reference until data changes. */
export function getPublishedJobsSnapshot(): Vacancy[] {
  if (!board) board = readBoard();
  return board;
}
