/**
 * Local persistence for the Professional Profile & AI Resume flow.
 *
 * Storage: `window.localStorage`, one JSON record per signed-in account under
 * `jobsin360:find-a-job:profile:v1:<accountKey>`. Survives refreshes, tab
 * closes and navigation. The store also keeps an in-memory cache so React
 * can read it through `useSyncExternalStore` (stable snapshots, no hydration
 * mismatch) and so Find a Job and Hire Talent always see the same data.
 *
 * No backend is involved: swap `readRaw` / `writeRaw` for API calls later.
 */

import type {
  JobPreferences,
  ProfessionalDetails,
  ProfessionalProfileRecord,
  ProfilePrefill,
} from "../types";

const STORAGE_PREFIX = "jobsin360:find-a-job:profile:v1:";

export const EMPTY_DETAILS: ProfessionalDetails = {
  fullName: "",
  location: "",
  isAdultConfirmed: false,
  designation: "",
  qualification: "",
  workExperienceType: "",
  totalExperience: "",
  currentCompany: "",
  skills: [],
  summary: "",
  photoDataUrl: "",
  email: "",
  phone: "",
};

export const EMPTY_PREFERENCES: JobPreferences = {
  desiredRole: "",
  preferredIndustry: "",
  preferredLocation: "",
  jobType: "",
  workMode: "",
  expectedSalary: "",
  availability: "",
};

type Listener = () => void;

const cache = new Map<string, ProfessionalProfileRecord | null>();
const listeners = new Set<Listener>();
let lastWriteError: string | null = null;
let storageListenerAttached = false;
let storeVersion = 0;

function storageKey(accountKey: string): string {
  return `${STORAGE_PREFIX}${accountKey}`;
}

function notify() {
  storeVersion += 1;
  listeners.forEach((listener) => listener());
}

function isRecord(value: unknown): value is ProfessionalProfileRecord {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<ProfessionalProfileRecord>;
  return (
    v.version === 1 &&
    typeof v.details === "object" &&
    typeof v.preferences === "object" &&
    (v.currentStep === 1 || v.currentStep === 2 || v.currentStep === 3)
  );
}

/** Fill in any fields missing from older/partial records. */
function normalize(record: ProfessionalProfileRecord): ProfessionalProfileRecord {
  return {
    ...record,
    details: {
      ...EMPTY_DETAILS,
      ...record.details,
      skills: Array.isArray(record.details.skills) ? record.details.skills : [],
    },
    preferences: { ...EMPTY_PREFERENCES, ...record.preferences },
    preferencesSkipped: Boolean(record.preferencesSkipped),
    resume: record.resume ?? null,
    lastDraftSavedAt: record.lastDraftSavedAt ?? null,
    completedAt: record.completedAt ?? null,
    openToWork: {
      enabled: Boolean(record.openToWork?.enabled),
      visibility: record.openToWork?.visibility === "public" ? "public" : "private",
      updatedAt: record.openToWork?.updatedAt ?? null,
    },
  };
}

function readRaw(accountKey: string): ProfessionalProfileRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(accountKey));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? normalize(parsed) : null;
  } catch {
    return null;
  }
}

function writeRaw(accountKey: string, record: ProfessionalProfileRecord | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (record) {
      window.localStorage.setItem(storageKey(accountKey), JSON.stringify(record));
    } else {
      window.localStorage.removeItem(storageKey(accountKey));
    }
    lastWriteError = null;
    return true;
  } catch {
    lastWriteError =
      "Browser storage is full or unavailable. Your latest changes are kept in this tab only.";
    return false;
  }
}

function attachCrossTabSync() {
  if (storageListenerAttached || typeof window === "undefined") return;
  storageListenerAttached = true;
  window.addEventListener("storage", (event) => {
    if (!event.key || !event.key.startsWith(STORAGE_PREFIX)) return;
    const accountKey = event.key.slice(STORAGE_PREFIX.length);
    cache.set(accountKey, readRaw(accountKey));
    notify();
  });
}

export function subscribeProfile(listener: Listener): () => void {
  attachCrossTabSync();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Returns a cached (referentially stable) snapshot for the account. */
export function getProfileSnapshot(accountKey: string): ProfessionalProfileRecord | null {
  if (!cache.has(accountKey)) {
    cache.set(accountKey, readRaw(accountKey));
  }
  return cache.get(accountKey) ?? null;
}

/** Increments on every change; lets list views re-read cheaply. */
export function getStoreVersion(): number {
  return storeVersion;
}

export function getLastStorageError(): string | null {
  return lastWriteError;
}

export function createProfileRecord(
  accountKey: string,
  prefill: ProfilePrefill = {}
): ProfessionalProfileRecord {
  const now = new Date().toISOString();
  return {
    version: 1,
    accountKey,
    currentStep: 1,
    status: "draft",
    details: {
      ...EMPTY_DETAILS,
      fullName: prefill.fullName ?? "",
      email: prefill.email ?? "",
      phone: prefill.phone ?? "",
      location: prefill.location ?? "",
      ...prefill.savedProfile?.details,
    },
    preferences: { ...EMPTY_PREFERENCES, ...prefill.savedProfile?.preferences },
    preferencesSkipped: false,
    resume: null,
    createdAt: now,
    updatedAt: now,
    lastDraftSavedAt: null,
    completedAt: null,
    openToWork: { enabled: false, visibility: "private", updatedAt: null },
  };
}

export function readProfileWithPrefill(
  record: ProfessionalProfileRecord | null,
  prefill: ProfilePrefill
): ProfessionalProfileRecord | null {
  const saved = prefill.savedProfile;
  if (!record || !saved || record.updatedAt > saved.savedAt) return record;
  return {
    ...record,
    details: { ...record.details, ...saved.details },
    preferences: { ...record.preferences, ...saved.preferences },
  };
}

/**
 * Apply an update and persist it immediately (auto-save).
 * Returns false when the browser refused the write (quota / private mode);
 * the in-memory copy is still updated so the user does not lose input.
 */
export function updateProfile(
  accountKey: string,
  prefill: ProfilePrefill,
  updater: (current: ProfessionalProfileRecord) => ProfessionalProfileRecord
): boolean {
  const current = readProfileWithPrefill(getProfileSnapshot(accountKey), prefill) ?? createProfileRecord(accountKey, prefill);
  const next: ProfessionalProfileRecord = {
    ...updater(current),
    updatedAt: new Date().toISOString(),
  };
  cache.set(accountKey, next);
  const ok = writeRaw(accountKey, next);
  notify();
  return ok;
}

export function clearProfile(accountKey: string): void {
  cache.set(accountKey, null);
  writeRaw(accountKey, null);
  notify();
}

/** All saved profiles in this browser (used by Hire Talent). */
export function listSavedProfiles(): ProfessionalProfileRecord[] {
  if (typeof window === "undefined") return [];
  const records: ProfessionalProfileRecord[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(STORAGE_PREFIX)) continue;
      const accountKey = key.slice(STORAGE_PREFIX.length);
      const record = getProfileSnapshot(accountKey);
      if (record) records.push(record);
    }
  } catch {
    // Storage unavailable — fall back to whatever is cached.
  }
  return records;
}
