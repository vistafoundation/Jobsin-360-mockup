"use client";

import { btnOutline, btnPrimary, btnSecondary } from "../../components/ui";
import type { ProfessionalProfileRecord, WizardStep } from "../../types";
import { profileCompletion } from "../../utils/validation";
import { checkApplyReadiness, MISSING_ITEM_COPY } from "../services/profilePort";
import type { MissingItem } from "../types";
import { CompletionRing } from "./parts";

const ORDER: MissingItem[] = ["fullName", "location", "designation", "qualification", "workExperienceType", "skills", "age", "textResume"];

export function ProfileStatusCard({
  record,
  onEdit,
  onViewProfile,
}: {
  record: ProfessionalProfileRecord;
  onEdit: (step: WizardStep) => void;
  onViewProfile: () => void;
}) {
  const percent = profileCompletion(record.details, record.preferences);
  const missing = checkApplyReadiness(record);
  const ready = missing.length === 0;
  const neverStarted = !record.completedAt && !record.details.designation && record.details.skills.length === 0;
  const inProgress = record.status === "draft" && !record.completedAt && !neverStarted;

  return (
    <section
      aria-labelledby="fj-profile-status"
      className={`rounded-[20px] border p-4 shadow-sm sm:p-5 ${ready ? "border-[#bfe3d5] bg-white" : "border-[#bcd3f5] bg-[#f7faff]"}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <CompletionRing percent={percent} />
          <div className="min-w-0">
            <h2 id="fj-profile-status" className="text-base font-bold text-[#183638]">
              {ready ? "Ready to apply ✓" : neverStarted ? "Complete your profile" : "Almost ready to apply"}
            </h2>
            <p className="text-sm text-[#657d7b]">
              {ready
                ? "Your details and Text Resume are confirmed. You choose what to share on each application."
                : `You can browse, search and save jobs now. ${missing.length} item${missing.length === 1 ? "" : "s"} needed before you apply.`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:ml-auto md:justify-end">
          {neverStarted ? (
            <button type="button" className={btnPrimary} onClick={() => onEdit(1)}>
              Complete profile →
            </button>
          ) : inProgress ? (
            <button type="button" className={btnPrimary} onClick={() => onEdit(record.currentStep)}>
              Continue profile (Step {record.currentStep} of 3) →
            </button>
          ) : (
            <>
              <button type="button" className={btnSecondary} onClick={() => onEdit(1)}>
                Edit details
              </button>
              <button type="button" className={btnSecondary} onClick={() => onEdit(2)}>
                Edit preferences
              </button>
              <button type="button" className={btnOutline} onClick={() => onEdit(3)}>
                Edit Text Resume
              </button>
            </>
          )}
          {record.completedAt && (
            <button type="button" className="cursor-pointer px-2 text-xs font-bold text-[#176b5b] underline" onClick={onViewProfile}>
              View profile
            </button>
          )}
        </div>
      </div>
      {!ready && (
        <ul className="mt-4 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2 lg:grid-cols-4" aria-label="Needed to apply">
          {ORDER.map((item) => {
            const ok = !missing.includes(item);
            return (
              <li key={item} className={`flex items-center gap-1.5 ${ok ? "text-[#176b5b]" : "text-[#b42332]"}`}>
                <span aria-hidden="true">{ok ? "✓" : "○"}</span>
                <span>
                  {MISSING_ITEM_COPY[item].label}
                  <span className="sr-only">{ok ? " — done" : " — needed"}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
