"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { getStoreVersion, subscribeProfile } from "@/features/find-a-job";
import { useNow } from "@/features/find-a-job/jobs/hooks/useFindJob";
import { subscribeCareer } from "@/features/find-a-job/jobs/services/careerStore";
import { findJobApplicantsSignature, pullFindJobApplications, pushToFindJob } from "../services/findJobBridge";
import {
  getHireTalentSnapshot,
  getStorageError,
  htNow,
  payerAccount,
  scopedData,
  subscribeHireTalent,
  updateHireTalent,
} from "../services/htStore";
import { effectiveFacts, verifiedContacts } from "../services/ownerAdapters";
import { settleOrgCredits, syncOrgBalances } from "../services/orgCredits";
import { watchWorkspace } from "@/features/organization/workspace-data";
import { authorizeSelection, listContextOptions, runMaintenance, selectContext, PERSONAL_CONTEXT_ID, type AuthorizedScope } from "../services/contextService";
import { errorMessage } from "../services/errors";
import type { HireTalentState } from "../types";

const noop = () => () => {};

/** One hook for all Hire Talent screens: state, live owner facts, authorized scope and a commit function. */
export function useHireTalent(accountKey: string) {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const state = useSyncExternalStore(
    subscribeHireTalent,
    () => getHireTalentSnapshot(accountKey),
    () => null
  );
  const profileVersion = useSyncExternalStore(subscribeProfile, getStoreVersion, () => 0);
  // Applications sent from Find a Job to this account's published jobs.
  const findJobApplicants = useSyncExternalStore(subscribeCareer, () => findJobApplicantsSignature(accountKey, state), () => "");
  const realNow = useNow();

  const facts = useMemo(
    () => (state && isClient && profileVersion >= 0 ? effectiveFacts(accountKey, state) : null),
    [accountKey, state, isClient, profileVersion]
  );
  const contacts = useMemo(() => (state && isClient ? verifiedContacts(accountKey, state) : null), [accountKey, state, isClient]);
  const contextOptions = useMemo(
    () => (state && facts ? listContextOptions(accountKey, state, facts) : []),
    [accountKey, state, facts]
  );

  const { scope, scopeError } = useMemo((): { scope: AuthorizedScope | null; scopeError: string | null } => {
    if (!state || !facts || !state.active) return { scope: null, scopeError: null };
    try {
      return { scope: authorizeSelection(accountKey, state, facts, state.active), scopeError: null };
    } catch (err) {
      return { scope: null, scopeError: errorMessage(err) };
    }
  }, [accountKey, state, facts]);

  // Find a Job → Hire Talent: new applications, reapplications, withdrawals, interest replies.
  useEffect(() => {
    if (!isClient) return;
    updateHireTalent(accountKey, (s) => pullFindJobApplications(accountKey, s));
  }, [accountKey, isClient, findJobApplicants]);

  // Hire Talent → Find a Job: viewed, status and interest reach the job seeker.
  useEffect(() => {
    if (state && isClient) pushToFindJob(state);
  }, [state, isClient]);

  // Owner events + scheduler stand-in (authorization revocation, expiry).
  useEffect(() => {
    if (!facts) return;
    updateHireTalent(accountKey, (s) => runMaintenance(s, facts));
  }, [accountKey, facts, realNow]);

  // My Organization → Hire Talent: organization credit balances (Owner purchases, allocations).
  useEffect(() => {
    if (!isClient) return;
    const refresh = () => {
      updateHireTalent(accountKey, (s) => syncOrgBalances(accountKey, s));
    };
    refresh();
    return watchWorkspace(refresh);
  }, [accountKey, isClient]);

  const commit = useCallback(
    (updater: (s: HireTalentState) => HireTalentState) => {
      // Spend organization credits as managed in My Organization (refresh first, settle after).
      const before = updateHireTalent(accountKey, (s) => syncOrgBalances(accountKey, s));
      const after = updateHireTalent(accountKey, updater);
      settleOrgCredits(accountKey, before, after);
      return after;
    },
    [accountKey]
  );

  const now = state ? htNow(state, realNow) : realNow;
  const data = state && scope ? scopedData(state, scope.contextId) : null;

  return {
    ready: Boolean(state && facts && isClient),
    state: state as HireTalentState,
    facts: facts!,
    contacts: contacts!,
    contextOptions,
    scope,
    scopeError,
    data,
    now,
    commit,
    storageError: state ? getStorageError() : null,
  };
}

export type HireTalentApi = ReturnType<typeof useHireTalent>;

/** Uses the same authorized payer as the hiring dashboard. Outside Hire Talent, show personal credits. */
export function useRecruitmentCreditSummary(accountKey: string, followHiringContext: boolean) {
  const state = useSyncExternalStore(
    subscribeHireTalent,
    () => getHireTalentSnapshot(accountKey),
    () => null,
  );
  const personal = state ? payerAccount(state, PERSONAL_CONTEXT_ID).balance : 0;
  if (state && followHiringContext && state.active?.mode === "OFFICIAL") {
    try {
      const scope = authorizeSelection(accountKey, state, effectiveFacts(accountKey, state), state.active);
      return { personal, balance: payerAccount(state, scope.payerId).balance, label: scope.payerLabel, official: true };
    } catch {
      // A revoked hiring context must not show a company's credit balance.
    }
  }
  return { personal, balance: personal, label: "Personal credits", official: false };
}

export function openRecruitmentCredits(accountKey: string, keepOfficialContext = false) {
  updateHireTalent(accountKey, (state) => {
    if (keepOfficialContext && state.active?.mode === "OFFICIAL") return { ...state, lastTab: "credits" };
    const active = selectContext(accountKey, state, effectiveFacts(accountKey, state), {
      contextId: PERSONAL_CONTEXT_ID, mode: "PERSONAL",
    });
    return { ...active, lastTab: "credits" };
  });
}
