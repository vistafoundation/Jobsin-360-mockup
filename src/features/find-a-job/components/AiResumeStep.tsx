"use client";

import { printResumeAsPdf, downloadResumeText } from "../services/resumeExport";
import type { ResumeData } from "../types";
import { formatSavedTime } from "../utils/format";
import { ResumeDocument } from "./ResumeDocument";
import { ResumeEditor } from "./ResumeEditor";
import { btnOutline, btnSecondary, btnTeal, SectionCard } from "./ui";

interface AiResumeStepProps {
  resume: ResumeData | null;
  generating: boolean;
  isStale: boolean;
  mode: "preview" | "edit";
  onModeChange: (mode: "preview" | "edit") => void;
  onGenerate: () => void;
  onResumeChange: (resume: ResumeData) => void;
  onMessage: (message: string) => void;
}

export function AiResumeStep({
  resume,
  generating,
  isStale,
  mode,
  onModeChange,
  onGenerate,
  onResumeChange,
  onMessage,
}: AiResumeStepProps) {
  return (
    <SectionCard
      icon="✨"
      title="3. AI Resume"
      description="Your ATS-friendly resume is generated from the details you entered. Preview, edit, save and download it."
    >
      {generating ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#cbdad7] bg-[#fafcfb] px-4 py-14 text-center"
        >
          <span
            aria-hidden="true"
            className="h-9 w-9 animate-spin rounded-full border-4 border-[#d6ebe5] border-t-[#176b5b]"
          />
          <p className="text-sm font-semibold text-[#183638]">Generating your AI resume…</p>
          <p className="text-xs text-[#657d7b]">
            Writing your summary, organising skills and formatting for ATS.
          </p>
        </div>
      ) : !resume ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#cbdad7] bg-[#fafcfb] px-4 py-14 text-center">
          <span className="text-3xl" aria-hidden="true">
            📄
          </span>
          <p className="text-sm font-semibold text-[#183638]">No resume generated yet</p>
          <button type="button" onClick={onGenerate} className={btnTeal}>
            ✨ Generate AI Resume
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {isStale && (
            <div className="flex flex-col gap-2 rounded-xl border border-[#f0dfa6] bg-[#fef7dc] px-3.5 py-2.5 text-xs text-[#6c4f00] sm:flex-row sm:items-center sm:justify-between">
              <span>
                Your profile changed after this resume was generated.
                {resume.edited ? " Regenerating will replace your manual edits." : ""}
              </span>
              <button
                type="button"
                onClick={onGenerate}
                className="shrink-0 cursor-pointer rounded-lg border border-[#e3c76a] bg-white px-2.5 py-1 font-semibold hover:bg-[#fff9e8]"
              >
                ↻ Update resume
              </button>
            </div>
          )}

          {/* Resume toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Resume view"
              className="inline-flex w-full rounded-[10px] border border-[#cbdad7] bg-[#f7faf9] p-1 sm:w-auto"
            >
              {(["preview", "edit"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => onModeChange(m)}
                  className={`flex-1 cursor-pointer rounded-[8px] px-4 py-1.5 text-sm font-semibold transition sm:flex-none ${
                    mode === m ? "bg-white text-[#176b5b] shadow-sm" : "text-[#657d7b] hover:text-[#183638]"
                  }`}
                >
                  {m === "preview" ? "👁 Preview" : "✏️ Edit"}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={() => {
                  if (
                    resume.edited &&
                    !window.confirm("Regenerating will replace your manual edits. Continue?")
                  ) {
                    return;
                  }
                  onGenerate();
                }}
                className={`${btnSecondary} px-3.5 py-2`}
              >
                ↻ Regenerate
              </button>
              <button
                type="button"
                onClick={() => {
                  printResumeAsPdf(resume);
                  onMessage("Choose “Save as PDF” in the print dialog.");
                }}
                className={`${btnOutline} px-3.5 py-2`}
              >
                ⬇ PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadResumeText(resume);
                  onMessage("Resume downloaded as .txt");
                }}
                className={`${btnOutline} px-3.5 py-2`}
              >
                ⬇ TXT
              </button>
            </div>
          </div>

          {mode === "preview" ? (
            <ResumeDocument resume={resume} />
          ) : (
            <ResumeEditor resume={resume} onChange={onResumeChange} />
          )}

          <p className="text-[11px] text-[#657d7b]">
            Generated {formatSavedTime(resume.generatedAt)}
            {resume.edited ? ` · Edited ${formatSavedTime(resume.updatedAt)}` : ""} · Local AI
            generator (works offline)
          </p>
        </div>
      )}
    </SectionCard>
  );
}
