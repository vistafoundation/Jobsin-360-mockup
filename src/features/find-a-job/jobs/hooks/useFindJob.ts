"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { SEED_VACANCIES } from "../data/vacancies";
import {
  applyOverrides,
  getCareerSnapshot,
  getCareerStorageError,
  getVacancyOverrides,
  subscribeCareer,
  updateCareer,
} from "../services/careerStore";
import type { CareerState } from "../types";
// Jobs published in Hire Talent (read-only job board owned by the Hire Talent module).
import { getPublishedJobsSnapshot, NO_JOBS, subscribePublishedJobs } from "@/features/hire-talent/services/jobBoard";

const MINUTE = 60_000;

function subscribeClock(cb: () => void) {
  const id = window.setInterval(cb, MINUTE / 2);
  return () => window.clearInterval(id);
}

/** Current time, refreshed every 30 s (keeps render pure). */
export function useNow(): number {
  return useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / MINUTE) * MINUTE,
    () => 0
  );
}

/** Candidate's Find a Job state + live vacancy catalogue for one account. */
export function useFindJob(accountKey: string) {
  const state = useSyncExternalStore(
    subscribeCareer,
    () => getCareerSnapshot(accountKey),
    () => null
  );
  const overrides = useSyncExternalStore(subscribeCareer, getVacancyOverrides, () => null);
  const hireTalentJobs = useSyncExternalStore(subscribePublishedJobs, getPublishedJobsSnapshot, () => NO_JOBS);
  const now = useNow();

  const vacancies = useMemo(() => {
    const seed = overrides ? applyOverrides(SEED_VACANCIES, overrides) : SEED_VACANCIES;
    return hireTalentJobs.length ? [...hireTalentJobs, ...seed] : seed;
  }, [overrides, hireTalentJobs]);
  const byId = useMemo(() => new Map(vacancies.map((v) => [v.id, v])), [vacancies]);

  const commit = useCallback(
    (updater: (s: CareerState) => CareerState) => updateCareer(accountKey, updater),
    [accountKey]
  );

  return {
    ready: state !== null,
    state: state as CareerState,
    vacancies,
    byId,
    now,
    commit,
    storageError: state ? getCareerStorageError() : null,
  };
}

export type FindJobApi = ReturnType<typeof useFindJob>;
