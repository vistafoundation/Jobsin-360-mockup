"use client";

import { useState } from "react";
import type { ProfessionalProfileApi } from "../hooks/useProfessionalProfile";
import type { WizardStep } from "../types";
import { downloadResumeText, printResumeAsPdf } from "../services/resumeExport";
import { formatSavedTime } from "../utils/format";
import { ResumeDocument } from "./ResumeDocument";
import { btnOutline, btnPrimary, btnSecondary, Toast } from "./ui";

/** Shown in Find a Job once the profile flow is finished. */
export function ProfileReadyView({
  api,
  onEdit,
  embedded = false,
}: {
  api: ProfessionalProfileApi;
  /** Opens the profile flow at a step; defaults to reopening it in place. */
  onEdit?: (step: WizardStep) => void;
  /** Rendered inside the Find a Job hub (no outer page padding). */
  embedded?: boolean;
}) {
  const { record } = api;
  const edit = onEdit ?? api.reopen;
  const { details, preferences, resume } = record;
  const [toast, setToast] = useState("");

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }

  const prefRows = [
    ["Looking for", preferences.desiredRole],
    ["Industry", preferences.preferredIndustry],
    ["Location", preferences.preferredLocation],
    ["Job type", preferences.jobType],
    ["Work mode", preferences.workMode],
    ["Expected salary", preferences.expectedSalary && `₹ ${preferences.expectedSalary.replace(/^₹\s*/, "")}`],
    ["Availability", preferences.availability],
  ].filter(([, v]) => Boolean(v)) as [string, string][];

  return (
    <div className={embedded ? "" : "mx-auto max-w-[1340px] p-4 sm:p-6"}>
      <Toast message={toast} />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e5eeeb] pb-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#176b5b] text-xl text-white">
                ✓
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#176b5b]">
                  Find a Job
                </div>
                <h1 className="text-xl font-bold tracking-tight text-[#183638] sm:text-2xl">
                  Your job profile is ready
                </h1>
                <p className="text-sm text-[#657d7b]">
                  Saved {formatSavedTime(record.completedAt)} · Your AI resume will be used when you
                  apply for jobs.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe3d5] bg-[#e8f5ef] px-3 py-1 text-xs font-bold text-[#176b5b]">
              <span aria-hidden="true">●</span> Profile: Complete
            </span>
          </div>

          <div className="mt-5">
            {resume ? (
              <ResumeDocument resume={resume} />
            ) : (
              <p className="text-sm text-[#657d7b]">No resume saved yet.</p>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-2 border-t border-[#e5eeeb] pt-4 sm:flex-row sm:flex-wrap sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => edit(1)} className={btnSecondary}>
                ✏️ Edit Profile
              </button>
              <button type="button" onClick={() => edit(2)} className={btnSecondary}>
                🎯 Edit Preferences
              </button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {resume && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      printResumeAsPdf(resume);
                      notify("Choose “Save as PDF” in the print dialog.");
                    }}
                    className={btnOutline}
                  >
                    ⬇ Download PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadResumeText(resume);
                      notify("Resume downloaded as .txt");
                    }}
                    className={btnOutline}
                  >
                    ⬇ TXT
                  </button>
                </>
              )}
              <button type="button" onClick={() => edit(3)} className={btnPrimary}>
                ✨ Edit AI Resume
              </button>
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-[#1e3a5f]">Job Preferences</h2>
            {record.preferencesSkipped && prefRows.length === 0 ? (
              <p className="mt-2 text-xs text-[#657d7b]">
                Skipped. Add preferences to get better job matches.
              </p>
            ) : prefRows.length === 0 ? (
              <p className="mt-2 text-xs text-[#657d7b]">No preferences added.</p>
            ) : (
              <dl className="mt-3 space-y-2 text-xs">
                {prefRows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="font-semibold text-[#657d7b]">{label}</dt>
                    <dd className="text-right font-semibold text-[#183638]">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <button
              type="button"
              onClick={() => edit(2)}
              className="mt-4 w-full cursor-pointer rounded-xl border border-[#cbdad7] bg-white py-2 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
            >
              {prefRows.length ? "Update preferences" : "Add preferences"}
            </button>
          </div>

          <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 text-xs shadow-sm">
            <div className="font-bold text-[#1e3a5f]">Profile snapshot</div>
            <ul className="mt-2 space-y-1 text-[#38504d]">
              <li>👤 {details.fullName}</li>
              <li>💼 {details.designation}</li>
              <li>🎓 {details.qualification}</li>
              <li>
                ⏱ {details.workExperienceType === "Fresher" ? "Fresher" : details.totalExperience}
              </li>
              <li>📍 {details.location}</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "Start over? This permanently deletes your saved profile and resume from this browser."
                  )
                ) {
                  api.reset();
                }
              }}
              className="mt-4 cursor-pointer text-[11px] font-semibold text-[#a52b2b] hover:underline"
            >
              Start over (clear saved profile)
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
