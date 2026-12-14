/**
 * Candidate-side Recruitment contracts (Find a Job HLD/LLD v4.2), mirrored
 * for the browser mockup. Identifiers are BIGINT decimal strings, as in the
 * real API. Field names follow the shared DDL where practical.
 */

import type { ResumeData } from "../types";

export type WorkMode = "ONSITE" | "HYBRID" | "REMOTE";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP" | "FREELANCE";
export type RepresentationMode = "PERSONAL" | "COMPANY_SELF_SERVICE" | "OFFICIAL";
export type VacancyStatus =
  | "PUBLISHED"
  | "PAUSED"
  | "RESTRICTED"
  | "CLOSED"
  | "EXPIRED";
export type CompensationPeriod = "MONTH" | "YEAR" | "HOUR" | "FIXED";

export interface TaxonomyTerm {
  code: string;
  label: string;
  aliases?: string[];
}

export interface VacancySkill {
  label: string;
  mandatory: boolean;
}

export interface Vacancy {
  id: string;
  contextId: string;
  hirerName: string;
  representationMode: RepresentationMode;
  title: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  professionCode: string;
  industryCode: string;
  cityCode: string;
  locality?: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceMinYears: number | null;
  fresherFriendly: boolean;
  compensationMin?: number;
  compensationMax?: number;
  compensationPeriod?: CompensationPeriod;
  skills: VacancySkill[];
  openings: number;
  status: VacancyStatus;
  materialRevision: number;
  publishedAt: string;
  expiresAt: string;
}

/** Explicit, allowlisted discovery filters (RE-08). */
export interface SearchFilters {
  keyword: string;
  cityCode: string;
  professionCode: string;
  industryCode: string;
  workModes: WorkMode[];
  employmentTypes: EmploymentType[];
  experience: "" | "FRESHER" | "0-2" | "2-5" | "5+";
  minMonthlySalary: number | null;
  postedWithinDays: number | null;
}

export type SortOrder = "RELEVANCE" | "NEWEST";

export interface SavedSearch {
  id: string;
  name: string;
  filters: SearchFilters;
  createdAt: string;
}

/** career.job_feedback — Save, Hide and Not interested are independent. */
export interface JobFeedback {
  saved: boolean;
  savedAt: string | null;
  hidden: boolean;
  hiddenAt: string | null;
  hiddenMaterialRevision: number | null;
  notInterestedReason: string | null;
  notInterestedAt: string | null;
  notInterestedMaterialRevision: number | null;
}

/** career.candidate_job_views — candidate-private history. */
export interface JobView {
  firstViewedAt: string;
  lastViewedAt: string;
  openCount: number;
  source: string;
}

export type ApplicationState = "ACTIVE" | "WITHDRAWN";
export type ApplicationStage = "APPLIED" | "SHORTLISTED" | "SELECTED" | "REJECTED" | "HIRED";

export interface SharedField {
  id: string;
  label: string;
  value: string;
  locked: boolean;
}

/** recruitment.application_submissions — immutable once written. */
export interface ApplicationSubmission {
  revision: number;
  submittedAt: string;
  selectedFieldIds: string[];
  fields: SharedField[];
  resume: ResumeData | null;
  consentPolicyVersion: number;
  consentEvidence: { previewDigest: string; confirmedAt: string; statement: string };
  profileVersions: { profileUpdatedAt: string; resumeRevision: string | null };
  snapshotHash: string;
  recipient: { kind: "PERSONAL_HIRER" | "ORGANIZATION"; name: string };
}

export interface ApplicationEvent {
  sequence: number;
  type: string;
  fromValue?: string;
  toValue?: string;
  actorKind: "CANDIDATE" | "HIRER" | "SYSTEM";
  occurredAt: string;
  meaningful: boolean;
}

export interface ApplicationInterest {
  id: string;
  submissionRevision: number;
  version: number;
  initiatorName: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  sentAt: string;
  respondedAt: string | null;
}

export interface Application {
  id: string;
  vacancyId: string;
  /** Vacancy facts at first submission, for history once a vacancy closes. */
  vacancySummary: { title: string; hirerName: string; cityLabel: string; representationMode: RepresentationMode };
  state: ApplicationState;
  stage: ApplicationStage;
  withdrawReason: "CANDIDATE" | null;
  submissionCount: number;
  version: number;
  viewedAt: string | null;
  joiningConfirmedAt: string | null;
  lastActivityAt: string;
  firstSubmittedAt: string;
  submissions: ApplicationSubmission[];
  events: ApplicationEvent[];
  interest: ApplicationInterest | null;
}

export type InvitationState = "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";

export interface RecruiterInvitation {
  id: string;
  opportunityTitle: string;
  hirerName: string;
  representationMode: RepresentationMode;
  message: string;
  cityLabel: string;
  state: InvitationState;
  createdAt: string;
  expiresAt: string;
  respondedAt: string | null;
  /** Candidate-private; never shown to hirers. */
  declineReasonPrivate: string | null;
}

export type ReportStatus = "RECEIVED" | "UNDER_REVIEW" | "RESOLVED";

export interface JobReport {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  reason: string;
  details: string;
  evidence: string[];
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  from: "me" | "them" | "system";
  text: string;
  at: string;
}

/** Simulated stand-in for an M17 conversation context. */
export interface Conversation {
  key: string;
  title: string;
  subtitle: string;
  readOnly: boolean;
  messages: ConversationMessage[];
}

export interface SharingPreference {
  version: number;
  optionalFieldIds: string[];
}

export type FindJobTab =
  | "discover"
  | "saved"
  | "recent"
  | "applications"
  | "responses"
  | "hidden"
  | "profile";

/** Everything Find a Job stores for one candidate (Recruitment/Career side only). */
export interface CareerState {
  version: 1;
  accountKey: string;
  nextId: number;
  feedGeneration: number;
  lastSeenFeedGeneration: number;
  feedback: Record<string, JobFeedback>;
  views: Record<string, JobView>;
  applications: Record<string, Application>;
  invitations: Record<string, RecruiterInvitation>;
  reports: Record<string, JobReport>;
  conversations: Record<string, Conversation>;
  searchFilters: SearchFilters;
  sortOrder: SortOrder;
  savedSearches: SavedSearch[];
  sharingPreference: SharingPreference;
  applyLog: string[];
  idempotency: Record<string, { fingerprint: string; applicationId: string }>;
  lastTab: FindJobTab;
}

/** Signed, expiring sharing preview (LLD §5.6), simulated client-side. */
export interface SharingPreview {
  previewRef: string;
  vacancyId: string;
  expiresAt: number;
  consentPolicyVersion: number;
  resumeRevision: string | null;
  recipient: { kind: "PERSONAL_HIRER" | "ORGANIZATION"; name: string };
  lockedFields: SharedField[];
  optionalFields: (SharedField & { available: boolean })[];
  /** Initial ticks: saved default, else location/profession/experience; never email or mobile. */
  defaultSelectedIds: string[];
  digest: string;
}

export type MissingItem =
  | "fullName"
  | "location"
  | "designation"
  | "qualification"
  | "workExperienceType"
  | "skills"
  | "age"
  | "textResume";

export interface PreflightResult {
  ready: boolean;
  missing: MissingItem[];
  error?: RecruitmentErrorCode;
}

export type RecruitmentErrorCode =
  | "APPLY_NOT_READY"
  | "VACANCY_NOT_ACCEPTING"
  | "ALREADY_APPLIED"
  | "SHARING_SELECTION_STALE"
  | "AGE_ELIGIBILITY_REQUIRED"
  | "INVITATION_EXPIRED"
  | "STALE_VERSION"
  | "STATE_CONFLICT"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "PRODUCT_DISABLED";

/** Return reference preserving the vacancy and filters across profile completion. */
export interface ReturnRef {
  accountKey: string;
  vacancyId: string;
  filtersHash: string;
  expiresAt: number;
}
