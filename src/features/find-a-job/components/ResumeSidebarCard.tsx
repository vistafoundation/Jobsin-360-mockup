"use client";

import type { JobPreferences, ProfessionalDetails } from "../types";
import { initialsOf } from "../utils/format";

interface ResumeSidebarCardProps {
  details: ProfessionalDetails;
  preferences: JobPreferences;
  onPreview: () => void;
  previewDisabled: boolean;
}

/** Live "Your AI Resume" mini card — mirrors the existing Profile Updation aside. */
export function ResumeSidebarCard({
  details,
  preferences,
  onPreview,
  previewDisabled,
}: ResumeSidebarCardProps) {
  return (
    <aside className="space-y-4">
      <div className="rounded-[20px] border border-[#dce6e3] bg-white p-5 shadow-sm">
        <div className="flex items-start gap-2.5">
          <span className="text-xl" aria-hidden="true">
            ✨
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#1e3a5f]">Your AI Resume</h2>
            <p className="text-xs text-[#657d7b]">
              We will create a professional, ATS-friendly resume using your profile details.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-[#dce6e3] bg-[#fafcfb] p-4">
          <div className="flex items-center gap-3">
            {details.photoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- local data URL
              <img
                src={details.photoDataUrl}
                alt={details.fullName || "Avatar"}
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#d6ebe5] text-base font-bold text-[#103438]">
                {initialsOf(details.fullName)}
              </div>
            )}
            <div className="min-w-0">
              <div className="truncate font-bold text-[#183638]">
                {details.fullName || "Your Full Name"}
              </div>
              <div className="truncate text-xs font-medium text-[#176b5b]">
                {details.designation || "Designation / Role"}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#657d7b]">
                📍 {details.location || "Location"}
              </div>
              {details.phone && (
                <div className="truncate text-[11px] text-[#657d7b]">📞 {details.phone}</div>
              )}
              <div className="truncate text-[11px] text-[#657d7b]">
                ✉ {details.email || "you@example.com"}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3 border-t border-[#e5eeeb] pt-3">
            <div>
              <div className="text-xs font-bold text-[#1e3a5f]">Professional Summary</div>
              <p className="mt-1 line-clamp-2 text-[11px] text-[#5c726f]">
                {details.summary || "AI will write a summary from your details…"}
              </p>
            </div>

            <div>
              <div className="text-xs font-bold text-[#1e3a5f]">Skills</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {details.skills.length > 0 ? (
                  details.skills.slice(0, 6).map((s) => (
                    <span
                      key={s}
                      className="rounded bg-[#e8f5ef] px-1.5 py-0.5 text-[10px] font-semibold text-[#176b5b]"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-[#8ca09d]">No skills listed</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <div className="font-bold text-[#1e3a5f]">Experience</div>
                <div className="truncate text-[#657d7b]">
                  {details.workExperienceType === "Fresher"
                    ? "Fresher"
                    : details.totalExperience || "Not set"}
                </div>
              </div>
              <div>
                <div className="font-bold text-[#1e3a5f]">Education</div>
                <div className="truncate text-[#657d7b]">{details.qualification || "Not set"}</div>
              </div>
            </div>

            {preferences.desiredRole && (
              <div className="text-[11px]">
                <div className="font-bold text-[#1e3a5f]">Looking for</div>
                <div className="truncate text-[#657d7b]">
                  {[preferences.desiredRole, preferences.preferredLocation]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onPreview}
          disabled={previewDisabled}
          title={previewDisabled ? "Complete the mandatory details first" : undefined}
          className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#cbdad7] bg-white py-2.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span aria-hidden="true">👁</span>
          <span>Preview Resume</span>
        </button>
      </div>

      <div className="rounded-[20px] border border-[#cde6db] bg-[#f1faf5] p-4 text-xs text-[#183638]">
        <ul className="space-y-2 font-medium">
          <li className="flex items-center gap-2">
            <span className="text-[#176b5b]">✓</span>
            <span>Auto-generate a professional resume</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="text-[#176b5b]">✓</span>
            <span>Edit and customize as needed</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="text-[#176b5b]">✓</span>
            <span>Use it to apply for jobs with one click</span>
          </li>
        </ul>
      </div>
    </aside>
  );
}
