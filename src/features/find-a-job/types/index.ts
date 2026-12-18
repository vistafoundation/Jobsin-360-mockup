/**
 * Types for the Find a Job → Professional Profile & AI Resume flow.
 * Kept inside the feature folder so the flow stays independent of the
 * shared `src/types` definitions.
 */

export type WizardStep = 1 | 2 | 3;

export type WorkExperienceType = "" | "Fresher" | "Experienced";

export interface ProfessionalDetails {
  fullName: string;
  location: string;
  isAdultConfirmed: boolean;
  designation: string;
  qualification: string;
  workExperienceType: WorkExperienceType;
  totalExperience: string;
  currentCompany: string;
  skills: string[];
  summary: string;
  /** Compressed JPEG data URL (resized client-side before storage). */
  photoDataUrl: string;
  /** Contact details carried over from the signed-in account. */
  email: string;
  phone: string;
}

export interface JobPreferences {
  desiredRole: string;
  preferredIndustry: string;
  preferredLocation: string;
  jobType: string;
  workMode: string;
  expectedSalary: string;
  availability: string;
}

export interface ResumeExperienceEntry {
  id: string;
  title: string;
  organization: string;
  period: string;
  bullets: string[];
}

export interface ResumeData {
  fullName: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  photoDataUrl: string;
  summary: string;
  skills: string[];
  experience: ResumeExperienceEntry[];
  education: string;
  careerObjective: string;
  generatedAt: string;
  updatedAt: string;
  /** "mock-ai" when produced by the local generator. */
  source: "mock-ai" | "ai";
  /** True once the user has manually edited the generated resume. */
  edited: boolean;
  /** Snapshot of the profile inputs used to generate this resume. */
  sourceFingerprint?: string;
}

export type ProfileStatus = "draft" | "completed";

export type ProfileVisibility = "public" | "private";

/** Job-seeking signal. Public = visible to all recruiters; private = only recruiters outside your current company. */
export interface OpenToWorkSetting {
  enabled: boolean;
  visibility: ProfileVisibility;
  updatedAt: string | null;
}

export interface ProfessionalProfileRecord {
  version: 1;
  accountKey: string;
  currentStep: WizardStep;
  status: ProfileStatus;
  details: ProfessionalDetails;
  preferences: JobPreferences;
  preferencesSkipped: boolean;
  resume: ResumeData | null;
  createdAt: string;
  updatedAt: string;
  lastDraftSavedAt: string | null;
  completedAt: string | null;
  /** Optional for records saved before this setting existed; normalized on read. */
  openToWork?: OpenToWorkSetting;
}

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** Seed values taken from the signed-in account to prefill the form. */
export interface ProfilePrefill {
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  savedProfile?: {
    savedAt: string;
    details: Partial<ProfessionalDetails>;
    preferences: Partial<JobPreferences>;
  };
}
