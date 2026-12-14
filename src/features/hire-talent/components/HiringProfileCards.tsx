"use client";

import type { HireTalentApi } from "../hooks/useHireTalent";
import { liveAuthorization } from "../services/contextService";
import { memberships } from "../services/ownerAdapters";
import { completionSummary } from "../services/profileService";
import { btnOutline, CompletionRing, SimulatedTag } from "./ui";

export function HiringProgressCard({
  api,
  accountKey,
  onEdit,
  compact,
}: {
  api: HireTalentApi;
  accountKey: string;
  onEdit: (step: 1 | 2) => void;
  compact?: boolean;
}) {
  const s = completionSummary(accountKey, api.state, api.facts);
  const rows = [
    { step: 1 as const, label: "Professional Details", done: s.step1 },
    { step: 2 as const, label: "Hiring Requirements", done: s.step2 },
  ];
  return (
    <section className="rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-[#1e3a5f]">Your Profile Progress</h2>
      <div className="mt-3 flex items-center gap-4">
        <CompletionRing percent={s.percent} size={compact ? 56 : 72} />
        <p className="text-sm text-[#3d5856]">
          {s.complete ? "Your hiring profile is complete." : "Complete the key details to start hiring."}
        </p>
      </div>
      <ul className="mt-4 space-y-2">
        {rows.map((r) => (
          <li key={r.step} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 text-[#183638]">
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  r.done ? "bg-[#176b5b] text-white" : "border-2 border-[#cbdad7] text-transparent"
                }`}
              >
                ✓
              </span>
              {r.label}
              <span className="sr-only">{r.done ? "(complete)" : "(incomplete)"}</span>
            </span>
            <button type="button" onClick={() => onEdit(r.step)} className="cursor-pointer text-xs font-semibold text-[#176b5b] hover:underline">
              {r.done ? "Edit" : "Complete"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function VerificationCard({
  api,
  accountKey,
  onRequestVerification,
}: {
  api: HireTalentApi;
  accountKey: string;
  onRequestVerification: () => void;
}) {
  const { state, facts, contacts, commit } = api;
  const auth = liveAuthorization(state, facts);
  const orgs = memberships(accountKey);
  const revoked = Object.values(state.authorizations).filter((a) => a.status === "REVOKED" && a.revokedReason !== "SUPERSEDED");
  const lastRevoked = revoked[revoked.length - 1];
  return (
    <section className="rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="text-2xl" aria-hidden="true">
          🛡️
        </span>
        <div>
          <h2 className="text-base font-bold text-[#1e3a5f]">Get Your Profile Verified</h2>
          <p className="text-xs text-[#657d7b]">Verification is separate from profile completion and is granted only by the verifying owner.</p>
        </div>
      </div>
      <ul className="mt-3 space-y-2 text-xs">
        <li className="flex items-start justify-between gap-2">
          <span className="text-[#3d5856]">Sign-in contact</span>
          <span className="font-semibold text-[#176b5b]">✓ Verified</span>
        </li>
        <li className="flex items-start justify-between gap-2">
          <span className="text-[#3d5856]">
            Email + mobile (dual)
            <span className="block text-[10px] text-[#8ca09d]">Recommended for sending interest, direct contact and posting jobs. Not required to continue.</span>
          </span>
          {contacts.dual ? (
            <span className="shrink-0 font-semibold text-[#176b5b]">✓ Verified{contacts.simulatedSecondary ? " (simulated)" : ""}</span>
          ) : (
            <button
              type="button"
              className="shrink-0 cursor-pointer font-semibold text-[#2456a6] hover:underline"
              onClick={() => commit((s) => ({ ...s, demo: { ...s.demo, secondaryContactVerified: true } }))}
              title="Simulates Module 1 verifying your second contact. No real verification happens."
            >
              Simulate M1 verification
            </button>
          )}
        </li>
        <li className="flex items-start justify-between gap-2">
          <span className="text-[#3d5856]">Company work email</span>
          {auth ? (
            <span className="shrink-0 text-right font-semibold text-[#176b5b]">
              ✓ {auth.company}
              <span className="block font-normal text-[#657d7b]">{auth.workEmailMasked}</span>
            </span>
          ) : (
            <span className="shrink-0 font-semibold text-[#7a5b12]">Not verified</span>
          )}
        </li>
        {lastRevoked && !auth && (
          <li className="rounded-lg bg-[#fbeeee] px-2 py-1.5 text-[11px] text-[#b42332]">
            Previous verification for {lastRevoked.company} was revoked ({lastRevoked.revokedReason?.replace(/_/g, " ").toLowerCase()}). Company vacancies were paused.
          </li>
        )}
        <li className="flex items-start justify-between gap-2">
          <span className="text-[#3d5856]">Organization membership</span>
          <span className="shrink-0 text-right font-semibold text-[#183638]">
            {orgs.length ? orgs.map((o) => `${o.organizationName} · ${o.role}`).join(", ") : "None"}
            <span className="block font-normal text-[#657d7b]">Managed in My Organization</span>
          </span>
        </li>
      </ul>
      <button type="button" className={`${btnOutline} mt-4 w-full`} onClick={onRequestVerification}>
        {auth ? "Re-verify work email" : "Request Verification"}
      </button>
      <div className="mt-2 flex justify-center">
        <SimulatedTag label="Mock verification service" />
      </div>
    </section>
  );
}

export function WhyCompleteCard() {
  return (
    <section className="rounded-[20px] border border-[#f0dca8] bg-[#fffbf0] p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-base font-bold text-[#1e3a5f]">
        <span aria-hidden="true">💡</span> Why complete your profile?
      </h2>
      <ul className="mt-3 space-y-2 text-sm text-[#3d5856]">
        {["Get talent suggestions that match your requirement", "Build trust with candidates", "Save time when posting jobs", "Manage all your hiring in one place"].map((t) => (
          <li key={t} className="flex gap-2">
            <span className="font-bold text-[#176b5b]" aria-hidden="true">
              ✓
            </span>
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
