export type AuthStep =
  | "login"
  | "signup"
  | "emailentry"
  | "sessionlimit"
  | "vistaid"
  | "mobileotp"
  | "google"
  | "apple"
  | "emailauth"
  | "emailotp"
  | "recover"
  | "recoverdone"
  | "type"
  | "profile"
  | "org1"
  | "org2"
  | "org3"
  | "home"
  | "orgworkspace";

export type AuthIntent = "login" | "signup";

export type SignupAccountType = "individual" | "organization";

export type ExploreDestination = "" | "individual" | "organization";

export type CountryCode = "+91" | "+1" | "+44" | "+971";

export type PortfolioTheme = "light" | "dark";

export type DashboardPage =
  | "profile-portfolio"
  | "profile-edit"
  | "courses"
  | "jobs"
  | "hire"
  | "inbox"
  | "organization"
  | "notifications"
  | "activity"
  | "settings"
  | "support";

export interface JourneyItem {
  id: string;
  period: string;
  title: string;
  organization: string;
  description: string;
  isCurrent?: boolean;
  kind: "experience" | "education";
}

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  link?: string;
}

export interface VideoEntry {
  id: string;
  title: string;
  description: string;
  durationLabel: string;
  durationSeconds: number;
  url?: string;
  isSample?: boolean;
}

export interface ProfileData {
  fullName: string;
  location: string;
  isAdultConfirmed: boolean;
  designation: string;
  qualification: string;
  experienceType: "fresher" | "experienced";
  totalExperience: string;
  yearsOfExperienceCount: string;
  currentCompany: string;
  skills: string[];
  summary: string;
  quote: string;
  photoUrl: string;
  email: string;
  phone: string;
  website: string;
  linkedin: string;
  github: string;
  // Job Preferences
  desiredJob: string;
  preferredIndustry: string;
  preferredLocation: string;
  jobType: string;
  workMode: string;
  expectedSalary: string;
  availability: string;
  // Portfolio Dynamic Sections
  journey: JourneyItem[];
  projects: ProjectItem[];
  achievements: string[];
  // Video Resumes (1 Primary <= 3 mins, up to 2 Secondary <= 5 mins)
  primaryVideo: VideoEntry | null;
  secondaryVideos: VideoEntry[];
}

export interface OrganizationData {
  company: string;
  type: string;
  /** What the organization is, when `type` is "Other". */
  otherType?: string;
  industry: string;
  city: string;
  size: string;
  orggoals?: string[];
  role: string;
  workemail?: string;
  website?: string;
  authorized: boolean;
  about?: string;
  businessphone?: string;
  vision?: string;
  services?: string;
  businessmail?: string;
}

export interface EmailCredential {
  salt: number[];
  hash: string;
}

export interface DemoAccount {
  authkey?: string;
  name?: string;
  email?: string;
  mobile?: string;
  country?: CountryCode;
  headline?: string;
  location?: string;
  bio?: string;
  activeOrg?: number | null;
  orgs?: OrganizationData[];
  company?: string;
  type?: string;
  industry?: string;
  city?: string;
  size?: string;
  orggoals?: string[];
  role?: string;
  workemail?: string;
  website?: string;
  authorized?: boolean;
  about?: string;
  businessphone?: string;
  vision?: string;
  services?: string;
  businessmail?: string;
  onboardingPending?: boolean;
  otpOnly?: boolean;
  emailCredential?: EmailCredential;
  lastSpace?: "home" | "orgworkspace";
  previewOrganization?: boolean;
}

export interface DemoSession {
  key: string;
  expiresAt: number;
}
