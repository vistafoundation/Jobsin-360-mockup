"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  clearProfile,
  createProfileRecord,
  getLastStorageError,
  getProfileSnapshot,
  readProfileWithPrefill,
  subscribeProfile,
  updateProfile,
} from "../services/profileStorage";
import type {
  JobPreferences,
  ProfessionalDetails,
  OpenToWorkSetting,
  ProfessionalProfileRecord,
  ProfilePrefill,
  ResumeData,
  WizardStep,
} from "../types";

const noopSubscribe = () => () => {};

/**
 * Reads and auto-saves the professional profile for one account.
 * Every mutation is written to localStorage immediately.
 */
export function useProfessionalProfile(accountKey: string, prefill: ProfilePrefill) {
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const stored = useSyncExternalStore(
    subscribeProfile,
    () => getProfileSnapshot(accountKey),
    () => null
  );

  const { fullName, email, phone, location, savedProfile } = prefill;
  const stablePrefill = useMemo<ProfilePrefill>(
    () => ({ fullName, email, phone, location, savedProfile }),
    [fullName, email, phone, location, savedProfile]
  );

  // Unsaved starting point: prefilled from the account, persisted on first edit.
  const fresh = useMemo(
    () => createProfileRecord(accountKey, stablePrefill),
    [accountKey, stablePrefill]
  );

  const record: ProfessionalProfileRecord = useMemo(
    () => readProfileWithPrefill(stored, stablePrefill) ?? fresh,
    [stored, stablePrefill, fresh]
  );

  const mutate = useCallback(
    (updater: (current: ProfessionalProfileRecord) => ProfessionalProfileRecord) =>
      updateProfile(accountKey, stablePrefill, updater),
    [accountKey, stablePrefill]
  );

  const actions = useMemo(
    () => ({
      patchDetails: (fields: Partial<ProfessionalDetails>) =>
        mutate((r) => ({ ...r, details: { ...r.details, ...fields } })),
      patchPreferences: (fields: Partial<JobPreferences>) =>
        mutate((r) => ({ ...r, preferences: { ...r.preferences, ...fields } })),
      goToStep: (step: WizardStep) => mutate((r) => ({ ...r, currentStep: step })),
      skipPreferences: () =>
        mutate((r) => ({ ...r, preferencesSkipped: true, currentStep: 3 })),
      completePreferences: () =>
        mutate((r) => ({ ...r, preferencesSkipped: false, currentStep: 3 })),
      saveDraft: () =>
        mutate((r) => ({ ...r, lastDraftSavedAt: new Date().toISOString() })),
      setResume: (resume: ResumeData | null) => mutate((r) => ({ ...r, resume })),
      setOpenToWork: (fields: Partial<Pick<OpenToWorkSetting, "enabled" | "visibility">>) =>
        mutate((r) => ({
          ...r,
          openToWork: {
            enabled: r.openToWork?.enabled ?? false,
            visibility: r.openToWork?.visibility ?? "private",
            ...fields,
            updatedAt: new Date().toISOString(),
          },
        })),
      finish: () =>
        mutate((r) => {
          const now = new Date().toISOString();
          return { ...r, status: "completed", completedAt: now, lastDraftSavedAt: now };
        }),
      reopen: (step: WizardStep = 1) =>
        mutate((r) => ({ ...r, status: "draft", currentStep: step })),
      reset: () => clearProfile(accountKey),
    }),
    [mutate, accountKey]
  );

  return {
    ready: isClient,
    record,
    hasSavedData: Boolean(stored),
    storageError: isClient ? getLastStorageError() : null,
    ...actions,
  };
}

export type ProfessionalProfileApi = ReturnType<typeof useProfessionalProfile>;
