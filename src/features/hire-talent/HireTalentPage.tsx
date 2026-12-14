"use client";

import { useState } from "react";
import { useHireTalent } from "./hooks/useHireTalent";
import { HiringProfileSetup } from "./components/HiringProfileSetup";
import { HireHub } from "./components/HireHub";
import { setStep, skipSetup } from "./services/profileService";
import { Spinner, Toast, useToast } from "./components/ui";

export interface HireTalentPageProps {
  /** The signed-in user's account key (all Hire Talent data is scoped to it). */
  accountKey: string;
  /** Navigate to Find a Job (candidate side). */
  onOpenFindJob: () => void;
}

/**
 * Hire Talent entry point.
 * Phase 1: My Hiring Profile (two steps) on first visit — skippable, never a hard gate.
 * Phase 2: the recruitment hub (talent, vacancies, applicants, credits…).
 */
export function HireTalentPage({ accountKey, onOpenFindJob }: HireTalentPageProps) {
  const api = useHireTalent(accountKey);
  const [editing, setEditing] = useState(false);
  const toast = useToast();

  if (!api.ready) {
    return (
      <div className="p-6 text-sm text-[#657d7b]">
        <Spinner label="Loading Hire Talent…" />
      </div>
    );
  }

  const profile = api.state.profile;
  const showSetup = editing || (profile.status !== "COMPLETED" && !profile.setupSkippedAt);

  if (showSetup) {
    return (
      <HiringProfileSetup
        api={api}
        accountKey={accountKey}
        editing={editing}
        onDone={(message) => {
          setEditing(false);
          toast.show(message);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onSkip={() => {
          if (!editing) api.commit(skipSetup);
          setEditing(false);
        }}
      />
    );
  }

  return (
    <>
      <Toast message={toast.message} />
      <HireHub
        api={api}
        accountKey={accountKey}
        onOpenFindJob={onOpenFindJob}
        onEditProfile={(step) => {
          api.commit((s) => setStep(s, step));
          setEditing(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </>
  );
}
