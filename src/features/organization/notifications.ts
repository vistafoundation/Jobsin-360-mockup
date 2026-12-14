export type Notice = {
  id: string;
  organization: string;
  text: string;
  url: string;
  createdAt: string;
  read: boolean;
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

export function workspaceUrl(id: string, tab?: string) {
  return "/organization/" + encodeURIComponent(id) + (tab ? "?tab=" + encodeURIComponent(tab) : "");
}