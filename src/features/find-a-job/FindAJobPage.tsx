"use client";

import { useState } from "react";
import { ProfessionalProfileWizard } from "./components/ProfessionalProfileWizard";
import { useProfessionalProfile } from "./hooks/useProfessionalProfile";
import { FindJobHub } from "./jobs/components/FindJobHub";
import { consumeReturnRef, peekReturnRef } from "./jobs/services/careerStore";
import type { ProfilePrefill, WizardStep } from "./types";

export interface FindAJobPageProps {
  /** Stable per-user key (e.g. the demo account's authkey). */
  accountKey: string;
  /** Account details used to prefill a brand-new profile. */
  prefill?: ProfilePrefill;
}

/**
 * Find a Job entry point.
 * - Main page (hub): discovery, saved/recent jobs, applications, interests —
 *   available without a complete profile.
 * - Professional Profile & AI Resume flow (3 steps): opened on demand; Save &
 *   Finish returns to the main page, or to the job being applied for.
 */
export function FindAJobPage({ accountKey, prefill = {} }: FindAJobPageProps) {
  const api = useProfessionalProfile(accountKey, prefill);
  const [applicationStep, setApplicationStep] = useState<WizardStep | null>(null);
  const [view, setView] = useState<"hub" | "wizard">("hub");
  const [resumeVacancyId, setResumeVacancyId] = useState<string | null>(null);

  if (!api.ready) {
    return (
      <div className="mx-auto max-w-[1340px] p-4 sm:p-6" aria-busy="true">
        <div className="h-64 animate-pulse rounded-[20px] border border-[#dce6e3] bg-white" />
      </div>
    );
  }

  function openWizard(step: WizardStep, fromApplication = false) {
    api.reopen(step);
    setApplicationStep(fromApplication ? step : null);
    setResumeVacancyId(null);
    setView("wizard");
    window.scrollTo({ top: 0 });
  }

  function backToHub() {
    setResumeVacancyId(consumeReturnRef(accountKey)?.vacancyId ?? null);
    setApplicationStep(null);
    setView("hub");
    window.scrollTo({ top: 0 });
  }

  if (view === "wizard" && api.record.status !== "completed") {
    const returning = peekReturnRef(accountKey);
    return (
      <div>
        <div className="mx-auto max-w-[1340px] px-4 pt-4 sm:px-6 sm:pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dce6e3] bg-white px-4 py-2.5 text-sm">
            <button type="button" onClick={backToHub} className="cursor-pointer font-bold text-[#176b5b] hover:underline">
              ← {returning ? "Back to the job you were applying for" : "Back to Find a Job"}
            </button>
            <span className="text-xs text-[#657d7b]">
              {returning
                ? "Choose Save & Finish to confirm your Text Resume — we'll take you back to your application."
                : "Your progress saves automatically."}
            </span>
          </div>
        </div>
        {applicationStep !== null && <div className="mx-auto mt-4 max-w-[1340px] px-4 sm:px-6">
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
            {applicationStep === 1 ? "Complete your professional details before applying." : "Confirm your Text Resume before applying."}
          </p>
        </div>}
        {/* `key` resets transient UI state (errors, mode) when the user changes. */}
        <ProfessionalProfileWizard key={accountKey} api={api} onFinish={backToHub} highlightRequired={applicationStep === 1} />
      </div>
    );
  }

  return (
    <FindJobHub
      key={`${accountKey}:${resumeVacancyId ?? ""}`}
      accountKey={accountKey}
      profile={api}
      onOpenWizard={openWizard}
      resumeVacancyId={resumeVacancyId}
    />
  );
}
