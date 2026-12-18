"use client";

import { useState } from "react";
import { cityLabel, professionLabel } from "@/features/find-a-job/jobs/data/taxonomy";
import { TALENT_BY_ID, type TalentCandidate } from "../data/mockCandidates";
import { creditLabel, viewPrice } from "../services/creditService";
import { payerAccount } from "../services/htStore";
import { revealContact } from "../services/talentService";
import type { SentInvitation } from "../types";
import type { Hub } from "./hubContext";
import { VideoThumb } from "./SavedVideo";
import { Avatar, btnSmall, btnSmallPrimary, EmptyState, formatDate } from "./ui";
import { Coin, ContactRows, priceLine } from "./VideoResumesTab";

type Filter = "all" | "contacts" | "interests";

interface Connection {
  candidate: TalentCandidate;
  contactAt: string | null;
  interest: SentInvitation | null;
  lastActivity: string;
}

const INTEREST_STYLE: Record<SentInvitation["state"], { label: string; cls: string }> = {
  PENDING: { label: "Awaiting reply", cls: "bg-[#eef2ff] text-[#4338ca] ring-[#c7d2fe]" },
  ACCEPTED: { label: "Accepted", cls: "bg-[#ecfdf5] text-[#047857] ring-[#a7f3d0]" },
  DECLINED: { label: "Declined", cls: "bg-[#fef2f2] text-[#b91c1c] ring-[#fecaca]" },
  EXPIRED: { label: "Expired", cls: "bg-[#f3f4f6] text-[#6b7280] ring-[#e5e7eb]" },
};

/** Everyone this hiring context paid to reach: unlocked contacts and interests sent, in one place to come back to. */
export function ConnectionsTab({ hub }: { hub: Hub }) {
  const { api, scope, data } = hub;
  const [filter, setFilter] = useState<Filter>("all");
  const payer = payerAccount(api.state, scope.payerId);

  const byId = new Map<string, Connection>();
  const touch = (id: string) => {
    const candidate = TALENT_BY_ID.get(id);
    if (!candidate) return null;
    let row = byId.get(id);
    if (!row) {
      row = { candidate, contactAt: null, interest: null, lastActivity: "" };
      byId.set(id, row);
    }
    return row;
  };
  for (const [key, ent] of Object.entries(payer.entitlements)) {
    const m = /^DIRECT_CONTACT\|dc:(.+)$/.exec(key);
    if (!m) continue;
    const row = touch(m[1]);
    if (row) row.contactAt = ent.at;
  }
  for (const inv of Object.values(data.invitations)) {
    const row = touch(inv.candidateId);
    if (row && (!row.interest || inv.createdAt > row.interest.createdAt)) row.interest = inv;
  }
  for (const row of byId.values()) {
    row.lastActivity = [row.contactAt ?? "", row.interest?.createdAt ?? ""].sort().at(-1) ?? "";
  }

  const all = [...byId.values()].sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
  const contacts = all.filter((r) => r.contactAt);
  const interests = all.filter((r) => r.interest);
  const shown = filter === "contacts" ? contacts : filter === "interests" ? interests : all;

  if (!all.length) {
    return (
      <EmptyState
        icon="🤝"
        title="No contacts or interests yet"
        text="Candidates whose contact you unlock or who you send interest to appear here, so you can come back to them anytime."
        action={
          <button type="button" className={btnSmall} onClick={() => hub.goTab("discover")}>
            Discover talent
          </button>
        }
      />
    );
  }

  const pills: [Filter, string, number][] = [
    ["all", "All", all.length],
    ["contacts", "Contacts unlocked", contacts.length],
    ["interests", "Interests sent", interests.length],
  ];

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Filter" className="flex flex-wrap gap-2">
        {pills.map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === id ? "bg-[#111827] text-white" : "bg-white text-[#374151] ring-1 ring-[#e5e7eb] hover:ring-[#9ca3af]"
            }`}
          >
            {label}
            <span className={`rounded-full px-1.5 text-[10px] ${filter === id ? "bg-white/20" : "bg-[#f3f4f6]"}`}>{n}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-[#f9fafb] px-4 py-6 text-center text-sm text-[#6b7280]">Nothing here yet.</p>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {shown.map((row) => (
            <ConnectionCard key={row.candidate.id} hub={hub} row={row} sequence={shown.map((r) => r.candidate.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ConnectionCard({ hub, row, sequence }: { hub: Hub; row: Connection; sequence: string[] }) {
  const { candidate: c, contactAt, interest } = row;
  const [showMessage, setShowMessage] = useState(false);
  const revealed = contactAt ? revealContact(hub.accountKey, hub.api.state, hub.scope, c) : null;
  const contact = revealed && !("blocked" in revealed) ? revealed : null;
  const blocked = revealed && "blocked" in revealed ? revealed.blocked : null;
  const price = viewPrice(hub.api.state, hub.scope.payerId, c.id);
  const role = c.preferences.desiredRole || professionLabel(c.professionCode);

  return (
    <li className="flex flex-col gap-3 rounded-[20px] border border-[#e5e7eb] bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        {c.videoResume ? <VideoThumb hub={hub} candidate={c} /> : <Avatar name={c.details.fullName} size={44} />}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold text-[#111827]">{c.details.fullName}</h3>
          <p className="truncate text-sm text-[#4b5563]">{role}</p>
          <p className="text-xs text-[#6b7280]">
            {cityLabel(c.cityCode)} · {c.years === 0 ? "Fresher" : `${c.years} yrs`}
          </p>
        </div>
        <button type="button" className={btnSmallPrimary} onClick={() => hub.openCandidate(c.id, sequence)}>
          View profile · {creditLabel(price.units)}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {contactAt && (
          <span className="rounded-full bg-[#ecfdf5] px-2.5 py-1 text-[11px] font-semibold text-[#047857] ring-1 ring-[#a7f3d0]">
            ✓ Contact unlocked · {formatDate(contactAt)}
          </span>
        )}
        {interest && (
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${INTEREST_STYLE[interest.state].cls}`}>
            Interest · {INTEREST_STYLE[interest.state].label} · {formatDate(interest.createdAt)}
          </span>
        )}
      </div>

      {contact && <ContactRows contact={contact} notify={hub.notify} />}
      {blocked && <p className="rounded-xl bg-[#fffbeb] px-3 py-2 text-xs text-[#92400e]">{blocked}</p>}

      {interest && (
        <div className="rounded-2xl bg-[#f8faff] px-3 py-2.5 ring-1 ring-[#e0e7ff]">
          <p className={`text-[13px] leading-relaxed text-[#374151] ${showMessage ? "" : "line-clamp-2"}`}>“{interest.message}”</p>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#6b7280]">
            <span>{interest.state === "PENDING" ? `Expires ${formatDate(interest.expiresAt)}` : interest.respondedAt ? `Replied ${formatDate(interest.respondedAt)}` : ""}</span>
            <button type="button" onClick={() => setShowMessage(!showMessage)} className="cursor-pointer font-semibold text-[#4f46e5] hover:underline">
              {showMessage ? "Show less" : "Show message"}
            </button>
          </div>
        </div>
      )}

      <p className={`flex items-center gap-1.5 text-[11px] ${price.discounted ? "text-[#047857]" : "text-[#6b7280]"}`}>
        <Coin /> Next video or profile view: {priceLine(price)}
      </p>
    </li>
  );
}
