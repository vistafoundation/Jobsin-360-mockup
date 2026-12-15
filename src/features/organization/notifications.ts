/** M18 display categories (a filter, never an access boundary). */
export type NoticeCategory = "HIRING" | "JOBS" | "COURSES" | "SCHEDULE" | "GENERAL";

export type Notice = {
  id: string;
  /** Source shown under the text (organization name, "Find a Job", "Hire Talent"…). */
  organization: string;
  text: string;
  /** A route, or "section:<dashboard section>[:<tab>[:<context>]]" inside the individual dashboard. */
  url: string;
  createdAt: string;
  read: boolean;
  category?: NoticeCategory;
  /** Context the notice belongs to: "personal", "hiring" (personal hiring) or "org:<workspace id>". */
  scope?: string;
  /** Business effect key — one notice per effect and recipient. */
  key?: string;
};

const prefix = "jobsin:organization-notices:v1:";
export const noticesChanged = "jobsin-organization-notices";

export function readNotices(account: string): Notice[] {
  return JSON.parse(localStorage.getItem(prefix + account) ?? "[]");
}

function saveNotices(account: string, notices: Notice[]) {
  localStorage.setItem(prefix + account, JSON.stringify(notices));
  window.dispatchEvent(new Event(noticesChanged));
}

export function sendNotice(account: string, organization: string, text: string, url: string) {
  saveNotices(account, [
    { id: crypto.randomUUID(), organization, text, url, createdAt: new Date().toISOString(), read: false },
    ...readNotices(account),
  ]);
}

export function markNoticeRead(account: string, id: string) {
  saveNotices(account, readNotices(account).map(notice => notice.id === id ? { ...notice, read: true } : notice));
}

/** Marks the given notices read (used by "Mark all as read" for one context). */
export function markNoticesRead(account: string, ids: string[]) {
  const wanted = new Set(ids);
  const notices = readNotices(account);
  if (!notices.some(notice => wanted.has(notice.id) && !notice.read)) return;
  saveNotices(account, notices.map(notice => wanted.has(notice.id) ? { ...notice, read: true } : notice));
}

/** Adds several notices at once, skipping any whose key this account already has. Returns how many were added. */
export function deliverNotices(account: string, items: Omit<Notice, "id" | "read">[]): number {
  const existing = readNotices(account);
  const seen = new Set(existing.map(notice => notice.key).filter(Boolean));
  const fresh: Notice[] = [];
  for (const item of items) {
    if (item.key && seen.has(item.key)) continue;
    if (item.key) seen.add(item.key);
    fresh.push({ ...item, id: crypto.randomUUID(), read: false });
  }
  if (!fresh.length) return 0;
  fresh.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  saveNotices(account, [...fresh, ...existing].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  return fresh.length;
}

export function workspaceUrl(id: string, tab?: string) {
  return "/organization/" + encodeURIComponent(id) + (tab ? "?tab=" + encodeURIComponent(tab) : "");
}