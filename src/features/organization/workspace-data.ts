import { getAccountByKey, getActiveSessionAccount } from "@/lib/demo-auth";
import type { DemoAccount } from "@/types/auth";
import { companies, workspaceIdentity, readRecords, type Company, type Records, type Task } from "./model";

import type { CreditEntry } from "./workspace-events";

export type CourseStatus = "Assigned" | "In progress" | "Completed";
/**
 * A course the owner assigned to an employee. `complete` is kept for older saved
 * data, Reports and notices; `status` adds the In progress step.
 * `courseId` points at COURSE_CATALOG (dummy courses until the content library is wired).
 */
export type Course = {
  id: string; title: string; member: string; complete: boolean;
  courseId?: number; category?: string; status?: CourseStatus;
  assignedAt?: string; startedAt?: string; completedAt?: string; dueDate?: string;
};
export function courseStatus(course: Course): CourseStatus {
  return course.complete ? "Completed" : course.status ?? "Assigned";
}
export type Vacancy = { id: string; title: string; branch: string; state: "Draft" | "Published" | "Paused" | "Closed"; assignee: string };
export type Applicant = { id: string; name: string; vacancy: string; stage: string; openedBy: string[] };
export type Thread = { id: string; name: string; member: string; messages: string[] };
export type WorkspaceData = {
  tasks: Task[]; courses: Course[]; vacancies: Vacancy[]; applicants: Applicant[]; threads: Thread[];
  branches: string[]; allocations: Record<string, number>; balance: number; activity: string[];
  description: string; published: boolean; creditHistory?: CreditEntry[];
};

const recordsChanged = "jobsin-workspace-change";
export function notifyWorkspace() { window.dispatchEvent(new Event(recordsChanged)); }
export function watchWorkspace(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(recordsChanged, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(recordsChanged, callback);
  };
}

export function workspaceTools(org: Company) {
  if (org.pending) return ["Verification"];
  const owner = org.role === "Founder / Owner";
  const hiring = owner || org.role === "Recruiter" || org.role === "Manager";
  return [
    "Overview",
    ...(owner ? ["Company profile", "People", "Member requests", "Branches"] : org.role === "Manager" ? ["People"] : []),
    "Tasks", "Assigned learning",
    ...(hiring ? ["Vacancies", "Applicants"] : []),
    "Work inbox", "Notifications", owner ? "Team & credits" : "Credits",
    ...(owner ? ["Reports"] : []),
  ];
}

function workspaceKey(org: Company, account: DemoAccount) {
  return "jobsin:workspace:v2:" + workspaceIdentity(org.id, account.authkey!);
}
export function workspaceMembers(org: Company) {
  const members: { id: string; name: string; role: string }[] = [];
  const workspaceId = workspaceIdentity(org.id, getActiveSessionAccount()?.authkey ?? "");
  const prefix = "jobsin:organization:v1:";
  for (const key of Object.keys(localStorage).filter(key => key.startsWith(prefix))) {
    const id = key.slice(prefix.length);
    const account = getAccountByKey(id);
    if (!account) continue;
    const joined = companies(account, readRecords(id)).find(entry => entry.id === workspaceId);
    if (joined && joined.role !== "Founder / Owner") members.push({ id, name: account.name ?? account.email ?? "Member", role: joined.role });
  }
  return members;
}

export function loadWorkspace(org: Company, account: DemoAccount, records: Records): WorkspaceData {
  const stored = localStorage.getItem(workspaceKey(org, account));
  if (stored) return JSON.parse(stored);
  const old = records.work[org.id];
  return {
    tasks: (old?.tasks ?? []).map(task => ({ ...task, person: task.person === "self" ? account.authkey! : task.person === "Priya Shah" ? "sample-priya" : task.person === "Arjun Rao" ? "sample-arjun" : task.person })),
    courses: [], vacancies: [], applicants: [], threads: [],
    branches: ["Head office"], balance: 0, allocations: {},
    activity: [], description: "", published: false,
  };
}

export function writeWorkspace(org: Company, account: DemoAccount, data: WorkspaceData) {
  if (getActiveSessionAccount()?.authkey !== account.authkey) throw Error("Sign in again to save.");
  localStorage.setItem(workspaceKey(org, account), JSON.stringify(data));
  notifyWorkspace();
}