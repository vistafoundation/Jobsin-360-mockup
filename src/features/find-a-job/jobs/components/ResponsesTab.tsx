"use client";

import { btnPrimary, btnSecondary } from "../../components/ui";
import type { Application, CareerState, RecruiterInvitation } from "../types";
import { formatDate, formatDateTime, timeLeft } from "../utils/jobFormat";
import { EmptyState, SimulatedTag, VerificationBadge } from "./parts";

interface ResponsesTabProps {
  state: CareerState;
  now: number;
  onRespondInterest: (app: Application, decision: "ACCEPT" | "REJECT") => void;
  onAcceptInvitation: (inv: RecruiterInvitation) => void;
  onDeclineInvitation: (inv: RecruiterInvitation) => void;
  onOpenChat: (key: string) => void;
  onViewApplication: (appId: string) => void;
}

const DAY = 86_400_000;

export function ResponsesTab({
  state,
  now,
  onRespondInterest,
  onAcceptInvitation,
  onDeclineInvitation,
  onOpenChat,
  onViewApplication,
}: ResponsesTabProps) {
  const interests = Object.values(state.applications)
    .filter((a) => a.interest)
    .sort((a, b) => new Date(b.interest!.sentAt).getTime() - new Date(a.interest!.sentAt).getTime());
  const invitations = Object.values(state.invitations).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const effectiveState = (i: RecruiterInvitation) =>
    i.state === "PENDING" && new Date(i.expiresAt).getTime() <= now ? "EXPIRED" : i.state;
  const pendingInv = invitations.filter((i) => effectiveState(i) === "PENDING");
  const pastInv = invitations.filter((i) => effectiveState(i) !== "PENDING");
  const conversations = Object.values(state.conversations).sort(
    (a, b) => new Date(b.messages.at(-1)?.at ?? 0).getTime() - new Date(a.messages.at(-1)?.at ?? 0).getTime()
  );

  return (
    <div className="space-y-6">
      <section aria-labelledby="fj-interests">
        <h2 id="fj-interests" className="mb-1 text-lg font-bold text-[#1e3a5f]">
          Interest in your applications
        </h2>
        <p className="mb-3 text-xs text-[#657d7b]">
          A hirer can show interest once per application. Accepting opens a chat; declining keeps your application open.
        </p>
        {interests.length === 0 ? (
          <EmptyState icon="⭐" title="No interest yet" text="When a hirer is interested in one of your applications, you'll see it here." />
        ) : (
          <ul className="space-y-2">
            {interests.map((a) => {
              const i = a.interest!;
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce6e3] bg-white p-4">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#183638]">{a.vacancySummary.title}</div>
                    <div className="text-xs text-[#657d7b]">
                      {i.initiatorName} · sent {formatDate(i.sentAt)} ·{" "}
                      {i.status === "PENDING" ? "awaiting your reply" : i.status === "ACCEPTED" ? "accepted" : "declined"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {i.status === "PENDING" && a.state === "ACTIVE" ? (
                      <>
                        <button type="button" className={`${btnPrimary} px-3 py-1.5 text-xs`} onClick={() => onRespondInterest(a, "ACCEPT")}>
                          Accept &amp; chat
                        </button>
                        <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onRespondInterest(a, "REJECT")}>
                          Decline
                        </button>
                      </>
                    ) : (
                      <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onViewApplication(a.id)}>
                        View application
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="fj-invitations">
        <h2 id="fj-invitations" className="mb-1 text-lg font-bold text-[#1e3a5f]">
          Invitations from recruiters
        </h2>
        <p className="mb-3 text-xs text-[#657d7b]">
          Invitations last 7 days. Accepting opens a chat — it doesn&apos;t submit a job application.
        </p>
        {invitations.length === 0 ? (
          <EmptyState
            icon="✉️"
            title="No invitations"
            text="Recruiters can invite you when your profile is discoverable. Discoverability is managed in your profile privacy settings."
          />
        ) : (
          <ul className="space-y-2">
            {[...pendingInv, ...pastInv].map((inv) => {
              const st = effectiveState(inv);
              const soon = st === "PENDING" && new Date(inv.expiresAt).getTime() - now <= DAY;
              return (
                <li key={inv.id} className="rounded-2xl border border-[#dce6e3] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#183638]">{inv.opportunityTitle}</div>
                      <div className="text-xs text-[#657d7b]">
                        {inv.hirerName} · {inv.cityLabel} · received {formatDate(inv.createdAt)}
                      </div>
                      <div className="mt-1.5">
                        <VerificationBadge mode={inv.representationMode} />
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        st === "PENDING"
                          ? soon
                            ? "bg-[#fdf7e6] text-[#7a5b12]"
                            : "bg-[#eef4ff] text-[#2456a6]"
                          : st === "ACCEPTED"
                            ? "bg-[#e8f5ef] text-[#176b5b]"
                            : "bg-[#f2f4f4] text-[#5b6b69]"
                      }`}
                    >
                      {st === "PENDING" ? (soon ? `⏰ Expires soon · ${timeLeft(inv.expiresAt, now)}` : timeLeft(inv.expiresAt, now)) : st.toLowerCase()}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#3d5856]">{inv.message}</p>
                  {st === "DECLINED" && inv.declineReasonPrivate && (
                    <p className="mt-1 text-xs text-[#657d7b]">Your private note: {inv.declineReasonPrivate}</p>
                  )}
                  {st === "PENDING" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className={`${btnPrimary} px-3 py-1.5 text-xs`} onClick={() => onAcceptInvitation(inv)}>
                        Accept &amp; chat
                      </button>
                      <button type="button" className={`${btnSecondary} px-3 py-1.5 text-xs`} onClick={() => onDeclineInvitation(inv)}>
                        Decline
                      </button>
                    </div>
                  )}
                  {st === "ACCEPTED" && state.conversations[`inv:${inv.id}`] && (
                    <button type="button" className={`${btnSecondary} mt-3 px-3 py-1.5 text-xs`} onClick={() => onOpenChat(`inv:${inv.id}`)}>
                      💬 Open chat
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="fj-chats">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <h2 id="fj-chats" className="text-lg font-bold text-[#1e3a5f]">
            Conversations
          </h2>
          <SimulatedTag label="Messaging module preview" />
        </div>
        <p className="mb-3 text-xs text-[#657d7b]">
          Chats open after you accept a hirer&apos;s interest or an invitation. Interviews and offers are arranged here.
        </p>
        {conversations.length === 0 ? (
          <EmptyState icon="💬" title="No conversations yet" text="Accept an interest or invitation to start chatting." />
        ) : (
          <ul className="divide-y divide-[#eef3f2] overflow-hidden rounded-2xl border border-[#dce6e3] bg-white">
            {conversations.map((c) => (
              <li key={c.key}>
                <button
                  type="button"
                  onClick={() => onOpenChat(c.key)}
                  className="flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[#f6f9f8]"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-[#183638]">
                      {c.title}
                      {c.readOnly && <span className="ml-2 text-[11px] font-semibold text-[#8ca09d]">read-only</span>}
                    </span>
                    <span className="block text-xs text-[#657d7b]">{c.subtitle}</span>
                    <span className="mt-0.5 block truncate text-xs text-[#3d5856]">{c.messages.at(-1)?.text}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-[#8ca09d]">{c.messages.at(-1) ? formatDateTime(c.messages.at(-1)!.at) : ""}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
