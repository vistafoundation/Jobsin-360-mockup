"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getCareerSnapshot, subscribeCareer } from "@/features/find-a-job/jobs/services/careerStore";
import { getHireTalentSnapshot, subscribeHireTalent } from "@/features/hire-talent";
import { markNoticeRead, markNoticesRead, type Notice, type NoticeCategory } from "@/features/organization/notifications";
import { syncRecruitmentNotices } from "./services/recruitmentNotices";

/** Keeps the feed in step with Find a Job and Hire Talent while the dashboard is open. */
export function useRecruitmentNoticeSync(accountKey: string) {
  const career = useSyncExternalStore(subscribeCareer, () => getCareerSnapshot(accountKey), () => null);
  const hiring = useSyncExternalStore(subscribeHireTalent, () => getHireTalentSnapshot(accountKey), () => null);
  useEffect(() => {
    if (career && hiring) syncRecruitmentNotices(accountKey);
  }, [accountKey, career, hiring]);
}

export const CATEGORIES: { id: NoticeCategory | "ALL"; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "HIRING", label: "Hiring" },
  { id: "JOBS", label: "Jobs" },
  { id: "COURSES", label: "Courses" },
  { id: "SCHEDULE", label: "Schedule" },
  { id: "GENERAL", label: "General" },
];

/** Context of a notice; older organization notices are placed by their workspace link. */
export function noticeScope(n: Notice): string {
  if (n.scope) return n.scope;
  const match = /^\/organization\/([^/?]+)/.exec(n.url);
  return match ? `org:${decodeURIComponent(match[1])}` : "personal";
}

export function noticeCategory(n: Notice): NoticeCategory {
  if (n.category) return n.category;
  if (/task/i.test(n.text)) return "SCHEDULE";
  if (/course/i.test(n.text)) return "COURSES";
  if (/vacanc|applicant|job/i.test(n.text)) return "HIRING";
  return "GENERAL";
}

export interface NoticeContext {
  scope: string;
  label: string;
}

const PAGE = 20;

export interface NotificationsViewProps {
  accountKey: string;
  notices: Notice[];
  /** Contexts the viewer may see (Personal, Personal hiring, each organization). */
  contexts: NoticeContext[];
  /** Organization workspace: only this context, no context tabs. */
  lockedScope?: string;
  onOpen: (notice: Notice) => void;
}

export function NotificationsView({ accountKey, notices, contexts, lockedScope, onOpen }: NotificationsViewProps) {
  const [chosenScope, setScope] = useState(contexts[0]?.scope ?? "personal");
  const [category, setCategory] = useState<NoticeCategory | "ALL">("ALL");
  const [read, setRead] = useState<"ALL" | "UNREAD" | "READ">("ALL");
  const [limit, setLimit] = useState(PAGE);
  const scope = lockedScope ?? (contexts.some((c) => c.scope === chosenScope) ? chosenScope : contexts[0]?.scope ?? "personal");

  const inScope = notices.filter((n) => noticeScope(n) === scope);
  const unreadOf = (s: string) => notices.filter((n) => !n.read && noticeScope(n) === s).length;
  const filtered = inScope
    .filter((n) => category === "ALL" || noticeCategory(n) === category)
    .filter((n) => read === "ALL" || (read === "UNREAD" ? !n.read : n.read))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shown = filtered.slice(0, limit);

  const chip = (active: boolean) =>
    `inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
      active ? "bg-[#176b5b] text-white" : "border border-[#dce6e3] bg-white text-[#3d5856] hover:border-[#176b5b]"
    }`;

  return (
    <section className={lockedScope ? "" : "mx-auto max-w-[1000px] p-4 sm:p-6"}>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#183638]">Notifications</h1>
          <p className="mt-1 text-sm text-[#657d7b]">Each context keeps its own list and unread count.</p>
        </div>
        <button
          type="button"
          disabled={!inScope.some((n) => !n.read)}
          onClick={() => {
            // Server-style cutoff: notices that arrive after the click stay unread.
            const cutoff = new Date().toISOString();
            markNoticesRead(accountKey, inScope.filter((n) => n.createdAt <= cutoff).map((n) => n.id));
          }}
          className="cursor-pointer rounded-xl border border-[#cbdad7] bg-white px-3 py-2 text-sm font-semibold text-[#183638] transition hover:border-[#176b5b] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Mark all as read
        </button>
      </header>

      {!lockedScope && contexts.length > 1 && (
        <div role="tablist" aria-label="Context" className="mb-3 flex flex-wrap gap-2">
          {contexts.map((c) => {
            const unread = unreadOf(c.scope);
            const active = c.scope === scope;
            return (
              <button
                key={c.scope}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setScope(c.scope);
                  setLimit(PAGE);
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  active ? "bg-[#103438] text-white" : "border border-[#dce6e3] bg-white text-[#3d5856] hover:border-[#176b5b]"
                }`}
              >
                {c.label}
                {unread > 0 && <span className="rounded-full bg-[#e13b3b] px-2 py-0.5 text-[11px] text-white">{unread}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce6e3] bg-white p-3">
        <div className="flex flex-wrap gap-1.5" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => { setCategory(c.id); setLimit(PAGE); }} className={chip(category === c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-xl bg-[#f1f5f4] p-1" aria-label="Read status">
          {(["ALL", "UNREAD", "READ"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={read === r}
              onClick={() => { setRead(r); setLimit(PAGE); }}
              className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold ${read === r ? "bg-white text-[#183638] shadow-sm" : "text-[#657d7b]"}`}
            >
              {r === "ALL" ? "All" : r === "UNREAD" ? "Unread" : "Read"}
            </button>
          ))}
        </div>
      </div>

      <ul className="space-y-2">
        {shown.length === 0 && (
          <li className="rounded-2xl border border-dashed border-[#cbdad7] bg-white p-6 text-center text-sm text-[#657d7b]">
            {inScope.length ? "No notifications match these filters." : "No notifications in this context yet."}
          </li>
        )}
        {shown.map((n) => (
          <li
            key={n.id}
            className={`flex flex-wrap items-center gap-3 rounded-2xl border p-3 sm:flex-nowrap ${n.read ? "border-[#e5eeeb] bg-white" : "border-[#bfe3d6] bg-[#f3fbf8]"}`}
          >
            <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-[#176b5b]"}`} />
            <div className="min-w-0 flex-1">
              <p className={`text-sm ${n.read ? "text-[#3d5856]" : "font-semibold text-[#183638]"}`}>{n.text}</p>
              <p className="mt-0.5 text-xs text-[#78908d]">
                {n.organization} · {CATEGORIES.find((c) => c.id === noticeCategory(n))?.label} ·{" "}
                <time dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString()}</time>
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              {!n.read && (
                <button type="button" onClick={() => markNoticeRead(accountKey, n.id)} className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#176b5b] hover:bg-[#eaf5f1]">
                  Mark read
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  markNoticeRead(accountKey, n.id);
                  onOpen(n);
                }}
                className="cursor-pointer rounded-lg bg-[#176b5b] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115447]"
              >
                Open
              </button>
            </div>
          </li>
        ))}
      </ul>
      {filtered.length > shown.length && (
        <div className="mt-3 text-center">
          <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="cursor-pointer rounded-xl border border-[#cbdad7] bg-white px-4 py-2 text-sm font-semibold text-[#183638] hover:border-[#176b5b]">
            Show more
          </button>
        </div>
      )}
    </section>
  );
}
