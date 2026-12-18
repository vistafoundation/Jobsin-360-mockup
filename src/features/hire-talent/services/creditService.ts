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

/** Rewatch window: a full-price view (video or profile) makes every repeat view 1 credit for this many days. */
export const REWATCH_WINDOW_DAYS = 30;
const WINDOW_MS = REWATCH_WINDOW_DAYS * 86_400_000;

export interface ViewPrice {
  units: number;
  /** True while inside the 30-day window opened by the last full-price view. */
  discounted: boolean;
  /** Never paid for this candidate in this payer account. */
  firstView: boolean;
  /** When the discounted rate ends (ISO), if a window is open. */
  windowEndsAt: string | null;
  /** Last paid view of any kind (ISO). */
  lastViewedAt: string | null;
}

function isViewOp(op: CreditOperation, candidateId: string) {
  return (
    op.state === "COMPLETED" &&
    (op.businessKey.startsWith(`video:${candidateId}:`) || op.businessKey.startsWith(`reopen:${candidateId}:`))
  );
}

/**
 * The one pricing rule for seeing a candidate again (video resume or full profile):
 * first view or a view after the window lapsed = full price (2) and opens a new
 * 30-day window; any view inside the window = 1 credit.
 */
export function viewPrice(state: HireTalentState, payerId: string, candidateId: string, exceptKey?: string): ViewPrice {
  const payer = payerAccount(state, payerId);
  const ops = Object.values(payer.operations).filter((op) => isViewOp(op, candidateId) && op.businessKey !== exceptKey);
  const latest = (list: CreditOperation[]) => list.reduce<string | null>((m, op) => (!m || op.createdAt > m ? op.createdAt : m), null);
  const anchor = latest(ops.filter((op) => op.kind === "STANDARD"));
  const now = htNow(state);
  const windowEnd = anchor ? Date.parse(anchor) + WINDOW_MS : 0;
  const discounted = Boolean(anchor) && now < windowEnd;
  return {
    units: discounted ? TEST_TARIFF.videoResumeRewatch : TEST_TARIFF.videoResumeView,
    discounted,
    firstView: ops.length === 0,
    windowEndsAt: discounted ? new Date(windowEnd).toISOString() : null,
    lastViewedAt: latest(ops),
  };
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

export const WELCOME_BONUS_UNITS = 100;

/**
 * One-time welcome bonus on the first Hire Talent visit. Idempotent: guarded by `welcomeBonusAt`.
 * Credited to the personal wallet through the ledger, so the header balance and Credits history update together.
 * Also switches on the (demo) tariff so the credits can actually be spent.
 */
export function grantWelcomeBonus(state: HireTalentState, payerId: string): HireTalentState {
  if (state.welcomeBonusAt) return state;
  const [entryId, s1] = nextId(state);
  const iso = new Date(htNow(state)).toISOString();
  const s2 = withPayer(s1, payerId, (p) => ({
    ...p,
    balance: p.balance + WELCOME_BONUS_UNITS,
    journal: [{ id: entryId, operationId: null, units: WELCOME_BONUS_UNITS, kind: "TEST_GRANT" as const, label: "Welcome bonus · 100 free credits", at: iso }, ...p.journal],
  }));
  return { ...s2, welcomeBonusAt: iso, demo: { ...s2.demo, testPricingEnabled: true } };
}

export function hasEntitlement(state: HireTalentState, payerId: string, action: CreditAction, businessKey: string): boolean {
  return Boolean(payerAccount(state, payerId).entitlements[`${action}|${businessKey}`]);
}
