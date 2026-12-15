/**
 * Adapter for the canonical profile owners (M2 Profile, M12 age decision).
 *
 * In this mockup the canonical facts live in the professional profile store
 * built in the 3-step flow. Find a Job only READS them through this port and
 * writes shared edits back through the same store, so there is never a second
 * copy of profile data. Replace with M2 `ProfileProjectionPort`,
 * `ProfileReadinessPort` and `ProfileWritePort` calls when the backend exists.
 */

import { validateProfessionalDetails } from "../../utils/validation";
import type { ProfessionalProfileRecord } from "../../types";
import type { MissingItem } from "../types";

/** "Confirmed current Text Resume": finished with Save & Finish and not edited since. */
export function confirmedResumeRevision(record: ProfessionalProfileRecord): string | null {
  const { resume, completedAt } = record;
  if (!resume || !completedAt) return null;
  return new Date(resume.updatedAt).getTime() <= new Date(completedAt).getTime() + 1000
    ? resume.updatedAt
    : null;
}

/** M2 ProfileReadinessPort.check(actor, 'APPLY_JOB') + M12 age decision (RE-01). */
export function checkApplyReadiness(record: ProfessionalProfileRecord): MissingItem[] {
  const errors = validateProfessionalDetails(record.details);
  const missing: MissingItem[] = [];
  if (errors.fullName) missing.push("fullName");
  if (errors.location) missing.push("location");
  if (errors.designation) missing.push("designation");
  if (errors.qualification) missing.push("qualification");
  if (errors.workExperienceType || errors.totalExperience) missing.push("workExperienceType");
  if (errors.skills) missing.push("skills");
  if (errors.isAdultConfirmed) missing.push("age");
  if (!confirmedResumeRevision(record)) missing.push("textResume");
  return missing;
}

export const MISSING_ITEM_COPY: Record<MissingItem, { label: string; benefit: string }> = {
  fullName: { label: "Full name", benefit: "Hirers need to know who is applying." },
  location: { label: "PIN code or location", benefit: "Helps hirers check commute and match nearby roles." },
  designation: { label: "Current profession / role", benefit: "Shows hirers what you do today." },
  qualification: { label: "Highest qualification", benefit: "Choose “No formal qualification” if that applies." },
  workExperienceType: { label: "Fresher or experienced", benefit: "Freshers are welcome — just tell hirers which applies." },
  skills: { label: "Key skills", benefit: "Skills are how hirers shortlist candidates." },
  age: { label: "Age confirmation (18+)", benefit: "Only adults can apply for jobs on JOBSIN-360." },
  textResume: { label: "Confirmed Text Resume", benefit: "Your AI Text Resume is shared with the hirer. No video is needed." },
};

/** Candidate-safe projection used for the sharing preview. */
export function profileProjection(record: ProfessionalProfileRecord) {
  const d = record.details;
  return {
    fullName: d.fullName.trim(),
    location: d.location.trim(),
    designation: d.designation.trim(),
    qualification: d.qualification,
    experience:
      d.workExperienceType === "Fresher"
        ? "Fresher"
        : d.workExperienceType === "Experienced"
          ? `Experienced${d.totalExperience ? ` · ${d.totalExperience}` : ""}`
          : "",
    currentCompany: d.currentCompany.trim(),
    skills: d.skills.join(", "),
    email: (record.resume?.email || d.email).trim(),
    phone: (record.resume?.phone || d.phone).trim(),
    photo: d.photoDataUrl ? "Profile photo" : "",
  };
}
