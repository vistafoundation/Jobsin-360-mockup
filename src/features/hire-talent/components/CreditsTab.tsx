"use client";

import { useState } from "react";
import { ACTION_LABELS, grantTestUnits, reconcile, TEST_TARIFF } from "../services/creditService";
import { payerAccount } from "../services/htStore";
import type { Hub } from "./hubContext";
import { btnOutline, btnSecondary, btnSmall, EmptyState, formatDate, InfoNote, OperationBadge, SimulatedTag, StatTile, Tabs } from "./ui";

/** Recruitment credits for the active payer (mock ledger — not money). */
export function CreditsTab({ hub }: { hub: Hub }) {
  const { api, scope } = hub;
  const { state, commit } = api;
  const [view, setView] = useState<"operations" | "ledger" | "access">("operations");
  const payer = payerAccount(state, scope.payerId);
  const ops = Object.values(payer.operations).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pending = ops.filter((o) => o.state === "RESERVED").length;
  const watched = new Set(
    ops.filter((o) => o.state === "COMPLETED" && (o.action === "VIDEO_RESUME_VIEW" || o.action === "VIDEO_RESUME_REWATCH")).map((o) => o.businessKey.split(":")[1])
  ).size;
  const contacts = Object.keys(payer.entitlements).filter((k) => k.startsWith("DIRECT_CONTACT|"));
  const enabled = state.demo.testPricingEnabled;

  return (
    <div className="space-y-4">
      <InfoNote tone="amber">
        <b>Mock credit ledger — test only.</b> Balances, charges and refunds here are simulated in your browser and are not financial transactions. The navbar shows the personal recruitment balance.
        Official hiring contexts use their organization’s recruitment balance.
      </InfoNote>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <StatTile label="Recruitment balance" value={payer.balance} hint={scope.payerLabel} />
        <StatTile label="Pending operations" value={pending} />
        <StatTile label="Videos watched" value={watched} hint="Candidates" />
        <StatTile label="Direct contacts" value={contacts.length} />
      </div>

      <section className="rounded-2xl border border-[#dce6e3] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#1e3a5f]">Price policy</h3>
            <p className="text-xs text-[#657d7b]">Finance has not published a tariff. Paid actions stay disabled unless you turn on the test-only mock tariff.</p>
          </div>
          <SimulatedTag label={enabled ? "Test-only mock tariff ON" : "Paid actions disabled"} />
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-[#3d5856] md:grid-cols-3">
          <dt>Preview · Shortlist</dt>
          <dd className="font-semibold md:col-span-2">Free</dd>
          <dt>Watch a video resume (first time)</dt>
          <dd className="font-semibold md:col-span-2">{TEST_TARIFF.videoResumeView} · charged when the video starts</dd>
          <dt>Rewatch a video resume</dt>
          <dd className="font-semibold md:col-span-2">{TEST_TARIFF.videoResumeRewatch} per play</dd>
          <dt>Open a profile again (Recently viewed, Saved talent)</dt>
          <dd className="font-semibold md:col-span-2">{TEST_TARIFF.profileReopen} per open</dd>
          <dt>Profile of a candidate who applied to your job</dt>
          <dd className="font-semibold md:col-span-2">Free</dd>
          <dt>Interest on an application</dt>
          <dd className="font-semibold md:col-span-2">{TEST_TARIFF.applicationInterest} (proposed)</dd>
          <dt>Send interest with a message (from a profile)</dt>
          <dd className="font-semibold md:col-span-2">{TEST_TARIFF.invitationSend} (test value)</dd>
          <dt>Direct contact (once per candidate)</dt>
          <dd className="font-semibold md:col-span-2">{TEST_TARIFF.directContact} (proposed)</dd>
          <dt>Vacancy posting / allowance</dt>
          <dd className="font-semibold md:col-span-2">Not active (5 free per 30 days proposed)</dd>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={enabled ? btnSecondary : btnOutline}
            onClick={() => {
              commit((s) => {
                let next = { ...s, demo: { ...s.demo, testPricingEnabled: !s.demo.testPricingEnabled } };
                if (!s.demo.testPricingEnabled && payerAccount(s, scope.payerId).journal.length === 0) next = grantTestUnits(next, scope.payerId, TEST_TARIFF.testGrantUnits);
                return next;
              });
              hub.notify(enabled ? "Test-only tariff turned off. Paid actions are disabled." : `Test-only tariff on. ${payer.journal.length === 0 ? `${TEST_TARIFF.testGrantUnits} mock test units added.` : ""}`);
            }}
          >
            {enabled ? "Turn off test-only tariff" : "Use test-only mock tariff"}
          </button>
          <button
            type="button"
            className={btnSecondary}
            disabled={!enabled}
            onClick={() => {
              commit((s) => grantTestUnits(s, scope.payerId, 10));
              hub.notify("10 mock test units added (no purchase).");
            }}
          >
            + Add 10 test units
          </button>
          <button type="button" className={btnSecondary} disabled title="Credit purchases are pending Payments and Finance approval.">
            Buy credits (not available)
          </button>
          {pending > 0 && (
            <button
              type="button"
              className={btnSmall}
              onClick={() => {
                let count = 0;
                commit((s) => {
                  const r = reconcile(s, scope.payerId);
                  count = r.count;
                  return r.state;
                });
                hub.notify(`Reconciliation reversed ${count} pending operation(s).`);
              }}
            >
              Run reconciliation
            </button>
          )}
        </div>
      </section>

      <Tabs
        label="Credit history"
        active={view}
        onChange={setView}
        tabs={[
          { id: "operations", label: "Operations", count: ops.length },
          { id: "ledger", label: "Ledger entries", count: payer.journal.length },
          { id: "access", label: "Access status" },
        ]}
      />

      {view === "operations" &&
        (ops.length === 0 ? (
          <EmptyState icon="🧾" title="No credit operations yet" text="Paid actions in this payer context will be listed here with their status." />
        ) : (
          <ul className="space-y-2">
            {ops.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dce6e3] bg-white p-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-[#183638]">
                    {ACTION_LABELS[o.action]}
                    {o.action === "PROFILE_REVIEW" && o.kind === "FREE_REOPEN" ? " · free reopen" : o.action === "PROFILE_REVIEW" && o.kind === "REOPEN" ? " · reopen" : ""}
                  </p>
                  <p className="truncate text-xs text-[#657d7b]">
                    {o.targetLabel} · {formatDate(o.createdAt, true)} · op #{o.id}
                  </p>
                  {o.failureReason && <p className="text-xs text-[#b42332]">{o.failureReason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#183638]">{o.units ? `−${o.units}` : "0"}</span>
                  <OperationBadge state={o.state} />
                </div>
              </li>
            ))}
          </ul>
        ))}

      {view === "ledger" &&
        (payer.journal.length === 0 ? (
          <EmptyState icon="📒" title="No ledger entries" text="Test grants, reservations and reversals appear here." />
        ) : (
          <ul className="divide-y divide-[#e5eeeb] rounded-2xl border border-[#dce6e3] bg-white">
            {payer.journal.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-[#183638]">{e.label}</span>
                  <span className="text-[#657d7b]">
                    {formatDate(e.at, true)} · {e.kind.replace("_", " ").toLowerCase()}
                  </span>
                </span>
                <span className={`shrink-0 font-bold ${e.units < 0 ? "text-[#b42332]" : "text-[#176b5b]"}`}>{e.units > 0 ? `+${e.units}` : e.units}</span>
              </li>
            ))}
          </ul>
        ))}

      {view === "access" && (
        <div className="space-y-3">
          <section>
            <h3 className="text-sm font-bold text-[#1e3a5f]">Direct contact access</h3>
            {contacts.length === 0 ? (
              <p className="text-xs text-[#657d7b]">None. Access is re-checked against the candidate’s consent every time you view it.</p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {contacts.map((k) => {
                  const id = k.split("|")[1].replace("dc:", "");
                  return (
                    <li key={k}>
                      <button type="button" className={btnSmall} onClick={() => hub.openCandidate(id)}>
                        Candidate #{id}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
