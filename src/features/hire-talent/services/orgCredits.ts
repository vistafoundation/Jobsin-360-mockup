/**
 * Organization credits for Hire Talent (browser demo stand-in for the Credits backend).
 *
 * In an organization hiring context, Hire Talent spends the organization's credits as
 * managed in My Organization → Team & credits:
 *   - the Owner spends the unallocated balance;
 *   - a Manager or Recruiter spends the work credits the Owner allocated to them.
 * Before each action the organization payer's balance is refreshed from the workspace, and
 * afterwards the net change is written back to the workspace (with a credit-history entry).
 */

import { getAccountByKey, getActiveSessionAccount } from "@/lib/demo-auth";
import { companies, readRecords, workspaceIdentity, type Company } from "@/features/organization/model";
import { loadWorkspace, writeWorkspace } from "@/features/organization/workspace-data";
import type { CreditEntry } from "@/features/organization/workspace-events";
import type { DemoAccount } from "@/types/auth";
import type { HireTalentState } from "../types";
import { isSharedContext, orgContextId, payerAccount, withPayer } from "./htStore";
import { memberships } from "./ownerAdapters";

const OWNER_ROLE = "Founder / Owner";

function organizationFor(accountKey: string, contextId: string): { org: Company; account: DemoAccount } | null {
  if (typeof window === "undefined" || !isSharedContext(contextId)) return null;
  try {
    const account = getAccountByKey(accountKey);
    if (!account) return null;
    const withKey = { ...account, authkey: account.authkey ?? accountKey };
    const org = companies(withKey, readRecords(accountKey)).find(
      (o) => !o.pending && orgContextId(workspaceIdentity(o.id, accountKey)) === contextId
    );
    return org ? { org, account: withKey } : null;
  } catch {
    return null;
  }
}

/** Credits this member may spend for the organization right now (null = not an organization context). */
export function orgSpendable(accountKey: string, contextId: string): number | null {
  const ref = organizationFor(accountKey, contextId);
  if (!ref) return null;
  const data = loadWorkspace(ref.org, ref.account, readRecords(accountKey));
  if (ref.org.role === OWNER_ROLE) {
    const allocated = Object.values(data.allocations).reduce((sum, n) => sum + n, 0);
    return Math.max(0, data.balance - allocated);
  }
  return Math.max(0, data.allocations[accountKey] ?? 0);
}

/** Refreshes every organization payer's balance from My Organization. Returns `state` when nothing changed. */
export function syncOrgBalances(accountKey: string, state: HireTalentState): HireTalentState {
  let next = state;
  for (const m of memberships(accountKey)) {
    if (!m.canRecruit) continue;
    const spendable = orgSpendable(accountKey, m.contextId);
    if (spendable === null) continue;
    if (payerAccount(next, m.contextId).balance !== spendable) {
      next = withPayer(next, m.contextId, (p) => ({ ...p, balance: spendable }));
    }
  }
  return next;
}

/** Writes the net credit change of one Hire Talent action back to the organization workspace. */
export function settleOrgCredits(accountKey: string, before: HireTalentState, after: HireTalentState): void {
  if (getActiveSessionAccount()?.authkey !== accountKey) return;
  for (const payerId of Object.keys(after.payers)) {
    if (!isSharedContext(payerId)) continue;
    const delta = payerAccount(after, payerId).balance - payerAccount(before, payerId).balance;
    if (!delta) continue;
    const ref = organizationFor(accountKey, payerId);
    if (!ref) continue;
    try {
      const data = loadWorkspace(ref.org, ref.account, readRecords(accountKey));
      const owner = ref.org.role === OWNER_ROLE;
      const at = new Date().toISOString();
      const entry: CreditEntry =
        delta < 0
          ? { id: crypto.randomUUID(), kind: "Used", amount: -delta, member: accountKey, timestamp: at }
          : { id: crypto.randomUUID(), kind: "Purchased", amount: delta, timestamp: at };
      writeWorkspace(ref.org, ref.account, {
        ...data,
        balance: data.balance + delta,
        allocations: owner ? data.allocations : { ...data.allocations, [accountKey]: Math.max(0, (data.allocations[accountKey] ?? 0) + delta) },
        creditHistory: [entry, ...(data.creditHistory ?? [])],
        activity: [`${accountKey}|Hire Talent · ${delta < 0 ? `${-delta} credits used` : `${delta} test credits added`}`, ...data.activity],
      });
    } catch {
      // The workspace refused the write (signed out); the next refresh re-reads the real balance.
    }
  }
}
