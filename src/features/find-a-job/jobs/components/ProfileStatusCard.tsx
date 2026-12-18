"use client";

import { btnOutline, btnPrimary, btnSecondary } from "../../components/ui";
import type { ProfessionalProfileRecord, WizardStep } from "../../types";
import { profileCompletion } from "../../utils/validation";
import { checkApplyReadiness, MISSING_ITEM_COPY } from "../services/profilePort";
import type { MissingItem } from "../types";
import { CompletionRing } from "./parts";

const ORDER: MissingItem[] = ["fullName", "location", "designation", "qualification", "workExperienceType", "skills", "age", "textResume"];

/** What the candidate entered for each item, shown as a preview once it is filled. */
function previewValue(item: MissingItem, record: ProfessionalProfileRecord): string {
  const d = record.details;
  switch (item) {
    case "fullName":
      return d.fullName;
    case "location":
      return d.location;
    case "designation":
      return d.currentCompany ? `${d.designation} · ${d.currentCompany}` : d.designation;
    case "qualification":
      return d.qualification;
    case "workExperienceType":
      return d.workExperienceType === "Experienced" && d.totalExperience
        ? `Experienced · ${d.totalExperience}`
        : d.workExperienceType;
    case "skills":
      return d.skills.length > 3 ? `${d.skills.slice(0, 3).join(", ")} +${d.skills.length - 3}` : d.skills.join(", ");
    case "age":
      return d.isAdultConfirmed ? "Confirmed 18+" : "";
    case "textResume":
      return record.resume?.headline || (record.resume ? "Confirmed" : "");
  }
}

/** Shorter labels for this card's tiles. */
const TILE_LABEL: Partial<Record<MissingItem, string>> = { textResume: "Resume" };

const STEP_FOR: Record<MissingItem, WizardStep> = {
  fullName: 1,
  location: 1,
  designation: 1,
  qualification: 1,
  workExperienceType: 1,
  skills: 1,
  age: 1,
  textResume: 3,
};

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
          <CompletionRing percent={percent} size={128} />
          <div className="min-w-0">
            <h2 id="fj-profile-status" className="text-lg font-bold text-[#183638]">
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
        <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Needed to apply">
          {ORDER.map((item) => {
            const ok = !missing.includes(item);
            const value = previewValue(item, record);
            const copy = { ...MISSING_ITEM_COPY[item], label: TILE_LABEL[item] ?? MISSING_ITEM_COPY[item].label };
            return (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onEdit(STEP_FOR[item])}
                  title={ok ? `Edit ${copy.label.toLowerCase()}` : copy.benefit}
                  className={`group flex h-full w-full cursor-pointer items-center gap-3 rounded-xl border bg-white px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    ok
                      ? "border-[#cfe6dc] hover:border-[#176b5b] hover:shadow-sm focus-visible:outline-[#176b5b]"
                      : "border-[#dbe4f3] hover:-translate-y-px hover:border-[#2563eb] hover:shadow-[0_6px_16px_-8px_rgba(37,99,235,0.35)] focus-visible:outline-[#2563eb]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                      ok
                        ? "bg-[#e8f5ef] text-[#176b5b]"
                        : "bg-[#eef4ff] text-[#2563eb] group-hover:bg-[#2563eb] group-hover:text-white"
                    }`}
                  >
                    {ok ? "✓" : "+"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold tracking-wide text-[#657d7b] uppercase">{copy.label}</span>
                    {ok ? (
                      <span className="block truncate text-base font-bold text-[#183638]">{value || "Added"}</span>
                    ) : (
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-[#8093a0]">{copy.benefit}</span>
                    )}
                    <span className="sr-only">{ok ? " — done" : " — needed"}</span>
                  </span>
                  {!ok && (
                    <span
                      aria-hidden="true"
                      className="shrink-0 rounded-full border border-[#c7d8f5] px-3 py-1 text-xs font-semibold text-[#2563eb] transition group-hover:border-[#2563eb] group-hover:bg-[#2563eb] group-hover:text-white"
                    >
                      Add
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
