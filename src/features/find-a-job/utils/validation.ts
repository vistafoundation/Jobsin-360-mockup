import { LIMITS } from "../data/options";
import type { FieldErrors, JobPreferences, ProfessionalDetails } from "../types";

const NAME_PATTERN = /^[\p{L}][\p{L}\p{M}' .-]*$/u;
const PIN_PATTERN = /^\d{6}$/;

export function validateProfessionalDetails(
  details: ProfessionalDetails
): FieldErrors<ProfessionalDetails> {
  const errors: FieldErrors<ProfessionalDetails> = {};
  const name = details.fullName.trim();
  const location = details.location.trim();

  if (!name) {
    errors.fullName = "Full name is required.";
  } else if (name.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  } else if (!NAME_PATTERN.test(name)) {
    errors.fullName = "Use letters, spaces, dots, hyphens or apostrophes only.";
  }

  if (!location) {
    errors.location = "PIN code or location is required.";
  } else if (/^\d+$/.test(location) && !PIN_PATTERN.test(location)) {
    errors.location = "Enter a valid 6-digit PIN code.";
  } else if (location.length < 2) {
    errors.location = "Enter a valid location.";
  }

  if (!details.isAdultConfirmed) {
    errors.isAdultConfirmed = "Please confirm that you are 18 years of age or older.";
  }

  if (!details.designation.trim()) {
    errors.designation = "Tell us what you currently do.";
  }

  if (!details.qualification) {
    errors.qualification = "Select your highest qualification.";
  }

  if (!details.workExperienceType) {
    errors.workExperienceType = "Select Fresher or Experienced.";
  } else if (details.workExperienceType === "Experienced" && !details.totalExperience) {
    errors.totalExperience = "Select your total experience.";
  }

  if (details.skills.length === 0) {
    errors.skills = "Add at least one key skill.";
  }

  if (details.summary.length > LIMITS.summary) {
    errors.summary = `Keep the summary within ${LIMITS.summary} characters.`;
  }

  return errors;
}

export function validateJobPreferences(
  preferences: JobPreferences
): FieldErrors<JobPreferences> {
  const errors: FieldErrors<JobPreferences> = {};
  const salary = preferences.expectedSalary.trim();
  if (salary && !/\d/.test(salary)) {
    errors.expectedSalary = "Include an amount, e.g. ₹30,000 per month.";
  }
  return errors;
}

/** Returns an error message, or null when the skill can be added. */
export function validateNewSkill(skill: string, existing: string[]): string | null {
  const value = skill.trim();
  if (!value) return "Type a skill first.";
  if (value.length > LIMITS.skill) return `Skills can be up to ${LIMITS.skill} characters.`;
  if (existing.length >= LIMITS.maxSkills) return `You can add up to ${LIMITS.maxSkills} skills.`;
  if (existing.some((s) => s.toLowerCase() === value.toLowerCase())) {
    return "This skill is already added.";
  }
  return null;
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

/** Completion across mandatory + optional profile fields (0–100). */
export function profileCompletion(
  details: ProfessionalDetails,
  preferences: JobPreferences
): number {
  const checks = [
    Boolean(details.fullName.trim()),
    Boolean(details.location.trim()),
    details.isAdultConfirmed,
    Boolean(details.designation.trim()),
    Boolean(details.qualification),
    Boolean(details.workExperienceType),
    details.workExperienceType === "Fresher" || Boolean(details.totalExperience),
    details.skills.length > 0,
    Boolean(details.summary.trim()),
    Boolean(details.photoDataUrl),
    Boolean(preferences.desiredRole.trim()),
    Boolean(preferences.preferredLocation.trim()),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
