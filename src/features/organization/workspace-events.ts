import type { Company } from "./model";
import { sendNotice, workspaceUrl } from "./notifications";
import type { WorkspaceData } from "./workspace-data";

export type CreditEntry = {
  id: string; kind: "Purchased" | "Allocated" | "Used"; amount: number; member?: string; timestamp: string;
};

export function recordChanges(before: WorkspaceData, after: WorkspaceData, actor: string) {
  const entries: CreditEntry[] = [];
  const append = (kind: CreditEntry["kind"], amount: number, member?: string) => {
    entries.push({ id: crypto.randomUUID(), kind, amount, member, timestamp: new Date().toISOString() });
  };
  if (after.balance > before.balance) append("Purchased", after.balance - before.balance);
  if (after.balance < before.balance) append("Used", before.balance - after.balance, actor);
  for (const [member, total] of Object.entries(after.allocations)) {
    const difference = total - (before.allocations[member] ?? 0);
    if (difference > 0) append("Allocated", difference, member);
  }
  return entries;
}

export function deliverWorkspaceNotices(
  before: WorkspaceData, after: WorkspaceData, org: Company, companyId: string,
  owner: string | undefined, actor: string, credits: CreditEntry[],
) {
  function send(recipient: string | undefined, text: string, tab: string) {
    if (recipient && recipient !== actor) sendNotice(recipient, org.name, text, workspaceUrl(companyId, tab));
  }
  for (const task of after.tasks) {
    const previous = before.tasks.find(item => item.id === task.id);
    if (!previous) send(task.person, "Task assigned · " + task.title, "Tasks");
    if (previous && !previous.done && task.done) send(owner, "Task completed · " + task.title, "Tasks");
  }
  for (const course of after.courses) {
    const previous = before.courses.find(item => item.id === course.id);
    if (!previous) send(course.member, "Course assigned · " + course.title, "Assigned learning");
    if (previous && !previous.complete && course.complete) send(owner, "Course completed · " + course.title, "Reports");
  }
  for (const vacancy of after.vacancies) {
    if (before.vacancies.find(item => item.id === vacancy.id)?.assignee !== vacancy.assignee) {
      send(vacancy.assignee, "Vacancy assigned · " + vacancy.title, "Vacancies");
    }
  }
  for (const entry of credits) {
    if (entry.kind === "Allocated") send(entry.member, entry.amount + " work credits allocated", "Credits");
  }
  for (const thread of after.threads) {
    const previous = before.threads.find(item => item.id === thread.id);
    if (previous && thread.messages.length > previous.messages.length) {
      send(actor === owner ? thread.member : owner, "New work message · " + thread.name, "Work inbox");
    }
  }
}