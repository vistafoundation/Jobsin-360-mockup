"use client";

import Link from "next/link";
import React, { useState } from "react";
import { INVITE_VALID_DAYS, type InviteMeta } from "./model";
import { workspaceUrl } from "./notifications";
import { OrgLogo } from "./OrgLogo";
import { expiresSoon, expiryLabel, monthYear, timeAgo } from "./time";
import {
  ArrowIcon,
  BadgeIcon,
  BTN_GHOST,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  CheckIcon,
  ClockIcon,
  InfoIcon,
  JoinIcon,
  MailIcon,
  OrgPage,
  PageTitle,
  PinIcon,
  PlusIcon,
} from "./ui";

export type ReceivedInvite = { id: string; name: string; city: string; role: string; sample?: boolean; meta?: InviteMeta };
export type SentRequest = { id: string; name: string; city: string };
export type HistoryItem = { id: string; name: string; detail: string; status: "Accepted" | "Declined" | "Expired" | "Approved"; date?: string };
export type MemberOrg = { id: string; name: string; role: string };

type Tab = "received" | "sent" | "history";

/** Invitations: invites you received (with inviter, message and expiry), join requests you sent, and past decisions. */
export function Invitations({
  received,
  sent,
  history,
  memberOf,
  onAccept,
  onDecline,
  onWithdraw,
  onOpenCreate,
  onOpenJoin,
  onOpenRegister,
}: {
  received: ReceivedInvite[];
  sent: SentRequest[];
  history: HistoryItem[];
  memberOf: MemberOrg[];
  onAccept: (id: string) => boolean;
  onDecline: (id: string) => boolean;
  onWithdraw: (id: string) => boolean;
  onOpenCreate: () => void;
  onOpenJoin: () => void;
  onOpenRegister: () => void;
}) {
  const [tab, setTab] = useState<Tab>("received");
  // Invitations answered on this visit, so we can confirm the result in place.
  const [answered, setAnswered] = useState<Record<string, { decision: "accepted" | "declined"; name: string; role: string }>>({});

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: "received", label: "Received", count: received.length },
    { value: "sent", label: "Sent", count: sent.length },
    { value: "history", label: "History" },
  ];

  function answer(invite: ReceivedInvite, decision: "accepted" | "declined") {
    const ok = decision === "accepted" ? onAccept(invite.id) : onDecline(invite.id);
    if (ok) setAnswered((prev) => ({ ...prev, [invite.id]: { decision, name: invite.name, role: invite.role } }));
  }

  const answeredList = Object.entries(answered);

  return (
    <OrgPage onBack={onOpenCreate} crumbs={[{ label: "Create organization", onClick: onOpenCreate }, { label: "Invitations" }]}>
      <PageTitle title="Invitations" subtitle="Organizations that want you on their team, and requests you've sent to join one." />

      <div role="tablist" aria-label="Invitations" className="mt-5 flex gap-1 border-b border-[#E3E9E6]">
        {tabs.map((item) => {
          const selected = tab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(item.value)}
              className={`-mb-px flex cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-3 py-2.5 text-sm font-semibold ${
                selected ? "border-[#1C6B53] text-[#13201C]" : "border-transparent text-[#5B6A65] hover:text-[#13201C]"
              }`}
            >
              {item.label}
              {item.count !== undefined && item.count > 0 && (
                <span className={`rounded-full px-1.5 text-[11px] font-bold leading-[18px] ${selected ? "bg-[#1C6B53] text-white" : "bg-[#EEF2F0] text-[#5B6A65]"}`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5">
          {tab === "received" && (
            <>
              {answeredList.map(([id, item]) =>
                item.decision === "accepted" ? (
                  <article key={id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#BFE0CF] bg-[#F1FAF5] p-4">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C6B53] text-white"><CheckIcon size={16} /></span>
                    <div className="min-w-[200px] flex-1">
                      <div className="text-[14.5px] font-bold">You&apos;ve joined {item.name} as {item.role}</div>
                      <div className="text-[13px] text-[#5B6A65]">It&apos;s now under My Organization in your sidebar.</div>
                    </div>
                    <Link href={workspaceUrl(id)} className={BTN_PRIMARY}>Open workspace <ArrowIcon /></Link>
                  </article>
                ) : (
                  <div key={id} className="rounded-xl border border-[#E3E9E6] bg-white px-4 py-3 text-sm text-[#5B6A65]">
                    You declined the invitation from <strong className="text-[#13201C]">{item.name}</strong>.
                  </div>
                ),
              )}

              {received.map((invite) => <InviteCard key={invite.id} invite={invite} onAnswer={(decision) => answer(invite, decision)} />)}

              {received.length === 0 && answeredList.length === 0 && (
                <div className={`${CARD} flex flex-col items-center px-6 py-12 text-center`}>
                  <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E4F3EC] text-[#1C6B53]"><MailIcon size={30} /></span>
                  <h2 className="mb-0 mt-4 text-xl font-bold">No invitations right now</h2>
                  <p className="mb-0 mt-1.5 max-w-[420px] text-sm leading-relaxed text-[#5B6A65]">
                    When an organization invites you, it shows up here. You can also ask to join one, or set up your own.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                    <button type="button" className={BTN_PRIMARY} onClick={onOpenJoin}><JoinIcon size={16} />Join an organization</button>
                    <button type="button" className={BTN_SECONDARY} onClick={onOpenRegister}><PlusIcon />Register an organization</button>
                  </div>
                </div>
              )}
              {received.length === 0 && answeredList.length > 0 && (
                <div className="rounded-xl bg-[#EEF4F1] px-4 py-3 text-sm text-[#3F5550]">You&apos;re all caught up. No pending invitations.</div>
              )}
            </>
          )}

          {tab === "sent" && (
            sent.length === 0 ? (
              <div className={`${CARD} px-6 py-10 text-center`}>
                <div className="text-[15px] font-bold">No requests waiting</div>
                <p className="mb-0 mt-1 text-[13px] text-[#5B6A65]">Requests you send from Join organization show up here until the owner answers.</p>
                <button type="button" className={`${BTN_SECONDARY} mt-4`} onClick={onOpenJoin}><JoinIcon size={16} />Find an organization</button>
              </div>
            ) : (
              sent.map((request) => (
                <article key={request.id} className={`${CARD} flex flex-wrap items-center gap-3 p-4`}>
                  <OrgLogo name={request.name} size={40} />
                  <div className="min-w-[180px] flex-1">
                    <div className="text-[14.5px] font-bold">Request to join {request.name}</div>
                    <div className="text-[13px] text-[#5B6A65]">{request.city} · The owner sets your role</div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#7A5300]"><ClockIcon size={14} />Waiting for approval</span>
                  <button type="button" className={BTN_GHOST} onClick={() => onWithdraw(request.id)}>Withdraw</button>
                </article>
              ))
            )
          )}

          {tab === "history" && (
            history.length === 0 ? (
              <div className={`${CARD} px-6 py-10 text-center text-sm text-[#5B6A65]`}>Accepted, declined and expired invitations will be listed here.</div>
            ) : (
              <ul className={`${CARD} m-0 list-none px-4 py-1`}>
                {history.map((item) => (
                  <li key={item.id + item.status} className="flex items-center gap-3 border-t border-[#EEF2F0] py-3 first:border-t-0">
                    <OrgLogo name={item.name} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{item.name}</div>
                      <div className="text-[12.5px] text-[#5B6A65]">{item.detail}{item.date ? ` · ${monthYear(item.date)}` : ""}</div>
                    </div>
                    <StatusPill status={item.status} />
                  </li>
                ))}
              </ul>
            )
          )}
        </section>

        <aside className="flex w-full min-w-0 flex-[1_1_280px] flex-col gap-4 lg:max-w-[340px]">
          <section className={`${CARD} p-4`}>
            <h2 className="m-0 text-[15px] font-bold">Your organizations</h2>
            {memberOf.length === 0 ? (
              <p className="mb-0 mt-2 text-[13px] text-[#5B6A65]">None yet.</p>
            ) : (
              <ul className="m-0 mt-2 list-none p-0">
                {memberOf.map((org) => (
                  <li key={org.id}>
                    <Link href={workspaceUrl(org.id)} className="flex items-center gap-2.5 rounded-lg px-1 py-2 text-[#13201C] no-underline hover:bg-[#F4F7F5]">
                      <OrgLogo name={org.name} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold">{org.name}</span>
                        <span className="block text-xs text-[#5B6A65]">{org.role}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" className={`${BTN_SECONDARY} min-h-10 px-2`} onClick={onOpenJoin}><JoinIcon size={15} />Join</button>
              <button type="button" className={`${BTN_SECONDARY} min-h-10 px-2`} onClick={onOpenRegister}><PlusIcon size={15} />Register</button>
            </div>
          </section>
          <section className={`${CARD} p-4`}>
            <h2 className="m-0 text-[15px] font-bold">How invitations work</h2>
            <ul className="m-0 mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[13px] leading-relaxed text-[#5B6A65]">
              <li>Accepting shares your name, photo and public profile with that organization. Private details stay private.</li>
              <li>The inviter chooses your role. Invitations expire after {INVITE_VALID_DAYS} days.</li>
              <li>You can leave an organization any time from its workspace menu.</li>
            </ul>
          </section>
        </aside>
      </div>
    </OrgPage>
  );
}

function InviteCard({ invite, onAnswer }: { invite: ReceivedInvite; onAnswer: (decision: "accepted" | "declined") => void }) {
  const meta = invite.meta;
  const soon = meta ? expiresSoon(meta.expiresAt) : false;
  return (
    <article className={`${CARD} p-4 sm:p-5`}>
      <div className="flex items-start gap-3">
        <OrgLogo name={invite.name} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="m-0 text-base font-bold">{invite.name}</h3>
            {invite.sample && <span className="rounded-full bg-[#EEF2F0] px-2 py-0.5 text-[11px] font-semibold text-[#5B6A65]">Sample</span>}
          </div>
          {meta && (
            <div className="mt-0.5 text-[13px] text-[#5B6A65]">
              Invited by <strong className="font-semibold text-[#13201C]">{meta.invitedBy}</strong>
              {meta.inviterRole ? `, ${meta.inviterRole}` : ""} · {timeAgo(meta.sentAt)}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[#3F5550]">
            <span className="inline-flex items-center gap-1"><BadgeIcon size={14} />{invite.role}</span>
            {invite.city && <span className="inline-flex items-center gap-1"><PinIcon size={14} />{invite.city}</span>}
            {meta && (
              <span className={`inline-flex items-center gap-1 ${soon ? "font-semibold text-[#9A5B00]" : ""}`}>
                <ClockIcon size={14} />{expiryLabel(meta.expiresAt)}
              </span>
            )}
          </div>
        </div>
      </div>
      {meta?.message && (
        <blockquote className="mx-0 mb-0 mt-3.5 rounded-r-lg border-0 border-l-[3px] border-solid border-[#BFDCCD] bg-[#F7FAF8] px-3.5 py-2.5 text-sm leading-relaxed text-[#2C3A35]">
          &ldquo;{meta.message}&rdquo;
        </blockquote>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F0] pt-3.5">
        <div className="flex items-center gap-1.5 text-[12.5px] text-[#5B6A65]"><InfoIcon />They&apos;ll see your name, photo and public profile.</div>
        <div className="flex gap-2">
          <button type="button" className={`${BTN_SECONDARY} min-h-10`} onClick={() => onAnswer("declined")}>Decline</button>
          <button type="button" className={`${BTN_PRIMARY} min-h-10`} onClick={() => onAnswer("accepted")}>Accept</button>
        </div>
      </div>
    </article>
  );
}

function StatusPill({ status }: { status: HistoryItem["status"] }) {
  const tone = {
    Accepted: "bg-[#E4F3EC] text-[#14523F]",
    Approved: "bg-[#E4F3EC] text-[#14523F]",
    Declined: "bg-[#FDECEC] text-[#8E2424]",
    Expired: "bg-[#EEF2F0] text-[#5B6A65]",
  }[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`}>{status}</span>;
}
