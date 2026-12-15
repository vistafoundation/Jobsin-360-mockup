/**
 * My Profile ⇄ Find a Job profile (M2 stand-in, browser demo).
 *
 * My Profile edits are saved per account and survive a reload. The fields both screens share
 * (name, location, role, company, skills, contact, job preferences…) are written into the
 * Find a Job professional profile, which Find a Job applications and Hire Talent already read.
 * Edits made in Find a Job flow back into My Profile when they are newer.
 */

import { getProfileSnapshot, type ProfilePrefill, type ProfessionalProfileRecord } from "@/features/find-a-job";
import { updateProfile } from "@/features/find-a-job/services/profileStorage";
import type { ProfileData } from "@/types/profile";

const PREFIX = "jobsin360:my-profile:v1:";

const DETAIL_FIELDS = [
  "fullName",
  "location",
  "isAdultConfirmed",
  "designation",
  "qualification",
  "workExperienceType",
  "totalExperience",
  "currentCompany",
  "skills",
  "summary",
  "photoDataUrl",
  "email",
  "phone",
] as const;
const PREFERENCE_FIELDS = ["desiredRole", "preferredIndustry", "preferredLocation", "jobType", "workMode", "expectedSalary", "availability"] as const;

type Shared = (typeof DETAIL_FIELDS)[number] | (typeof PREFERENCE_FIELDS)[number];

export interface StoredProfile {
  profile: ProfileData;
  /** When My Profile was last saved (ISO); Find a Job edits newer than this are shown. */
  savedAt: string;
}

export function loadMyProfile(accountKey: string): StoredProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFIX + accountKey);
    return raw ? (JSON.parse(raw) as StoredProfile) : null;
  } catch {
    return null;
  }
}

const isEmpty = (v: unknown) => v === "" || v === undefined || v === null || (Array.isArray(v) && v.length === 0);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Seed saved fields. Age confirmation is copied only by an explicit profile edit. */
export function savedProfilePrefill(stored: StoredProfile): ProfilePrefill["savedProfile"] {
  if (!stored.savedAt) return undefined;
  return {
    savedAt: stored.savedAt,
    details: Object.fromEntries(DETAIL_FIELDS.filter(field => field !== "isAdultConfirmed" && !isEmpty(stored.profile[field]))
      .map(field => [field, stored.profile[field]])),
    preferences: Object.fromEntries(PREFERENCE_FIELDS.filter(field => !isEmpty(stored.profile[field]))
      .map(field => [field, stored.profile[field]])),
  };
}

/** My Profile with any newer Find a Job edits applied (empty Find a Job values never erase My Profile). */
export function withFindJobEdits(stored: StoredProfile, record: ProfessionalProfileRecord | null): ProfileData {
  if (!record || record.updatedAt <= stored.savedAt) return stored.profile;
  const next = { ...stored.profile } as Record<Shared, unknown>;
  for (const f of DETAIL_FIELDS) if (!isEmpty(record.details[f])) next[f] = record.details[f];
  for (const f of PREFERENCE_FIELDS) if (!isEmpty(record.preferences[f])) next[f] = record.preferences[f];
  return next as unknown as ProfileData;
}

/**
 * Saves My Profile and writes the changed shared fields into the Find a Job profile
 * (a cleared My Profile field never wipes a filled Find a Job value). Returns the saved state.
 */
export function saveMyProfile(accountKey: string, previous: ProfileData, next: ProfileData): StoredProfile {
  const changed = [...DETAIL_FIELDS, ...PREFERENCE_FIELDS].filter((f) => !same(previous[f], next[f]) && !isEmpty(next[f]));
  if (changed.length) {
    updateProfile(accountKey, { savedProfile: savedProfilePrefill({ profile: next, savedAt: new Date().toISOString() }) }, (record) => {
      const details = { ...record.details } as Record<string, unknown>;
      const preferences = { ...record.preferences } as Record<string, unknown>;
      for (const f of changed) {
        if ((DETAIL_FIELDS as readonly string[]).includes(f)) details[f] = next[f];
        else preferences[f] = next[f];
      }
      return { ...record, details: details as unknown as typeof record.details, preferences: preferences as unknown as typeof record.preferences };
    });
  }
  const savedAt = [new Date().toISOString(), getProfileSnapshot(accountKey)?.updatedAt ?? ""].sort().pop()!;
  const stored: StoredProfile = { profile: next, savedAt };
  try {
    window.localStorage.setItem(PREFIX + accountKey, JSON.stringify(stored));
  } catch {
    // Storage full: kept for this session only.
  }
  return stored;
}
