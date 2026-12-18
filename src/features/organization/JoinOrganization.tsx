"use client";

import Link from "next/link";
import React, { useState } from "react";
import { workspaceUrl } from "./notifications";
import { OrgLogo } from "./OrgLogo";
import {
  BTN_GHOST,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  ClockIcon,
  FIELD,
  Notice,
  OrgPage,
  PageTitle,
  PlusIcon,
  SearchIcon,
} from "./ui";

export type JoinListing = {
  id: string;
  name: string;
  city: string;
  sample?: boolean;
  /** Set when you already belong to it. */
  memberRole?: string;
  status: "member" | "pending" | "declined" | "none";
};

/**
 * Join organization: search the directory by name or city, or enter a join code.
 * Either way a join request goes to the owner, who approves it and sets the role.
 */
export function JoinOrganization({
  listings,
  onRequest,
  onRequestByCode,
  onWithdraw,
  onPreviewApproval,
  onOpenCreate,
  onOpenRegister,
}: {
  listings: JoinListing[];
  onRequest: (id: string) => boolean;
  /** Returns the organization name when the code matched, or throws with a message. */
  onRequestByCode: (code: string) => string;
  onWithdraw: (id: string) => boolean;
  onPreviewApproval: (id: string) => boolean;
  onOpenCreate: () => void;
  onOpenRegister: () => void;
}) {
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [codeResult, setCodeResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const q = query.trim().toLowerCase();
  const results = listings.filter((org) => !q || org.name.toLowerCase().includes(q) || org.city.toLowerCase().includes(q));
  const pending = listings.filter((org) => org.status === "pending");
  const member = listings.filter((org) => org.status === "member");

  function submitCode(event: React.FormEvent) {
    event.preventDefault();
    if (!code.trim()) return setCodeResult({ tone: "error", text: "Enter the join code you were given." });
    try {
      const name = onRequestByCode(code);
      setCodeResult({ tone: "success", text: `Request sent to ${name}. Its owner will approve it and set your role.` });
      setCode("");
    } catch (err) {
      setCodeResult({ tone: "error", text: err instanceof Error ? err.message : "That code didn't work. Try again." });
    }
  }

  return (
    <OrgPage onBack={onOpenCreate} crumbs={[{ label: "Create organization", onClick: onOpenCreate }, { label: "Join organization" }]}>
      <PageTitle title="Join an organization" subtitle="Find your school, college or company and ask to join." />

      <div className="mt-6 flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_520px]">
          {/* Join code */}
          <form onSubmit={submitCode} className={`${CARD} p-4 sm:p-5`}>
            <label htmlFor="joinCode" className="block text-[15px] font-bold">Have a join code?</label>
            <p className="mb-3 mt-1 text-[13px] text-[#5B6A65]">Your organization&apos;s owner can share it from their People page.</p>
            <div className="flex flex-wrap gap-2.5">
              <input
                id="joinCode"
                value={code}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeResult(null); }}
                placeholder="ABCD-1234"
                autoComplete="off"
                spellCheck={false}
                maxLength={12}
                className={`${FIELD} max-w-[220px] flex-1 font-mono tracking-[2px]`}
              />
              <button type="submit" className={BTN_PRIMARY}>Send request</button>
            </div>
            {codeResult && <div className="mt-3"><Notice tone={codeResult.tone}>{codeResult.text}</Notice></div>}
          </form>

          {/* Directory search */}
          <section className={`${CARD} mt-4 p-4 sm:p-5`}>
            <label className="relative block">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6A65]"><SearchIcon /></span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by organization name or city"
                aria-label="Search organizations"
                className={`${FIELD} pl-10`}
              />
            </label>

            {results.length > 0 ? (
              <>
                <div className="mb-1 mt-4 text-[13px] font-semibold text-[#5B6A65]">
                  {q ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Organizations on JOBSIN-360"}
                </div>
                <ul className="m-0 list-none p-0">
                  {results.map((org) => (
                    <li key={org.id} className="flex flex-wrap items-center gap-3 border-t border-[#EEF2F0] py-3.5 first:border-t-0">
                      <OrgLogo name={org.name} size={40} />
                      <div className="min-w-[150px] flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="m-0 text-[15px] font-bold">{org.name}</h3>
                          {org.sample && <span className="rounded-full bg-[#EEF2F0] px-2 py-0.5 text-[11px] font-semibold text-[#5B6A65]">Sample</span>}
                        </div>
                        <div className="mt-0.5 text-[13px] text-[#5B6A65]">{org.city}{org.memberRole ? ` · You're ${org.memberRole}` : ""}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {org.status === "member" && <Link href={workspaceUrl(org.id)} className={`${BTN_SECONDARY} min-h-9`}>Open</Link>}
                        {org.status === "pending" && (
                          <>
                            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#7A5300]"><ClockIcon size={14} />Waiting for approval</span>
                            <button type="button" className={BTN_GHOST} onClick={() => onWithdraw(org.id)}>Withdraw</button>
                            {org.sample && (
                              <button type="button" className={`${BTN_SECONDARY} min-h-9`} onClick={() => onPreviewApproval(org.id)}>Preview sample approval</button>
                            )}
                          </>
                        )}
                        {org.status === "declined" && <span className="text-[13px] font-semibold text-[#8E2424]">Request declined</span>}
                        {org.status === "none" && (
                          <button type="button" className={`${BTN_PRIMARY} min-h-9`} onClick={() => onRequest(org.id)}>Request to join</button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="py-8 text-center">
                <div className="text-[15px] font-bold">No organizations match &quot;{query.trim()}&quot;</div>
                <div className="mt-1 text-[13px] text-[#5B6A65]">Check the spelling, try the city, or register your organization.</div>
                <button type="button" className={`${BTN_SECONDARY} mt-4`} onClick={onOpenRegister}><PlusIcon />Register organization</button>
              </div>
            )}
          </section>
        </div>

        <aside className="flex w-full min-w-0 flex-[1_1_280px] flex-col gap-4 lg:max-w-[340px]">
          <section className={`${CARD} p-4`}>
            <h2 className="m-0 text-[15px] font-bold">Your requests</h2>
            {pending.length === 0 ? (
              <p className="mb-0 mt-2 text-[13px] text-[#5B6A65]">No pending requests.</p>
            ) : (
              <ul className="m-0 mt-2 list-none p-0">
                {pending.map((org) => (
                  <li key={org.id} className="flex items-center gap-2.5 py-2">
                    <OrgLogo name={org.name} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-semibold">{org.name}</div>
                      <div className="text-xs text-[#7A5300]">Waiting for approval</div>
                    </div>
                    <button type="button" className={BTN_GHOST} onClick={() => onWithdraw(org.id)}>Withdraw</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mb-0 mt-2 text-xs leading-relaxed text-[#5B6A65]">
              The organization&apos;s owner reviews each request and sets your role. You&apos;ll get a notification when they respond.
            </p>
          </section>
          <section className={`${CARD} p-4`}>
            <h2 className="m-0 text-[15px] font-bold">Your organizations</h2>
            {member.length === 0 ? (
              <p className="mb-0 mt-2 text-[13px] text-[#5B6A65]">You haven&apos;t joined an organization yet.</p>
            ) : (
              <ul className="m-0 mt-2 list-none p-0">
                {member.map((org) => (
                  <li key={org.id} className="flex items-center gap-2.5 py-2">
                    <OrgLogo name={org.name} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-semibold">{org.name}</div>
                      <div className="text-xs text-[#5B6A65]">{org.memberRole}</div>
                    </div>
                    <Link href={workspaceUrl(org.id)} className={BTN_GHOST}>Open</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </OrgPage>
  );
}
