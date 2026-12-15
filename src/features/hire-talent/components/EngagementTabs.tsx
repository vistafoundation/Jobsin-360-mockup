"use client";

import { useState } from "react";
import { TALENT_BY_ID } from "../data/mockCandidates";
import { sendChatMessage, simulateInvitationResponse } from "../services/applicantService";
import { errorMessage } from "../services/errors";
import type { Hub } from "./hubContext";
import { Avatar, btnSmall, btnSmallPrimary, Chip, Dialog, EmptyState, ErrorBanner, formatDate, inputClass, SimulatedTag, StageBadge } from "./ui";

const INTEREST_TONE = { PENDING: "blue", ACCEPTED: "teal", DECLINED: "neutral", EXPIRED: "amber" } as const;

/** Every interest this context sent: on applications (from Job applicants) and from candidate profiles. */
export function EngagementTab({ hub }: { hub: Hub }) {
  const { data, api, scope } = hub;
  const now = api.now;
  const items = [
    ...Object.values(data.applications)
      .filter((a) => a.interest)
      .map((a) => ({ kind: "application" as const, at: a.interest!.sentAt, a })),
    ...Object.values(data.invitations).map((inv) => ({ kind: "profile" as const, at: inv.createdAt, inv })),
  ].sort((x, y) => y.at.localeCompare(x.at));

  if (items.length === 0) {
    return (
      <EmptyState
        icon="⭐"
        title="No interests sent"
        text="Send interest with a message from a candidate’s profile, or choose “I’m interested” on an application."
        action={<button type="button" className={btnSmall} onClick={() => hub.goTab("discover")}>Discover talent</button>}
      />
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => {
        if (item.kind === "application") {
          const { a } = item;
          const c = TALENT_BY_ID.get(a.candidateId);
          const v = data.vacancies[a.vacancyId];
          const i = a.interest!;
          return (
            <li key={`app-${a.id}`} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#dce6e3] bg-white p-3">
              <Avatar name={c?.details.fullName ?? "?"} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#183638]">{c?.details.fullName}</p>
                <p className="truncate text-xs text-[#657d7b]">
                  Applied to {v?.fields.title} · sent {formatDate(i.sentAt, true)}
                </p>
              </div>
              <Chip tone={i.status === "ACCEPTED" ? "teal" : i.status === "PENDING" ? "blue" : "neutral"}>{i.status === "REJECTED" ? "Declined" : i.status.toLowerCase()}</Chip>
              <StageBadge stage={a.stage} withdrawn={a.state === "WITHDRAWN"} />
              <button type="button" className={btnSmall} onClick={() => hub.openApplicant(a.id)}>
                Open
              </button>
            </li>
          );
        }
        const { inv } = item;
        const c = TALENT_BY_ID.get(inv.candidateId);
        const msLeft = new Date(inv.expiresAt).getTime() - now;
        return (
          <li key={`inv-${inv.id}`} className="rounded-2xl border border-[#dce6e3] bg-white p-3">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar name={c?.details.fullName ?? "?"} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#183638]">{c?.details.fullName}</p>
                <p className="truncate text-xs text-[#657d7b]">
                  From their profile · sent {formatDate(inv.createdAt, true)}
                  {inv.state === "PENDING" && ` · expires in ${Math.max(1, Math.round(msLeft / 86_400_000))} day(s)`}
                </p>
              </div>
              <Chip tone={INTEREST_TONE[inv.state]}>{inv.state.toLowerCase()}</Chip>
              {inv.state === "ACCEPTED" && data.conversations[`inv:${inv.id}`] && (
                <button type="button" className={btnSmall} onClick={() => hub.openChat(`inv:${inv.id}`)}>
                  💬 Chat
                </button>
              )}
            </div>
            {inv.message && <p className="mt-2 rounded-lg bg-[#f6f9f8] px-3 py-2 text-xs text-[#3d5856]">“{inv.message}”</p>}
            {inv.state === "PENDING" && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <SimulatedTag label="Candidate response" />
                <button type="button" className={btnSmall} onClick={() => api.commit((s) => simulateInvitationResponse(s, scope, inv.id, true))}>
                  Accept
                </button>
                <button type="button" className={btnSmall} onClick={() => api.commit((s) => simulateInvitationResponse(s, scope, inv.id, false))}>
                  Decline
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ChatDialog({ hub, conversationKey, onClose }: { hub: Hub; conversationKey: string; onClose: () => void }) {
  const conv = hub.data.conversations[conversationKey];
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  if (!conv) return null;
  const send = (from: "me" | "them", body: string) => {
    setError("");
    try {
      hub.api.commit((s) => sendChatMessage(s, hub.scope, conv.key, body, from));
      if (from === "me") setText("");
    } catch (err) {
      setError(errorMessage(err));
    }
  };
  return (
    <Dialog
      title={`Chat · ${conv.title}`}
      onClose={onClose}
      footer={
        conv.readOnly ? (
          <p className="text-xs text-[#657d7b]">This conversation is read-only.</p>
        ) : (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send("me", text);
            }}
          >
            <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Write a message — e.g. propose an interview time" aria-label="Message" className={inputClass()} />
            <button type="submit" className={btnSmallPrimary} disabled={!text.trim()}>
              Send
            </button>
          </form>
        )
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-[#657d7b]">{conv.subtitle}</p>
        {error && <ErrorBanner message={error} />}
        <ul className="space-y-2">
          {conv.messages.map((m, i) => (
            <li key={i} className={`flex ${m.from === "me" ? "justify-end" : m.from === "system" ? "justify-center" : "justify-start"}`}>
              <span
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  m.from === "me" ? "bg-[#0f4c42] text-white" : m.from === "system" ? "bg-[#f6f9f8] text-xs text-[#657d7b]" : "border border-[#dce6e3] bg-white text-[#183638]"
                }`}
              >
                {m.text}
                <span className={`mt-0.5 block text-[10px] ${m.from === "me" ? "text-white/70" : "text-[#8ca09d]"}`}>{formatDate(m.at, true)}</span>
              </span>
            </li>
          ))}
        </ul>
        {!conv.readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <SimulatedTag label="Candidate" />
            <button type="button" className={btnSmall} onClick={() => send("them", "Thanks! That time works for me.")}>
              Simulate candidate reply
            </button>
          </div>
        )}
        <p className="text-[11px] text-[#8ca09d]">Interviews and offer terms are arranged here in chat; record the outcome with the applicant status. (Messaging module integration is simulated.)</p>
      </div>
    </Dialog>
  );
}

/** Recruitment Inbox: conversations plus new applicant activity in this context. */
export function InboxTab({ hub }: { hub: Hub }) {
  const { data } = hub;
  const conversations = Object.values(data.conversations).sort((a, b) => (b.messages[b.messages.length - 1]?.at ?? "").localeCompare(a.messages[a.messages.length - 1]?.at ?? ""));
  const fresh = Object.values(data.applications)
    .filter((a) => a.state === "ACTIVE" && !a.viewedAt)
    .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-[#1e3a5f]">New applications ({fresh.length})</h3>
        {fresh.length === 0 ? (
          <EmptyState icon="📬" title="You’re all caught up" text="New applications to your vacancies arrive here." />
        ) : (
          <ul className="space-y-2">
            {fresh.map((a) => {
              const c = TALENT_BY_ID.get(a.candidateId);
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => hub.openApplicant(a.id)} className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-[#dce6e3] bg-white p-3 text-left hover:border-[#176b5b]">
                    <span className="h-2 w-2 rounded-full bg-[#2563eb]" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[#183638]">{c?.details.fullName}</span>
                      <span className="block truncate text-xs text-[#657d7b]">
                        {data.vacancies[a.vacancyId]?.fields.title} · {a.submissions.length > 1 ? `reapplied (revision ${a.activeRevision})` : "applied"} · {formatDate(a.lastActivityAt, true)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-bold text-[#1e3a5f]">Conversations ({conversations.length})</h3>
        {conversations.length === 0 ? (
          <EmptyState icon="💬" title="No conversations yet" text="A chat opens when a candidate accepts your interest." />
        ) : (
          <ul className="space-y-2">
            {conversations.map((c) => {
              const last = c.messages[c.messages.length - 1];
              return (
                <li key={c.key}>
                  <button type="button" onClick={() => hub.openChat(c.key)} className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-[#dce6e3] bg-white p-3 text-left hover:border-[#176b5b]">
                    <Avatar name={c.title} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-[#183638]">{c.title}</span>
                        {c.readOnly && <Chip>Read-only</Chip>}
                      </span>
                      <span className="block truncate text-xs text-[#657d7b]">{last?.text ?? c.subtitle}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
