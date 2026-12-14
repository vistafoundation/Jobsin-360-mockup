export type PortfolioTheme = "dark" | "light";

export type PortfolioTemplate = "lukas" | "roberth" | "classic" | "seb";

export type ResumeTemplate =
  | "classic"
  | "modern"
  | "executive"
  | "minimal"
  | "creative";

export type PortfolioAddon =
  | "default"
  | "teacher"
  | "digital-marketing"
  | "animation"
  | "hr";

export type DashboardSection =
  | "my-profile"
  | "update-profile"
  | "my-courses"
  | "find-a-job"
  | "hire-talent"
  | "my-inbox"
  | "my-organization"
  | "notifications"
  | "my-activity"
  | "help-support"
  | "settings";

export interface JourneyItem {
  id: string;
  period: string;
  title: string;
  organization: string;
  description: string;
  active?: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
  link?: string;
}

export interface TestimonialItem {
  id: string;
  author: string;
  role: string;
  quote: string;
}

export interface VideoEntry {
  id: string;
  slot: "primary" | "secondary1" | "secondary2";
  title: string;
  caption: string;
  durationSeconds: number;
  maxDurationSeconds: number;
  isSample: boolean;
  objectUrl?: string;
  fileName?: string;
}

export interface ProfileData {
  // 1. Professional Details
  fullName: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  location: string;
  isAdultConfirmed: boolean;
  designation: string;
  qualification: string;
  workExperienceType: "Fresher" | "Experienced" | "";
  totalExperience: string;
  yearsCount: number;
  currentCompany: string;
  skills: string[];
  summary: string;
  photoDataUrl: string;

  // Contact & Socials
  email: string;
  phone: string;
  website: string;
  github: string;
  linkedin: string;

  // 2. Job Preferences
  desiredRole: string;
  preferredIndustry: string;
  preferredLocation: string;
  jobType: string;
  workMode: string;
  expectedSalary: string;
  availability: string;

  // 3. Portfolio Sections (lukasbreuer.de template)
  aboutExtended: string;
  journey: JourneyItem[];
  companies: string[];
  projects: ProjectItem[];
  achievements: string[];
  testimonials: TestimonialItem[];

  // 4. Video Resumes (1 Primary max 3m + 2 Secondary max 5m)
  primaryVideo: VideoEntry | null;
  secondaryVideos: [VideoEntry | null, VideoEntry | null];
}
