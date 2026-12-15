"use client";

import { useEffect, useRef, useState } from "react";
import { useHireTalent } from "./hooks/useHireTalent";
import { HiringProfileSetup } from "./components/HiringProfileSetup";
import { HireHub } from "./components/HireHub";
import { setStep, skipSetup } from "./services/profileService";
import { selectContext } from "./services/contextService";
import { orgContextId } from "./services/htStore";
import type { HubTab } from "./types";
import { Spinner, Toast, useToast } from "./components/ui";

export interface HireTalentPageProps {
  /** The signed-in user's account key (all Hire Talent data is scoped to it). */
  accountKey: string;
  /** Navigate to Find a Job (candidate side). */
  onOpenFindJob: () => void;
  /**
   * Opened from a My Organization workspace: hire only for this organization
   * (its workspace id). The context switcher and the first-visit setup are hidden.
   */
  organizationWorkspaceId?: string;
  /** Tab to open first (used by the organization workspace). */
  initialTab?: HubTab;
}

/**
 * Hire Talent entry point.
 * Phase 1: My Hiring Profile (two steps) on first visit — skippable, never a hard gate.
 * Phase 2: the recruitment hub (talent, vacancies, applicants, credits…).
 */
export function HireTalentPage({ accountKey, onOpenFindJob, organizationWorkspaceId, initialTab }: HireTalentPageProps) {
  const api = useHireTalent(accountKey);
  const [editing, setEditing] = useState(false);
  const toast = useToast();
  const lockedContextId = organizationWorkspaceId ? orgContextId(organizationWorkspaceId) : null;
  const lockedOption = lockedContextId ? api.contextOptions.find((o) => o.contextId === lockedContextId) : undefined;
  const { ready, commit, facts } = api;
  const activeId = ready ? api.state.active?.contextId : undefined;
  const openedTab = useRef(false);

  // Organization workspace → select that organization's hiring context (and the requested tab once).
  useEffect(() => {
    if (!ready || !lockedContextId || !lockedOption?.available) return;
    if (activeId !== lockedContextId) {
      try {
        commit((s) => selectContext(accountKey, s, facts, { contextId: lockedContextId, mode: "OFFICIAL" }));
      } catch {
        return;
      }
    }
    if (initialTab && !openedTab.current) {
      openedTab.current = true;
      commit((s) => (s.lastTab === initialTab ? s : { ...s, lastTab: initialTab }));
    }
  }, [ready, lockedContextId, lockedOption?.available, activeId, accountKey, commit, facts, initialTab]);

  if (!api.ready) {
    return (
      <div className="p-6 text-sm text-[#657d7b]">
        <Spinner label="Loading Hire Talent…" />
      </div>
    );
  }

  if (lockedContextId) {
    if (!lockedOption || !lockedOption.available) {
      return (
        <div className="rounded-2xl border border-[#f0dfa6] bg-[#fef7dc] p-4 text-sm text-[#6c4f00]">
          {lockedOption?.reason ?? "Your role in this organization does not include recruitment."}
        </div>
      );
    }
    if (activeId !== lockedContextId) {
      return (
        <div className="p-6 text-sm text-[#657d7b]">
          <Spinner label="Opening organization hiring…" />
        </div>
      );
    }
  }

  const profile = api.state.profile;
  const openingCredits = api.state.lastTab === "credits" && Boolean(api.scope);
  const showSetup = editing || (!lockedContextId && !openingCredits && profile.status !== "COMPLETED" && !profile.setupSkippedAt);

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
        lockedContext={Boolean(lockedContextId)}
        onEditProfile={(step) => {
          api.commit((s) => setStep(s, step));
          setEditing(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </>
  );
}
