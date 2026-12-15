/**
 * MOCK credit ledger and saga (HLD §12, LLD §5.5–5.6).
 *
 * Tariffs are the RE-02 PROPOSED values, NOT approved by Finance. They are
 * used only when the hirer turns on the clearly labelled "test-only mock
 * tariff"; otherwise paid actions are disabled. Units here are mock ledger
 * units — not money, not coins, not AI credits — and no purchase is possible.
 */

import { HireError } from "./errors";
import { htNow, nextId, payerAccount, withPayer } from "./htStore";
import type {
  CreditAction,
  CreditOperation,
  CreditQuote,
  HireTalentState,
  PayerAccount,
} from "../types";

export const TEST_TARIFF = {
  status: "PROPOSED — test-only, not approved by Finance",
  /** First play of a candidate's video resume (charged when playback starts). */
  videoResumeView: 2,
  /** Every later play of a video resume this payer already watched. */
  videoResumeRewatch: 1,
  /** Opening a watched/saved candidate's profile again from Recently viewed or Saved talent.
   *  Same price as a video rewatch, so every "again" action costs 1 credit. */
  profileReopen: 1,
  applicationInterest: 5,
  invitationSend: 5,
  directContact: 20,
  testGrantUnits: 30,
} as const;

/** "1 credit" / "2 credits" — keeps labels right whatever the tariff value is. */
export function creditLabel(units: number): string {
  return `${units} credit${units === 1 ? "" : "s"}`;
}

export const ACTION_LABELS: Record<CreditAction, string> = {
  PROFILE_REVIEW: "Full profile review (retired)",
  PROFILE_REOPEN: "Profile opened again",
  VIDEO_RESUME_VIEW: "Video resume watched",
  VIDEO_RESUME_REWATCH: "Video resume rewatched",
  DIRECT_CONTACT: "Direct contact access",
  APPLICATION_INTEREST: "Interest in application",
  INVITATION_SEND: "Interest sent",
};

export function assertPricingEnabled(state: HireTalentState) {
  if (!state.demo.testPricingEnabled) {
    throw new HireError(
      "PRODUCT_DISABLED",
      "Paid recruitment actions are disabled: the price policy is awaiting Finance approval. Turn on the test-only mock tariff in Credits to try the flow."
    );
  }
}

/**
 * True once this payer has paid for (and so watched) the candidate's video resume
 * in an earlier play. `exceptPlaybackId` leaves out the play being started, so a
 * retried call keeps its first-watch price instead of turning into a rewatch.
 */
export function hasWatchedVideo(payer: PayerAccount, candidateId: string, exceptPlaybackId?: string): boolean {
  const own = exceptPlaybackId ? `video:${candidateId}:${exceptPlaybackId}` : null;
  return Object.values(payer.operations).some(
    (op) =>
      op.state === "COMPLETED" &&
      (op.action === "VIDEO_RESUME_VIEW" || op.action === "VIDEO_RESUME_REWATCH") &&
      op.businessKey.startsWith(`video:${candidateId}:`) &&
      op.businessKey !== own
  );
}

export function quoteFixed(state: HireTalentState, action: Exclude<CreditAction, "PROFILE_REVIEW">, businessKey: string): CreditQuote {
  const units = {
    DIRECT_CONTACT: TEST_TARIFF.directContact,
    APPLICATION_INTEREST: TEST_TARIFF.applicationInterest,
    INVITATION_SEND: TEST_TARIFF.invitationSend,
    VIDEO_RESUME_VIEW: TEST_TARIFF.videoResumeView,
    VIDEO_RESUME_REWATCH: TEST_TARIFF.videoResumeRewatch,
    PROFILE_REOPEN: TEST_TARIFF.profileReopen,
  }[action];
  return { action, kind: "STANDARD", units, priceRevision: state.demo.priceRevision, businessKey, explanation: "" };
}

export interface ChargeResult {
  state: HireTalentState;
  operation: CreditOperation;
  /** True when an earlier COMPLETED operation was replayed (no new debit). */
  replayed: boolean;
}

/**
 * charge(): reserve → finalize → COMPLETED, or FAILED + COMPENSATED with an
 * exact reversal. `effectCheck` re-validates privacy/authorization right
 * before the effect commits; when it throws, the reservation is reversed.
 * Throws (and writes nothing) for preflight denials.
 */
export function charge(
  state: HireTalentState,
  payerId: string,
  quote: CreditQuote,
  targetLabel: string,
  effectCheck: (s: HireTalentState) => void
): ChargeResult {
  assertPricingEnabled(state);
  if (quote.priceRevision !== state.demo.priceRevision) throw new HireError("PRICE_REVISION_CHANGED");
  const now = htNow(state);
  const iso = new Date(now).toISOString();
  const opKey = `${quote.action}|${quote.businessKey}`;
  const payer = payerAccount(state, payerId);
  const existingId = payer.operationByKey[opKey];
  const existing = existingId ? payer.operations[existingId] : undefined;
  if (existing && existing.state === "COMPLETED") return { state, operation: existing, replayed: true };
  if (existing && existing.state === "RESERVED") {
    throw new HireError("STATE_CONFLICT", "This charge is still being processed. Run reconciliation in Credits, then try again.");
  }
  // Preflight (owner checks) BEFORE any debit.
  effectCheck(state);
  if (payer.balance < quote.units) throw new HireError("INSUFFICIENT_CREDITS");

  const [opId, s1] = nextId(state);
  const [entryId, s2] = nextId(s1);
  const base: CreditOperation = {
    id: opId,
    payerId,
    action: quote.action,
    kind: quote.kind,
    units: quote.units,
    businessKey: quote.businessKey,
    targetLabel,
    state: "RESERVED",
    priceRevision: quote.priceRevision,
    createdAt: iso,
    settledAt: null,
    reviewAnchorId: quote.anchorId,
  };
  // Zero-unit FREE_REOPEN: auditable completed operation, no ledger entry.
  let next = withPayer(s2, payerId, (p) => ({
    ...p,
    balance: p.balance - quote.units,
    journal:
      quote.units > 0
        ? [{ id: entryId, operationId: opId, units: -quote.units, kind: "RESERVATION" as const, label: `${ACTION_LABELS[quote.action]} · ${targetLabel}`, at: iso }, ...p.journal]
        : p.journal,
    operations: { ...p.operations, [opId]: base },
    operationByKey: { ...p.operationByKey, [opKey]: opId },
  }));
  if (state.demo.failNextFinalize) next = { ...next, demo: { ...next.demo, failNextFinalize: false } };

  let failure: string | null = state.demo.failNextFinalize ? "Simulated finalize failure (test)" : null;
  if (!failure) {
    try {
      effectCheck(next);
    } catch (err) {
      failure = err instanceof Error ? err.message : "Authorization changed before completion";
    }
  }
  if (failure) {
    next = compensate(next, payerId, opId, failure);
    return { state: next, operation: payerAccount(next, payerId).operations[opId], replayed: false };
  }
  next = completeOperation(next, payerId, opId, quote, now);
  return { state: next, operation: payerAccount(next, payerId).operations[opId], replayed: false };
}

function completeOperation(state: HireTalentState, payerId: string, opId: string, quote: CreditQuote, now: number): HireTalentState {
  const iso = new Date(now).toISOString();
  return withPayer(state, payerId, (p) => {
    const op = p.operations[opId];
    return {
      ...p,
      operations: { ...p.operations, [opId]: { ...op, state: "COMPLETED", settledAt: iso } },
      entitlements: { ...p.entitlements, [`${quote.action}|${quote.businessKey}`]: { operationId: opId, at: iso } },
    };
  });
}

/** Marks FAILED then COMPENSATED with one exact reversal of the original reservation. */
export function compensate(state: HireTalentState, payerId: string, opId: string, reason: string): HireTalentState {
  const [entryId, s1] = nextId(state);
  const iso = new Date(htNow(state)).toISOString();
  return withPayer(s1, payerId, (p) => {
    const op = p.operations[opId];
    if (!op || op.state === "COMPLETED" || op.state === "COMPENSATED") return p;
    return {
      ...p,
      balance: p.balance + op.units,
      journal:
        op.units > 0
          ? [{ id: entryId, operationId: opId, units: op.units, kind: "REVERSAL" as const, label: `Reversal · ${ACTION_LABELS[op.action]} · ${op.targetLabel}`, at: iso }, ...p.journal]
          : p.journal,
      operations: { ...p.operations, [opId]: { ...op, state: "COMPENSATED", settledAt: iso, failureReason: reason } },
    };
  });
}

/** Leaves a reservation RESERVED (unknown outcome) — demo of the reconciliation job. */
export function reserveOnly(state: HireTalentState, payerId: string, quote: CreditQuote, targetLabel: string): HireTalentState {
  assertPricingEnabled(state);
  const payer = payerAccount(state, payerId);
  if (payer.balance < quote.units) throw new HireError("INSUFFICIENT_CREDITS");
  const iso = new Date(htNow(state)).toISOString();
  const [opId, s1] = nextId(state);
  const [entryId, s2] = nextId(s1);
  return withPayer(s2, payerId, (p) => ({
    ...p,
    balance: p.balance - quote.units,
    journal: [{ id: entryId, operationId: opId, units: -quote.units, kind: "RESERVATION" as const, label: `${ACTION_LABELS[quote.action]} · ${targetLabel}`, at: iso }, ...p.journal],
    operations: {
      ...p.operations,
      [opId]: { id: opId, payerId, action: quote.action, kind: quote.kind, units: quote.units, businessKey: quote.businessKey, targetLabel, state: "RESERVED", priceRevision: quote.priceRevision, createdAt: iso, settledAt: null },
    },
    operationByKey: { ...p.operationByKey, [`${quote.action}|${quote.businessKey}`]: opId },
  }));
}

/** Reconciliation job stand-in: unknown outcomes are compensated (no domain effect was committed). */
export function reconcile(state: HireTalentState, payerId: string): { state: HireTalentState; count: number } {
  let next = state;
  let count = 0;
  for (const op of Object.values(payerAccount(state, payerId).operations)) {
    if (op.state === "RESERVED") {
      next = compensate(next, payerId, op.id, "Reconciled: no committed effect found");
      count += 1;
    }
  }
  return { state: next, count };
}

/** TEST-ONLY grant of mock units (no purchase, no money). */
export function grantTestUnits(state: HireTalentState, payerId: string, units: number): HireTalentState {
  const [entryId, s1] = nextId(state);
  const iso = new Date(htNow(state)).toISOString();
  return withPayer(s1, payerId, (p) => ({
    ...p,
    balance: p.balance + units,
    journal: [{ id: entryId, operationId: null, units, kind: "TEST_GRANT" as const, label: "Test-only mock units (not purchased, no monetary value)", at: iso }, ...p.journal],
  }));
}

export function hasEntitlement(state: HireTalentState, payerId: string, action: CreditAction, businessKey: string): boolean {
  return Boolean(payerAccount(state, payerId).entitlements[`${action}|${businessKey}`]);
}
