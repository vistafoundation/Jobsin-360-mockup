/** Option lists for the Hire Talent forms (mock data). Shared lists are imported read-only from Find a Job. */

export {
  DESIGNATION_SUGGESTIONS,
  QUALIFICATIONS,
  SKILL_SUGGESTIONS,
  INDUSTRIES,
  PREFERRED_LOCATIONS,
  JOB_TYPES,
  AVAILABILITY_OPTIONS,
} from "@/features/find-a-job/data/options";

export const HIRER_DESIGNATIONS = [
  "Founder",
  "Co-founder",
  "Director",
  "Manager",
  "HR Manager",
  "HR Executive",
  "Talent Acquisition Specialist",
  "Recruiter",
  "Team Lead",
  "Principal",
  "Head of Department",
  "Freelancer",
  "Consultant",
  "Self-employed",
];

export const HIRING_EXPERIENCE_LEVELS = [
  "Fresher (0 years)",
  "0–2 years",
  "2–5 years",
  "5–10 years",
  "10+ years",
];

/** Minimum years implied by each experience level (used as a search filter). */
export const EXPERIENCE_LEVEL_MIN: Record<string, number> = {
  "Fresher (0 years)": 0,
  "0–2 years": 0,
  "2–5 years": 2,
  "5–10 years": 5,
  "10+ years": 10,
};

export const HIRING_WORK_MODES = ["Onsite", "Remote", "Hybrid"];

export const HIRING_TIMELINES = [
  "Immediately",
  "Within 2 weeks",
  "Within a month",
  "Within 3 months",
  "Just exploring",
];

export const CANDIDATE_AVAILABILITY = [
  "Immediate joiner",
  "Within 15 days",
  "Within 30 days",
  "Within 60 days",
  "Flexible",
];

export const VACANCY_REJECTION_REASONS = [
  "MISLEADING_INFORMATION — title or description is unclear or misleading",
  "PROHIBITED_CONTENT — asks candidates for fees or payment",
  "DISCRIMINATORY — contains discriminatory requirements",
  "INCOMPLETE — key details such as pay or location are missing",
];

export const LIMITS = {
  fullName: 60,
  location: 80,
  designation: 60,
  company: 80,
  projectName: 80,
  lookingFor: 60,
  description: 500,
  budget: 60,
  vacancyTitle: 80,
  vacancyDescription: 2000,
  note: 500,
  message: 500,
};
