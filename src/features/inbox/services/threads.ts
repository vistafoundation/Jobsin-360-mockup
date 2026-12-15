/**
 * My Inbox (M17 stand-in, browser demo): one list of recruitment conversations from
 * Find a Job (candidate side) and Hire Talent (hiring side).
 *
 *   Personal inbox     — your applications (Find a Job) and personal hiring, including
 *                        "hiring for my company" self-service (personal credits).
 *   Professional inbox — official hiring for each organization you belong to (My Organization).
 *
 * Personal and organization conversations never mix. Read state is per viewer and per thread.
 */

import { getCareerSnapshot, updateCareer } from "@/features/find-a-job/jobs/services/careerStore";
import { sendMessage } from "@/features/find-a-job/jobs/services/applicationService";
import { hirerThreads, sendHirerMessage } from "@/features/hire-talent";

export type InboxSpace = "personal" | "professional";

export interface InboxMessage {
  from: "me" | "them" | "system";
  text: string;
  at: string;
}

export interface InboxThread {
  id: string;
  space: InboxSpace;
  source: "find-a-job" | "hire-talent";
  /** Where the thread comes from, shown as a chip. */
  label: string;
  /** "Applicant" when you applied; "Hiring" when you hire. */
  role: "Applicant" | "Hiring";
  organization: { name: string; workspaceId: string } | null;
  contextId: string | null;
  conversationKey: string;
  title: string;
  subtitle: string;
  readOnly: boolean;
  messages: InboxMessage[];
  lastAt: string;
}

const lastAt = (messages: InboxMessage[]) => messages.reduce((max, m) => (m.at > max ? m.at : max), "");

export function buildThreads(accountKey: string): InboxThread[] {
  if (typeof window === "undefined") return [];
  const threads: InboxThread[] = [];
  for (const c of Object.values(getCareerSnapshot(accountKey).conversations ?? {})) {
    threads.push({
      id: `fj|${c.key}`,
      space: "personal",
      source: "find-a-job",
      label: "Find a Job",
      role: "Applicant",
      organization: null,
      contextId: null,
      conversationKey: c.key,
      title: c.title,
      subtitle: c.subtitle,
      readOnly: c.readOnly,
      messages: c.messages,
      lastAt: lastAt(c.messages),
    });
  }
  for (const t of hirerThreads(accountKey)) {
    const c = t.conversation;
    threads.push({
      id: `ht|${t.contextId}|${c.key}`,
      space: t.organization ? "professional" : "personal",
      source: "hire-talent",
      label: t.organization ? t.organization.name : "Personal hiring",
      role: "Hiring",
      organization: t.organization,
      contextId: t.contextId,
      conversationKey: c.key,
      title: c.title,
      subtitle: c.subtitle,
      readOnly: c.readOnly,
      messages: c.messages,
      lastAt: lastAt(c.messages),
    });
  }
  return threads.sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

/** Sends from the right side of the conversation. Throws an Error with a user-facing message. */
export function sendInboxMessage(accountKey: string, thread: InboxThread, text: string): void {
  const clean = text.trim();
  if (!clean) throw new Error("Type a message first.");
  if (thread.readOnly) throw new Error("This conversation is read-only.");
  if (thread.source === "hire-talent" && thread.contextId) {
    sendHirerMessage(accountKey, thread.contextId, thread.conversationKey, clean);
    return;
  }
  if (clean.length > 2000) throw new Error("Messages can be up to 2,000 characters.");
  updateCareer(accountKey, (s) => sendMessage(s, thread.conversationKey, clean));
}

// ───────────── read state (per viewer) ─────────────

const READ_PREFIX = "jobsin360:inbox:read:v1:";
type ReadMarks = Record<string, string>;
const marksCache = new Map<string, ReadMarks>();
const listeners = new Set<() => void>();
const EMPTY: ReadMarks = {};

export function subscribeReadMarks(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getReadMarks(accountKey: string): ReadMarks {
  if (typeof window === "undefined") return EMPTY;
  let marks = marksCache.get(accountKey);
  if (!marks) {
    try {
      marks = JSON.parse(window.localStorage.getItem(READ_PREFIX + accountKey) ?? "{}") as ReadMarks;
    } catch {
      marks = {};
    }
    marksCache.set(accountKey, marks);
  }
  return marks;
}

export function markThreadRead(accountKey: string, thread: InboxThread) {
  const marks = getReadMarks(accountKey);
  if (!thread.lastAt || (marks[thread.id] ?? "") >= thread.lastAt) return;
  const next = { ...marks, [thread.id]: thread.lastAt };
  marksCache.set(accountKey, next);
  try {
    window.localStorage.setItem(READ_PREFIX + accountKey, JSON.stringify(next));
  } catch {
    // kept in memory for this tab
  }
  listeners.forEach((l) => l());
}

/** Messages from the other side newer than what this viewer has read. */
export function unreadCount(thread: InboxThread, marks: ReadMarks): number {
  const seen = marks[thread.id] ?? "";
  return thread.messages.filter((m) => m.from === "them" && m.at > seen).length;
}
