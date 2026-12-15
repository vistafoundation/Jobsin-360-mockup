"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { getCareerSnapshot, subscribeCareer } from "@/features/find-a-job/jobs/services/careerStore";
import { getHireTalentSnapshot, subscribeHireTalent, syncRecruitmentChats } from "@/features/hire-talent";
import { watchWorkspace } from "@/features/organization/workspace-data";
import {
  buildThreads,
  getReadMarks,
  markThreadRead,
  sendInboxMessage,
  subscribeReadMarks,
  unreadCount,
  type InboxSpace,
  type InboxThread,
} from "./services/threads";

const noop = () => () => {};
const NO_MARKS: Record<string, string> = {};
let workspaceRevision = 0;
function subscribeWorkspace(listener: () => void) {
  return watchWorkspace(() => {
    workspaceRevision += 1;
    listener();
  });
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

function timeLabel(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export interface InboxViewProps {
  accountKey: string;
  /** Inside an organization workspace: only that organization's conversations. */
  organizationWorkspaceId?: string;
}

/** My Inbox — Personal and Professional recruitment conversations. */
export function InboxView({ accountKey, organizationWorkspaceId }: InboxViewProps) {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const career = useSyncExternalStore(subscribeCareer, () => getCareerSnapshot(accountKey), () => null);
  const hiring = useSyncExternalStore(subscribeHireTalent, () => getHireTalentSnapshot(accountKey), () => null);
  const orgRevision = useSyncExternalStore(subscribeWorkspace, () => workspaceRevision, () => 0);
  const marks = useSyncExternalStore(subscribeReadMarks, () => getReadMarks(accountKey), () => NO_MARKS);

  const [space, setSpace] = useState<InboxSpace>(organizationWorkspaceId ? "professional" : "personal");
  const [orgFilter, setOrgFilter] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Applications and replies made in Find a Job or Hire Talent reach both sides of the conversation.
  useEffect(() => {
    if (isClient) syncRecruitmentChats(accountKey);
  }, [accountKey, isClient, career, hiring]);

  const all = useMemo(
    () => (isClient && career && hiring && orgRevision >= 0 ? buildThreads(accountKey) : []),
    [accountKey, isClient, career, hiring, orgRevision]
  );
  const scoped = organizationWorkspaceId ? all.filter((t) => t.organization?.workspaceId === organizationWorkspaceId) : all;
  const organizations = [...new Map(all.filter((t) => t.organization).map((t) => [t.organization!.workspaceId, t.organization!.name])).entries()];
  const unreadIn = (s: InboxSpace) => scoped.filter((t) => t.space === s).reduce((n, t) => n + unreadCount(t, marks), 0);

  const q = query.trim().toLowerCase();
  const visible = scoped.filter(
    (t) =>
      t.space === space &&
      (!orgFilter || t.organization?.workspaceId === orgFilter) &&
      (!q || `${t.title} ${t.subtitle} ${t.label} ${t.messages.map((m) => m.text).join(" ")}`.toLowerCase().includes(q))
  );
  const selected = visible.find((t) => t.id === selectedId) ?? null;

  // Opening a conversation marks it read for this viewer (new messages while open are read too).
  useEffect(() => {
    if (selected) markThreadRead(accountKey, selected);
  }, [accountKey, selected]);

  function send() {
    if (!selected) return;
    try {
      sendInboxMessage(accountKey, selected, draft);
      setDraft("");
      setError(null);
      syncRecruitmentChats(accountKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your message could not be sent.");
    }
  }

  if (!isClient) return <div className="p-6 text-sm text-[#657d7b]">Loading inbox…</div>;

  const tabs: { id: InboxSpace; label: string; hint: string }[] = [
    { id: "personal", label: "Personal inbox", hint: "Your applications and personal hiring" },
    { id: "professional", label: "Professional inbox", hint: "Hiring for your organizations" },
  ];

  return (
    <section className={organizationWorkspaceId ? "" : "mx-auto max-w-[1180px] p-4 sm:p-6"}>
      {!organizationWorkspaceId && (
        <header className="mb-4">
          <h1 className="text-2xl font-bold text-[#183638]">My Inbox</h1>
          <p className="mt-1 text-sm text-[#657d7b]">
            Conversations open when a candidate accepts interest. Personal and organization conversations are kept apart.
          </p>
        </header>
      )}

      {!organizationWorkspaceId && (
        <div role="tablist" aria-label="Inbox" className="mb-3 flex flex-wrap gap-2">
          {tabs.map((t) => {
            const unread = unreadIn(t.id);
            const active = space === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                title={t.hint}
                onClick={() => {
                  setSpace(t.id);
                  setSelectedId(null);
                  setOrgFilter("");
                }}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  active ? "bg-[#176b5b] text-white" : "border border-[#dce6e3] bg-white text-[#3d5856] hover:border-[#176b5b]"
                }`}
              >
                {t.label}
                {unread > 0 && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] ${active ? "bg-white text-[#176b5b]" : "bg-[#e13b3b] text-white"}`}>{unread}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid min-h-[520px] overflow-hidden rounded-2xl border border-[#dce6e3] bg-white md:grid-cols-[340px_minmax(0,1fr)]">
        {/* Thread list */}
        <div className={`flex min-w-0 flex-col border-[#e5eeeb] md:border-r ${selected ? "hidden md:flex" : "flex"}`}>
          <div className="space-y-2 border-b border-[#e5eeeb] p-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search conversations"
              aria-label="Search conversations"
              className="w-full rounded-lg border border-[#dce6e3] bg-[#f7faf9] px-3 py-2 text-sm focus:border-[#176b5b] focus:bg-white focus:outline-none"
            />
            {space === "professional" && !organizationWorkspaceId && organizations.length > 1 && (
              <select
                value={orgFilter}
                onChange={(e) => setOrgFilter(e.target.value)}
                aria-label="Organization"
                className="w-full rounded-lg border border-[#dce6e3] bg-white px-3 py-2 text-sm"
              >
                <option value="">All organizations</option>
                {organizations.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <ul className="flex-1 overflow-y-auto">
            {visible.length === 0 && (
              <li className="p-5 text-sm text-[#657d7b]">
                {q
                  ? "No conversations match your search."
                  : space === "personal"
                    ? "No personal conversations yet. They open when you accept a hirer's interest in Find a Job, or when a candidate accepts your interest in personal hiring."
                    : "No organization conversations yet. They open when a candidate accepts interest sent from an organization's hiring."}
              </li>
            )}
            {visible.map((t) => {
              const unread = unreadCount(t, marks);
              const last = t.messages[t.messages.length - 1];
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(t.id);
                      setError(null);
                      setDraft("");
                    }}
                    className={`flex w-full cursor-pointer items-start gap-3 border-b border-[#f0f4f3] px-3 py-3 text-left transition hover:bg-[#f4f8f7] ${
                      selected?.id === t.id ? "bg-[#eaf5f1]" : ""
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d6ebe5] text-xs font-bold text-[#103438]">
                      {initials(t.title)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread ? "font-bold text-[#183638]" : "font-semibold text-[#183638]"}`}>{t.title}</span>
                        <span className="shrink-0 text-[11px] text-[#78908d]">{timeLabel(t.lastAt)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[#657d7b]">{t.subtitle}</span>
                      <span className="mt-1 flex items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t.role === "Hiring" ? "bg-[#eef2ff] text-[#3730a3]" : "bg-[#e6f7f2] text-[#176b5b]"}`}>
                          {t.role === "Hiring" ? `Hiring · ${t.label}` : t.label}
                        </span>
                        {t.readOnly && <span className="rounded-full bg-[#f1f5f4] px-2 py-0.5 text-[10px] text-[#657d7b]">Read-only</span>}
                        {unread > 0 && <span className="ml-auto rounded-full bg-[#e13b3b] px-2 py-0.5 text-[10px] font-bold text-white">{unread}</span>}
                      </span>
                      {last && <span className="mt-1 block truncate text-xs text-[#78908d]">{last.from === "me" ? "You: " : ""}{last.text}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Conversation */}
        <div className={`min-w-0 flex-col ${selected ? "flex" : "hidden md:flex"}`}>
          {!selected ? (
            <div className="m-auto max-w-xs p-6 text-center text-sm text-[#657d7b]">Choose a conversation to read and reply.</div>
          ) : (
            <Conversation thread={selected} draft={draft} error={error} onDraft={setDraft} onSend={send} onBack={() => setSelectedId(null)} />
          )}
        </div>
      </div>
    </section>
  );
}

function Conversation({
  thread,
  draft,
  error,
  onDraft,
  onSend,
  onBack,
}: {
  thread: InboxThread;
  draft: string;
  error: string | null;
  onDraft: (v: string) => void;
  onSend: () => void;
  onBack: () => void;
}) {
  const max = thread.source === "hire-talent" ? 500 : 2000;
  return (
    <>
      <div className="flex items-center gap-3 border-b border-[#e5eeeb] p-3">
        <button type="button" onClick={onBack} className="cursor-pointer rounded-lg px-2 py-1 text-sm text-[#176b5b] hover:bg-[#eaf5f1] md:hidden" aria-label="Back to conversations">
          ←
        </button>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d6ebe5] text-xs font-bold text-[#103438]">{initials(thread.title)}</span>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-[#183638]">{thread.title}</div>
          <div className="truncate text-xs text-[#657d7b]">
            {thread.subtitle} · {thread.role === "Hiring" ? `Hiring · ${thread.label}` : "You applied"}
          </div>
        </div>
      </div>
      <ol className="flex-1 space-y-2 overflow-y-auto bg-[#f7faf9] p-4" aria-label="Messages">
        {thread.messages.map((m, i) =>
          m.from === "system" ? (
            <li key={i} className="mx-auto max-w-md rounded-lg bg-[#eef3f2] px-3 py-1.5 text-center text-xs text-[#526579]">
              {m.text}
            </li>
          ) : (
            <li key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                  m.from === "me" ? "rounded-br-sm bg-[#176b5b] text-white" : "rounded-bl-sm border border-[#dce6e3] bg-white text-[#183638]"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <time dateTime={m.at} className={`mt-1 block text-[10px] ${m.from === "me" ? "text-white/70" : "text-[#78908d]"}`}>
                  {new Date(m.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
                </time>
              </div>
            </li>
          )
        )}
      </ol>
      {thread.readOnly ? (
        <p className="border-t border-[#e5eeeb] p-3 text-center text-xs text-[#657d7b]">This conversation is read-only. Its history stays available.</p>
      ) : (
        <form
          className="border-t border-[#e5eeeb] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
        >
          {error && (
            <p role="alert" className="mb-2 text-xs text-[#b42332]">
              {error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              maxLength={max}
              rows={2}
              onChange={(e) => onDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSend();
                }
              }}
              placeholder="Write a message"
              aria-label="Message"
              className="min-h-[44px] flex-1 resize-y rounded-xl border border-[#dce6e3] px-3 py-2 text-sm focus:border-[#176b5b] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="cursor-pointer rounded-xl bg-[#176b5b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#115447] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
          <div className="mt-1 text-right text-[10px] text-[#78908d]">
            {draft.length}/{max}
          </div>
        </form>
      )}
    </>
  );
}
