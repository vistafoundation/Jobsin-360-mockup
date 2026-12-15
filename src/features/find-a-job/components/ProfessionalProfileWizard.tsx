"use client";

import { useMemo, useRef, useState } from "react";
import type { ProfessionalProfileApi } from "../hooks/useProfessionalProfile";
import { generateResume } from "../services/resumeGenerator";
import type {
  JobPreferences,
  ProfessionalDetails,
  WizardStep,
} from "../types";
import { formatSavedTime } from "../utils/format";
import {
  hasErrors,
  profileCompletion,
  validateJobPreferences,
  validateProfessionalDetails,
} from "../utils/validation";
import { AiResumeStep } from "./AiResumeStep";
import { JobPreferencesStep } from "./JobPreferencesStep";
import { ProfessionalDetailsStep } from "./ProfessionalDetailsStep";
import { ResumeSidebarCard } from "./ResumeSidebarCard";
import { StepIndicator } from "./StepIndicator";
import { btnPrimary, btnSecondary, Toast } from "./ui";

/** Field → DOM id, used to focus the first invalid field. */
const DETAIL_FIELD_IDS: Partial<Record<keyof ProfessionalDetails, string>> = {
  fullName: "fjFullName",
  location: "fjLocation",
  isAdultConfirmed: "fjAdult",
  designation: "fjDesignation",
  qualification: "fjQualification",
  workExperienceType: "fjExpFresher",
  totalExperience: "fjTotalExp",
  skills: "fjSkills",
  summary: "fjSummary",
};

export function resumeFingerprint(details: ProfessionalDetails, preferences: JobPreferences): string {
  const { photoDataUrl, ...rest } = details;
  return JSON.stringify([rest, photoDataUrl.length, preferences]);
}

export function ProfessionalProfileWizard({
  api,
  onFinish,
  highlightRequired = false,
}: {
  api: ProfessionalProfileApi;
  /** Called after Save & Finish (Find a Job redirects to its main page). */
  onFinish?: () => void;
  highlightRequired?: boolean;
}) {
  const { record } = api;
  const { details, preferences, resume } = record;

  const [showAllErrors, setShowAllErrors] = useState(highlightRequired);
  const [generating, setGenerating] = useState(false);
  const [resumeMode, setResumeMode] = useState<"preview" | "edit">("preview");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);
  const topRef = useRef<HTMLDivElement>(null);

  const detailErrors = useMemo(() => validateProfessionalDetails(details), [details]);
  const preferenceErrors = useMemo(() => validateJobPreferences(preferences), [preferences]);
  const detailsValid = !hasErrors(detailErrors);
  const preferencesValid = !hasErrors(preferenceErrors);
  const completion = profileCompletion(details, preferences);
  const fingerprint = resumeFingerprint(details, preferences);
  const isStale = Boolean(resume?.sourceFingerprint && resume.sourceFingerprint !== fingerprint);

  // If saved data is somehow invalid for a later step, fall back to step 1.
  const step: WizardStep = record.currentStep > 1 && !detailsValid ? 1 : record.currentStep;

  function notify(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3000);
  }

  function scrollToTop() {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function runGeneration() {
    if (generating) return;
    setGenerating(true);
    setResumeMode("preview");
    try {
      const generated = await generateResume(details, preferences);
      api.setResume({
        ...generated,
        // Keep contact details the user typed into the resume editor.
        phone: generated.phone || resume?.phone || "",
        email: generated.email || resume?.email || "",
        sourceFingerprint: fingerprint,
      });
      notify("AI resume generated and saved.");
    } catch {
      notify("Could not generate the resume. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  /** Enter step 3, generating a resume when there is none (or it is out of date and unedited). */
  function enterResumeStep(mark: "skip" | "complete" | "jump") {
    if (mark === "skip") api.skipPreferences();
    else if (mark === "complete") api.completePreferences();
    else api.goToStep(3);
    if (!resume || (isStale && !resume.edited)) void runGeneration();
    scrollToTop();
  }

  function focusFirstInvalid() {
    const firstKey = (Object.keys(DETAIL_FIELD_IDS) as (keyof ProfessionalDetails)[]).find(
      (k) => detailErrors[k]
    );
    const el = firstKey ? document.getElementById(DETAIL_FIELD_IDS[firstKey] ?? "") : null;
    el?.focus();
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function goNextFromDetails() {
    if (!detailsValid) {
      setShowAllErrors(true);
      notify("Please complete the highlighted mandatory fields.");
      window.setTimeout(focusFirstInvalid, 0);
      return;
    }
    api.goToStep(2);
    scrollToTop();
  }

  function goNextFromPreferences() {
    if (!preferencesValid) {
      notify("Please fix the highlighted field.");
      return;
    }
    enterResumeStep("complete");
  }

  function selectStep(target: WizardStep) {
    if (target === step) return;
    if (target > 1 && !detailsValid) {
      goNextFromDetails();
      return;
    }
    if (target === 3) enterResumeStep("jump");
    else {
      api.goToStep(target);
      scrollToTop();
    }
  }

  function saveDraft() {
    const ok = api.saveDraft();
    notify(ok ? "Draft saved. You can continue anytime." : "Saved in this tab only — browser storage is full.");
  }

  function finish() {
    if (!detailsValid) {
      api.goToStep(1);
      setShowAllErrors(true);
      notify("Please complete the mandatory details first.");
      return;
    }
    if (!resume || generating) {
      notify("Generate your resume before finishing.");
      return;
    }
    api.finish();
    scrollToTop();
    onFinish?.();
  }

  return (
    <div ref={topRef} className="mx-auto max-w-[1340px] scroll-mt-24 p-4 sm:p-6">
      <Toast message={toast} />

      <div
        className={`grid grid-cols-1 items-start gap-6 ${
          step === 3 ? "" : "xl:grid-cols-[minmax(0,1fr)_340px]"
        }`}
      >
        <div className="min-w-0 rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-7">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6d5dfc] to-[#5344d8] text-xl text-white">
                👤
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#183638] sm:text-2xl">
                  My Professional Profile
                </h1>
                <p className="text-sm text-[#657d7b]">
                  Complete your profile, create an AI resume and apply for the right jobs.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-1 sm:items-end">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                  detailsValid
                    ? "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]"
                    : "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]"
                }`}
              >
                <span aria-hidden="true">●</span>
                <span>
                  Profile: {detailsValid ? "Complete" : "Incomplete"} ({completion}%)
                </span>
              </span>
              <span className="text-[11px] text-[#657d7b]" aria-live="polite">
                {api.storageError
                  ? `⚠ ${api.storageError}`
                  : api.hasSavedData
                    ? `✓ Auto-saved${record.lastDraftSavedAt ? ` · Draft ${formatSavedTime(record.lastDraftSavedAt)}` : ""}`
                    : "Changes save automatically"}
              </span>
            </div>
          </div>

          <StepIndicator
            current={step}
            isReachable={(s) => s === 1 || detailsValid}
            isDone={(s) =>
              s === 1
                ? detailsValid
                : s === 2
                  ? detailsValid && (record.preferencesSkipped || Boolean(resume) || record.currentStep === 3)
                  : record.status === "completed"
            }
            onSelect={selectStep}
          />

          <div className="mt-6 space-y-6">
            {step === 1 && (
              <ProfessionalDetailsStep
                details={details}
                errors={detailErrors}
                showAllErrors={showAllErrors}
                onPatch={api.patchDetails}
                onMessage={notify}
              />
            )}

            {step === 2 && (
              <JobPreferencesStep
                preferences={preferences}
                errors={preferenceErrors}
                onPatch={api.patchPreferences}
              />
            )}

            {step === 3 && (
              <AiResumeStep
                resume={resume}
                generating={generating}
                isStale={isStale}
                mode={resumeMode}
                onModeChange={setResumeMode}
                onGenerate={() => void runGeneration()}
                onResumeChange={(next) => api.setResume(next)}
                onMessage={notify}
              />
            )}

            {/* Footer actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-[#e5eeeb] pt-4 md:flex-row md:items-center md:justify-between">
              <div className="grid grid-cols-2 gap-2 md:flex">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      api.goToStep((step - 1) as WizardStep);
                      scrollToTop();
                    }}
                    className={`${btnSecondary} whitespace-nowrap`}
                  >
                    ← Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={saveDraft}
                  className={`${btnSecondary} whitespace-nowrap ${step === 1 ? "col-span-2" : ""}`}
                >
                  Save as Draft
                </button>
              </div>

              <div className="flex flex-col gap-2 md:flex-row">
                {step === 1 && (
                  <button type="button" onClick={goNextFromDetails} className={btnPrimary}>
                    Next: Job Preferences →
                  </button>
                )}
                {step === 2 && (
                  <>
                    <button type="button" onClick={() => enterResumeStep("skip")} className={btnSecondary}>
                      Skip for now
                    </button>
                    <button type="button" onClick={goNextFromPreferences} className={btnPrimary}>
                      ✨ Generate AI Resume &amp; Continue →
                    </button>
                  </>
                )}
                {step === 3 && (
                  <button
                    type="button"
                    onClick={finish}
                    disabled={generating || !resume}
                    className={btnPrimary}
                  >
                    ✓ Save &amp; Finish
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {step !== 3 && (
          <ResumeSidebarCard
            details={details}
            preferences={preferences}
            previewDisabled={!detailsValid}
            onPreview={() => selectStep(3)}
          />
        )}
      </div>
    </div>
  );
}
