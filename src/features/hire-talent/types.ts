/**
 * Hire Talent (employer side of Recruitment) contracts for the browser
 * mockup, following Hire Talent HLD/LLD v4.2. Identifiers are BIGINT decimal
 * strings. Canonical person facts (name, location, designation, company,
 * age decision) are NOT stored here — they stay with the profile owner.
 */

import type { ResumeData } from "@/features/find-a-job";

// ───────────── Hiring profile (Recruitment contextual details) ─────────────

export type HiringFor = "" | "COMPANY" | "INDEPENDENT";
export type CompanyMode = "" | "SELF_SERVICE" | "OFFICIAL";

export interface HiringPreferences {
  skills: string[];
  experienceLevel: string;
  qualification: string;
  preferredLocation: string;
  employmentType: string;
  workMode: string;
  budget: string;
  candidatesRequired: string;
  timeline: string;
  availability: string;
}

export interface HiringRequirements {
  hiringFor: HiringFor;
  companyMode: CompanyMode;
  /** Organization context chosen for OFFICIAL hiring. */
  organizationContextId: string;
  hiringCompanyName: string;
  projectName: string;
  lookingFor: string;
  description: string;
  preferences: HiringPreferences;
}

/** Unconfirmed edits to canonical professional facts (held only until saved to the profile). */
export interface ProfessionalDraft {
  fullName: string;
  location: string;
  designation: string;
  company: string;
  isAdultConfirmed: boolean;
  savedAt: string;
}

export interface HiringProfile {
  step: 1 | 2;
  status: "NOT_STARTED" | "DRAFT" | "COMPLETED";
  /** Working copy of the Step 1 form (auto-saved). */
  professionalDraft: ProfessionalDraft | null;
  /** Values the user confirmed with Save & Continue (pending write to the profile owner). */
  professionalConfirmed: ProfessionalDraft | null;
  requirements: HiringRequirements;
  setupSkippedAt: string | null;
  completedAt: string | null;
  updatedAt: string | null;
  lastDraftSavedAt: string | null;
}

// ───────────── Contexts and company authorization ─────────────

export type RepresentationMode = "PERSONAL" | "COMPANY_SELF_SERVICE" | "OFFICIAL";

export interface HiringContext {
  id: string;
  kind: "PERSONAL_ACCOUNT" | "ORGANIZATION";
  label: string;
  organizationName?: string;
  createdAt: string;
}

export interface ActiveSelection {
  contextId: string;
  mode: RepresentationMode;
}

export interface CompanyAuthorization {
  id: string;
  company: string;
  normalizedCompany: string;
  domain: string;
  workEmailMasked: string;
  workEmailDigest: string;
  employment: { company: string; designation: string; profileVersion: string };
  domainEvidenceVersion: number;
  status: "ACTIVE" | "REVOKED";
  revokedReason?: string;
  verifiedAt: string;
}

export interface WorkEmailChallenge {
  id: string;
  company: string;
  domain: string;
  emailDigest: string;
  emailMasked: string;
  bindingRef: string;
  employmentVersion: string;
  /** SIMULATED delivery: the code would be emailed by Module 1. */
  demoCode: string;
  issuedAt: number;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

// ───────────── Talent ─────────────

export interface CandidatePolicy {
  discoverable: boolean;
  contactConsent: boolean;
  verifiedChannel: boolean;
  blockedContextKinds: ("PERSONAL_ACCOUNT" | "ORGANIZATION")[];
  excludedCompanies: string[];
  restricted: boolean;
  deleted: boolean;
}

export interface TalentFilters {
  keyword: string;
  profession: string;
  city: string;
  skills: string[];
  minExperience: number | null;
  workMode: string;
  availability: string;
}

export interface Shortlist {
  id: string;
  name: string;
  system: boolean;
  members: { candidateId: string; addedAt: string }[];
  createdAt: string;
}

export interface TalentView {
  firstViewedAt: string;
  lastViewedAt: string;
  count: number;
}

// ───────────── Credits ─────────────

/** PROFILE_REVIEW is retired (kept so older demo history still renders). */
export type CreditAction =
  | "VIDEO_RESUME_VIEW"
  | "VIDEO_RESUME_REWATCH"
  | "PROFILE_REOPEN"
  | "PROFILE_REVIEW"
  | "DIRECT_CONTACT"
  | "APPLICATION_INTEREST"
  | "INVITATION_SEND";
export type PriceKind = "FULL_PRICE" | "REOPEN" | "FREE_REOPEN" | "STANDARD";
export type OperationState = "RESERVED" | "COMPLETED" | "FAILED" | "COMPENSATED";

export interface CreditQuote {
  action: CreditAction;
  kind: PriceKind;
  units: number;
  priceRevision: number;
  businessKey: string;
  candidateId?: string;
  explanation: string;
  anchorId?: string;
}

export interface CreditOperation {
  id: string;
  payerId: string;
  action: CreditAction;
  kind: PriceKind;
  units: number;
  businessKey: string;
  targetLabel: string;
  state: OperationState;
  priceRevision: number;
  createdAt: string;
  settledAt: string | null;
  failureReason?: string;
  reviewAnchorId?: string;
}

export interface LedgerEntry {
  id: string;
  operationId: string | null;
  units: number;
  kind: "TEST_GRANT" | "RESERVATION" | "REVERSAL";
  label: string;
  at: string;
}

export interface ReviewAnchor {
  id: string;
  candidateId: string;
  operationId: string;
  startAt: string;
  expiresAt: string;
  dayKey: string;
}

export interface PayerAccount {
  payerId: string;
  balance: number;
  journal: LedgerEntry[];
  operations: Record<string, CreditOperation>;
  operationByKey: Record<string, string>;
  anchors: Record<string, ReviewAnchor>;
  /** Records that a charge happened — never a permission. */
  entitlements: Record<string, { operationId: string; at: string }>;
}

// ───────────── Vacancies ─────────────

export type VacancyStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "PUBLISHED"
  | "REJECTED"
  | "PAUSED"
  | "RESTRICTED"
  | "CLOSED"
  | "EXPIRED";

export interface VacancyDraftFields {
  title: string;
  profession: string;
  industry: string;
  employmentType: string;
  workMode: string;
  openings: number;
  city: string;
  locality: string;
  payType: "RANGE" | "NOT_DISCLOSED";
  payMin: string;
  payMax: string;
  payPeriod: "MONTH" | "YEAR" | "HOUR" | "FIXED";
  experienceMinYears: string;
  fresherFriendly: boolean;
  qualification: string;
  description: string;
  responsibilities: string;
  skills: { label: string; mandatory: boolean }[];
}

export interface VacancyEvent {
  seq: number;
  type: string;
  from?: VacancyStatus;
  to?: VacancyStatus;
  actor: "HIRER" | "STAFF (simulated)" | "SYSTEM" | "TRUST_AND_SAFETY (simulated)";
  note?: string;
  at: string;
}

export interface HirerVacancy {
  id: string;
  contextId: string;
  representationMode: RepresentationMode;
  authorizationId: string | null;
  hirerLabel: string;
  fields: VacancyDraftFields;
  status: VacancyStatus;
  version: number;
  materialRevision: number;
  approvedRevision: number | null;
  rejectionReason: string | null;
  pauseReason: string | null;
  restriction: { reference: string; priorStatus: VacancyStatus } | null;
  publishedAt: string | null;
  expiresAt: string | null;
  views: number;
  events: VacancyEvent[];
  createdAt: string;
  updatedAt: string;
}

// ───────────── Applicants ─────────────

export type ApplicationStage = "APPLIED" | "SHORTLISTED" | "SELECTED" | "REJECTED" | "HIRED";

export interface SnapshotField {
  id: string;
  label: string;
  value: string;
}

export interface Submission {
  revision: number;
  submittedAt: string;
  fields: SnapshotField[];
  resume: ResumeData;
  snapshotHash: string;
}

export interface ApplicationEventRecord {
  seq: number;
  type: string;
  detail?: string;
  actor: string;
  at: string;
}

export interface HirerApplication {
  id: string;
  vacancyId: string;
  candidateId: string;
  state: "ACTIVE" | "WITHDRAWN";
  stage: ApplicationStage;
  version: number;
  activeRevision: number;
  submissions: Submission[];
  viewedAt: string | null;
  assignedTo: string;
  notes: { id: string; text: string; author: string; at: string }[];
  interest: { id: string; revision: number; status: "PENDING" | "ACCEPTED" | "REJECTED"; sentAt: string; respondedAt: string | null } | null;
  joining: { confirmedBy: string; confirmedAt: string } | null;
  events: ApplicationEventRecord[];
  lastActivityAt: string;
}

export interface SentInvitation {
  id: string;
  /** Invitation target, `vac:<vacancyId>` (field name kept for stored demo data). */
  opportunityId: string;
  opportunityTitle: string;
  candidateId: string;
  message: string;
  state: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  sequence: number;
  createdAt: string;
  expiresAt: string;
  respondedAt: string | null;
  operationId: string | null;
}

export interface Conversation {
  key: string;
  candidateId: string;
  title: string;
  subtitle: string;
  readOnly: boolean;
  messages: { from: "me" | "them" | "system"; text: string; at: string }[];
}

/** Everything scoped to one hiring context (isolation boundary). */
export interface ContextData {
  vacancies: Record<string, HirerVacancy>;
  applications: Record<string, HirerApplication>;
  shortlists: Record<string, Shortlist>;
  dismissedVideoResumes: Record<string, true>;
  recentTalent: Record<string, TalentView>;
  invitations: Record<string, SentInvitation>;
  conversations: Record<string, Conversation>;
  filters: TalentFilters;
  idempotency: Record<string, string>;
  directContacts: Record<string, string>;
  /** Message sent with "Interest" from the shorts unless the recruiter writes a custom one. `{name}` = candidate's first name. */
  defaultInterestMessage: string;
}

export interface DemoSettings {
  /** Shifts the Hire Talent clock (review windows, expiry) — simulation only. */
  clockOffsetMs: number;
  testPricingEnabled: boolean;
  priceRevision: number;
  secondaryContactVerified: boolean;
  failNextFinalize: boolean;
  candidatePolicy: Record<string, Partial<CandidatePolicy>>;
  domainEvidenceVersion: number;
}

export type HubTab =
  | "discover"
  | "saved"
  | "recent"
  | "connections"
  | "jobs"
  | "applicants"
  | "engagement"
  | "inbox"
  | "credits";

/** Public "Hiring" signal shown to job seekers. */
export interface HiringStatus {
  enabled: boolean;
  visibility: "public" | "private";
  updatedAt: string | null;
}

export interface HireTalentState {
  version: 1;
  accountKey: string;
  nextId: number;
  profile: HiringProfile;
  contexts: Record<string, HiringContext>;
  active: ActiveSelection | null;
  authorizations: Record<string, CompanyAuthorization>;
  challenge: WorkEmailChallenge | null;
  otpSends: number[];
  payers: Record<string, PayerAccount>;
  scoped: Record<string, ContextData>;
  demo: DemoSettings;
  lastTab: HubTab;
  hiringStatus: HiringStatus;
  /** When the one-time 100-credit welcome bonus was added (null until the first visit). */
  welcomeBonusAt: string | null;
}

export type HireErrorCode =
  | "CONTEXT_NOT_AUTHORIZED"
  | "DUAL_VERIFICATION_REQUIRED"
  | "CONSENT_REQUIRED"
  | "PRICE_REVISION_CHANGED"
  | "INSUFFICIENT_CREDITS"
  | "INTEREST_ALREADY_SENT"
  | "INVITATION_DUPLICATE"
  | "STAGE_NOT_FORWARD"
  | "JOINING_CONFIRMATION_REQUIRED"
  | "VACANCY_TRANSITION_INVALID"
  | "VERIFICATION_REQUIRED_TO_PUBLISH"
  | "CURRENT_EMPLOYMENT_REQUIRED"
  | "COMPANY_DOMAIN_UNAVAILABLE"
  | "COMPANY_EMAIL_DOMAIN_MISMATCH"
  | "OTP_INVALID"
  | "OTP_EXPIRED"
  | "OTP_ATTEMPTS_EXCEEDED"
  | "OTP_RESEND_TOO_SOON"
  | "OTP_SEND_LIMIT"
  | "COMPANY_AUTHORIZATION_INVALID"
  | "BOOST_NOT_ELIGIBLE"
  | "STALE_VERSION"
  | "STATE_CONFLICT"
  | "NOT_FOUND"
  | "PRIVACY_DENIED"
  | "PRODUCT_DISABLED"
  | "READINESS_REQUIRED";

export type ReadinessItem = "fullName" | "location" | "designation" | "age";
