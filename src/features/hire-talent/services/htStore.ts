/**
 * Browser persistence for Hire Talent — a MOCKUP stand-in for the
 * Recruitment and Credits backends. It is NOT production authorization,
 * financial accounting or personal-data protection.
 *
 * Keys (namespaced; never shared with Find a Job or other modules):
 *   jobsin360:hire-talent:v1:<accountKey>                  profile, contexts, company authorization, demo settings
 *   jobsin360:hire-talent:v1:<accountKey>:ctx:<contextId>  one hiring context's records (isolation boundary)
 *   jobsin360:hire-talent:v1:<accountKey>:payer:<payerId>  one payer's mock credit ledger
 *   jobsin360:hire-talent:v1:org:ctx:<org-…>                one ORGANIZATION context, shared by every member
 *   jobsin360:hire-talent:v1:org:payer:<org-…>              that organization's ledger (balance funded by My Organization)
 */

import type {
  ContextData,
  HireTalentState,
  HiringPreferences,
  HiringProfile,
  HiringRequirements,
  PayerAccount,
  TalentFilters,
} from "../types";

const PREFIX = "jobsin360:hire-talent:v1:";
/** Storage namespace, read by the public job board (jobBoard.ts). */
export const HIRE_TALENT_STORAGE_PREFIX = PREFIX;

/** Organization hiring contexts (`org-<workspace id>`) are stored once per organization, not per member. */
export const ORG_CONTEXT_PREFIX = "org-";
/** Pseudo-owner used in storage keys and job ids for organization contexts. */
export const SHARED_OWNER = "org";
export const isSharedContext = (id: string) => id.startsWith(ORG_CONTEXT_PREFIX);
export const orgContextId = (workspaceId: string) => `${ORG_CONTEXT_PREFIX}${workspaceId}`;

const ctxKey = (accountKey: string, id: string) =>
  `${PREFIX}${isSharedContext(id) ? SHARED_OWNER : accountKey}:ctx:${id}`;
const payerKey = (accountKey: string, id: string) =>
  `${PREFIX}${isSharedContext(id) ? SHARED_OWNER : accountKey}:payer:${id}`;

/** Ids of every shared organization context / payer saved in this browser. */
function sharedIds(kind: "ctx" | "payer"): string[] {
  const mark = `${PREFIX}${SHARED_OWNER}:${kind}:`;
  const ids: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(mark)) ids.push(k.slice(mark.length));
    }
  } catch {
    // storage unavailable
  }
  return ids;
}

export const EMPTY_HIRING_PREFERENCES: HiringPreferences = {
  skills: [],
  experienceLevel: "",
  qualification: "",
  preferredLocation: "",
  employmentType: "",
  workMode: "",
  budget: "",
  candidatesRequired: "",
  timeline: "",
  availability: "",
};

export const EMPTY_REQUIREMENTS: HiringRequirements = {
  hiringFor: "",
  companyMode: "",
  organizationContextId: "",
  hiringCompanyName: "",
  projectName: "",
  lookingFor: "",
  description: "",
  preferences: EMPTY_HIRING_PREFERENCES,
};

export const EMPTY_TALENT_FILTERS: TalentFilters = {
  keyword: "",
  profession: "",
  city: "",
  skills: [],
  minExperience: null,
  workMode: "",
  availability: "",
};

export function createProfile(): HiringProfile {
  return {
    step: 1,
    status: "NOT_STARTED",
    professionalDraft: null,
    professionalConfirmed: null,
    requirements: EMPTY_REQUIREMENTS,
    setupSkippedAt: null,
    completedAt: null,
    updatedAt: null,
    lastDraftSavedAt: null,
  };
}

export function createContextData(): ContextData {
  return {
    vacancies: {},
    applications: {},
    shortlists: {},
    dismissedVideoResumes: {},
    recentTalent: {},
    invitations: {},
    conversations: {},
    filters: EMPTY_TALENT_FILTERS,
    idempotency: {},
    directContacts: {},
    defaultInterestMessage: "",
  };
}

export function createPayer(payerId: string): PayerAccount {
  return { payerId, balance: 0, journal: [], operations: {}, operationByKey: {}, anchors: {}, entitlements: {} };
}

export function createState(accountKey: string): HireTalentState {
  return {
    version: 1,
    accountKey,
    nextId: 8000001,
    profile: createProfile(),
    contexts: {},
    active: null,
    authorizations: {},
    challenge: null,
    otpSends: [],
    payers: {},
    scoped: {},
    demo: {
      clockOffsetMs: 0,
      testPricingEnabled: false,
      priceRevision: 1,
      secondaryContactVerified: false,
      failNextFinalize: false,
      candidatePolicy: {},
      domainEvidenceVersion: 1,
    },
    lastTab: "discover",
    hiringStatus: { enabled: false, visibility: "private", updatedAt: null },
    welcomeBonusAt: null,
  };
}

// ───────────── raw storage ─────────────

type RootRecord = Omit<HireTalentState, "scoped" | "payers"> & { contextIds: string[]; payerIds: string[] };

let storageError: string | null = null;

function safeGet(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readState(accountKey: string): HireTalentState {
  const fresh = createState(accountKey);
  if (typeof window === "undefined") return fresh;
  const root = safeGet(PREFIX + accountKey) as (Omit<RootRecord, "lastTab"> & { lastTab: RootRecord["lastTab"] | "videos" }) | null;
  if (!root || root.version !== 1) return fresh;
  const scoped: Record<string, ContextData> = {};
  // Shared organization contexts are always read fresh; access is still checked per selection (authorizeSelection).
  for (const id of new Set([...(root.contextIds ?? []), ...sharedIds("ctx")])) {
    const data = safeGet(ctxKey(accountKey, id)) as ContextData | null;
    if (data) scoped[id] = { ...createContextData(), ...data };
  }
  const payers: Record<string, PayerAccount> = {};
  for (const id of new Set([...(root.payerIds ?? []), ...sharedIds("payer")])) {
    const data = safeGet(payerKey(accountKey, id)) as PayerAccount | null;
    if (data) payers[id] = { ...createPayer(id), ...data };
  }
  const { contextIds: _c, payerIds: _p, ...rest } = root;
  void _c;
  void _p;
  return {
    ...fresh,
    ...rest,
    lastTab: rest.lastTab === "videos" ? "discover" : rest.lastTab ?? fresh.lastTab,
    profile: {
      ...fresh.profile,
      ...rest.profile,
      requirements: {
        ...EMPTY_REQUIREMENTS,
        ...rest.profile?.requirements,
        preferences: { ...EMPTY_HIRING_PREFERENCES, ...rest.profile?.requirements?.preferences },
      },
    },
    demo: { ...fresh.demo, ...rest.demo },
    hiringStatus: { ...fresh.hiringStatus, ...rest.hiringStatus },
    scoped,
    payers,
  };
}

/** Writes only the parts that changed (by reference). Returns false on storage failure. */
function writeState(prev: HireTalentState | null, next: HireTalentState): boolean {
  const key = PREFIX + next.accountKey;
  try {
    const { scoped, payers, ...rest } = next;
    const root: RootRecord = { ...rest, contextIds: Object.keys(scoped), payerIds: Object.keys(payers) };
    window.localStorage.setItem(key, JSON.stringify(root));
    let sharedChanged = false;
    for (const [id, data] of Object.entries(scoped)) {
      if (prev?.scoped[id] !== data) {
        window.localStorage.setItem(ctxKey(next.accountKey, id), JSON.stringify(data));
        sharedChanged ||= isSharedContext(id);
      }
    }
    for (const [id, data] of Object.entries(payers)) {
      if (prev?.payers[id] !== data) {
        window.localStorage.setItem(payerKey(next.accountKey, id), JSON.stringify(data));
        sharedChanged ||= isSharedContext(id);
      }
    }
    // Other members' cached copies of the organization's records are now stale.
    if (sharedChanged) for (const other of [...cache.keys()]) if (other !== next.accountKey) cache.delete(other);
    storageError = null;
    return true;
  } catch {
    storageError =
      "Your browser could not save Hire Talent data (storage full or blocked). Changes are kept only until you close this tab.";
    return false;
  }
}

export function clearHireTalentData(accountKey: string) {
  try {
    const key = PREFIX + accountKey;
    const doomed: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k === key || k.startsWith(`${key}:`))) doomed.push(k);
    }
    doomed.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
  cache.delete(accountKey);
  notify();
}

// ───────────── external store ─────────────

type Listener = () => void;
const listeners = new Set<Listener>();
const cache = new Map<string, HireTalentState>();
let attached = false;

function notify() {
  listeners.forEach((l) => l());
}

function attachCrossTab() {
  if (attached || typeof window === "undefined") return;
  attached = true;
  window.addEventListener("storage", (event) => {
    if (!event.key || !event.key.startsWith(PREFIX)) return;
    const accountKey = event.key.slice(PREFIX.length).split(":ctx:")[0].split(":payer:")[0];
    if (accountKey === SHARED_OWNER) cache.clear();
    else cache.set(accountKey, readState(accountKey));
    notify();
  });
}

export function subscribeHireTalent(listener: Listener) {
  attachCrossTab();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getHireTalentSnapshot(accountKey: string): HireTalentState {
  let state = cache.get(accountKey);
  if (!state) {
    state = readState(accountKey);
    cache.set(accountKey, state);
  }
  return state;
}

export function getStorageError() {
  return storageError;
}

/**
 * Atomic update: the updater either returns the next state or throws (a
 * HireError), in which case nothing is written — "a denial consumes nothing".
 */
export function updateHireTalent(
  accountKey: string,
  updater: (state: HireTalentState) => HireTalentState
): HireTalentState {
  const prev = getHireTalentSnapshot(accountKey);
  const next = updater(prev);
  if (next === prev) return prev;
  cache.set(accountKey, next);
  writeState(prev, next);
  notify();
  return next;
}

// ───────────── helpers used by services ─────────────

export function nextId(state: HireTalentState): [string, HireTalentState] {
  return [String(state.nextId), { ...state, nextId: state.nextId + 1 }];
}

export function scopedData(state: HireTalentState, contextId: string): ContextData {
  return state.scoped[contextId] ?? createContextData();
}

export function withScoped(
  state: HireTalentState,
  contextId: string,
  fn: (data: ContextData) => ContextData
): HireTalentState {
  return { ...state, scoped: { ...state.scoped, [contextId]: fn(scopedData(state, contextId)) } };
}

export function payerAccount(state: HireTalentState, payerId: string): PayerAccount {
  return state.payers[payerId] ?? createPayer(payerId);
}

export function withPayer(
  state: HireTalentState,
  payerId: string,
  fn: (p: PayerAccount) => PayerAccount
): HireTalentState {
  return { ...state, payers: { ...state.payers, [payerId]: fn(payerAccount(state, payerId)) } };
}

/** Hire Talent clock: real time plus the simulation offset (demo only). */
export function htNow(state: HireTalentState, realNow = Date.now()): number {
  return realNow + (state.demo.clockOffsetMs || 0);
}

/** Proposed Asia/Kolkata business day key (RE-06; owner confirmation pending). */
export function businessDayKey(ms: number): string {
  return new Date(ms + 5.5 * 3600_000).toISOString().slice(0, 10);
}
