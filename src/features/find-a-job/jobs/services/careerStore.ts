/**
 * Browser persistence for the candidate's Find a Job (Recruitment/Career)
 * data — a MOCKUP stand-in for the Recruitment backend, not production
 * persistence or authorization.
 *
 * Keys (namespaced so they cannot collide with other modules):
 *   jobsin360:find-a-job:career:v1:<accountKey>   per-candidate state
 *   jobsin360:find-a-job:vacancy-overrides:v1      simulated hirer-side changes
 *   jobsin360:find-a-job:return-ref:v1:<accountKey> (sessionStorage) apply return reference
 *
 * Canonical profile facts are NOT stored here; they stay in the professional
 * profile store (the M2 stand-in) and are read through `profilePort`.
 */

import type { CareerState, SearchFilters, Vacancy, VacancyStatus } from "../types";

const CAREER_PREFIX = "jobsin360:find-a-job:career:v1:";
const OVERRIDES_KEY = "jobsin360:find-a-job:vacancy-overrides:v1";

export const EMPTY_FILTERS: SearchFilters = {
  keyword: "",
  cityCode: "",
  professionCode: "",
  industryCode: "",
  workModes: [],
  employmentTypes: [],
  experience: "",
  minMonthlySalary: null,
  postedWithinDays: null,
};

export function createCareerState(accountKey: string): CareerState {
  return {
    version: 1,
    accountKey,
    nextId: 7000001,
    feedGeneration: 1,
    lastSeenFeedGeneration: 1,
    feedback: {},
    views: {},
    applications: {},
    invitations: {},
    reports: {},
    conversations: {},
    searchFilters: { ...EMPTY_FILTERS },
    sortOrder: "RELEVANCE",
    savedSearches: [],
    sharingPreference: { version: 1, optionalFieldIds: [] },
    applyLog: [],
    idempotency: {},
    lastTab: "discover",
  };
}

type Listener = () => void;
const listeners = new Set<Listener>();
const careerCache = new Map<string, CareerState>();
let overridesCache: Record<string, VacancyOverride> | null = null;
let storageError: string | null = null;
let attached = false;

export interface VacancyOverride {
  status?: VacancyStatus;
  materialRevision?: number;
}

function notify() {
  listeners.forEach((l) => l());
}

function attachSync() {
  if (attached || typeof window === "undefined") return;
  attached = true;
  window.addEventListener("storage", (e) => {
    if (!e.key) return;
    if (e.key.startsWith(CAREER_PREFIX)) {
      careerCache.delete(e.key.slice(CAREER_PREFIX.length));
      notify();
    } else if (e.key === OVERRIDES_KEY) {
      overridesCache = null;
      notify();
    }
  });
}

export function subscribeCareer(listener: Listener): () => void {
  attachSync();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    storageError = null;
    return true;
  } catch {
    storageError = "Browser storage is full or unavailable. Recent changes are kept in this tab only.";
    return false;
  }
}

/** Referentially stable snapshot for `useSyncExternalStore`. */
export function getCareerSnapshot(accountKey: string): CareerState {
  let state = careerCache.get(accountKey);
  if (!state) {
    const stored = readJson<CareerState>(`${CAREER_PREFIX}${accountKey}`);
    state =
      stored && stored.version === 1
        ? {
            ...createCareerState(accountKey),
            ...stored,
            searchFilters: { ...EMPTY_FILTERS, ...stored.searchFilters },
          }
        : createCareerState(accountKey);
    careerCache.set(accountKey, state);
  }
  return state;
}

export function updateCareer(
  accountKey: string,
  updater: (state: CareerState) => CareerState
): CareerState {
  const next = updater(getCareerSnapshot(accountKey));
  careerCache.set(accountKey, next);
  writeJson(`${CAREER_PREFIX}${accountKey}`, next);
  notify();
  return next;
}

export function getCareerStorageError(): string | null {
  return storageError;
}

/** Allocates the next BIGINT-style identifier (decimal string). */
export function allocateId(state: CareerState): [string, CareerState] {
  return [String(state.nextId), { ...state, nextId: state.nextId + 1 }];
}

// ───────────── Simulated hirer-side vacancy changes ─────────────

export function getVacancyOverrides(): Record<string, VacancyOverride> {
  if (!overridesCache) {
    overridesCache = readJson<Record<string, VacancyOverride>>(OVERRIDES_KEY) ?? {};
  }
  return overridesCache;
}

export function setVacancyOverride(vacancyId: string, override: VacancyOverride) {
  const current = getVacancyOverrides();
  overridesCache = { ...current, [vacancyId]: { ...current[vacancyId], ...override } };
  writeJson(OVERRIDES_KEY, overridesCache);
  notify();
}

export function applyOverrides(seed: Vacancy[], overrides: Record<string, VacancyOverride>): Vacancy[] {
  return seed.map((v) => {
    const o = overrides[v.id];
    if (!o) return v;
    return {
      ...v,
      ...(o.status ? { status: o.status } : {}),
      ...(o.materialRevision ? { materialRevision: o.materialRevision } : {}),
    };
  });
}

// ───────────── Return reference (sessionStorage, 30 minutes) ─────────────

const returnKey = (accountKey: string) => `jobsin360:find-a-job:return-ref:v1:${accountKey}`;

export function saveReturnRef(accountKey: string, vacancyId: string, filtersHash: string) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      returnKey(accountKey),
      JSON.stringify({ accountKey, vacancyId, filtersHash, expiresAt: Date.now() + 30 * 60 * 1000 })
    );
  } catch {
    // Ignore — the user can still navigate back manually.
  }
}

/** Reads and clears the return reference; null when missing, expired or for another actor. */
export function consumeReturnRef(accountKey: string): { vacancyId: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(returnKey(accountKey));
    window.sessionStorage.removeItem(returnKey(accountKey));
    if (!raw) return null;
    const ref = JSON.parse(raw) as { accountKey: string; vacancyId: string; expiresAt: number };
    if (ref.accountKey !== accountKey || ref.expiresAt < Date.now()) return null;
    return { vacancyId: ref.vacancyId };
  } catch {
    return null;
  }
}

export function peekReturnRef(accountKey: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.sessionStorage.getItem(returnKey(accountKey)));
  } catch {
    return false;
  }
}
