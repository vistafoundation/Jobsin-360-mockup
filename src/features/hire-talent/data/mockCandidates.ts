/**
 * MOCK talent pool — stands in for the Recruitment `talent_search_cards`
 * selector plus M2 profile projections and M12 privacy decisions.
 * All people below are fictional sample data.
 *
 * Profiles that users finish in Find a Job are NOT listed here: they carry no
 * M12 discoverability decision (default OFF), and a user may never see their
 * own candidate record in a hiring context.
 */

import {
  buildResume,
  EMPTY_DETAILS,
  EMPTY_PREFERENCES,
  type JobPreferences,
  type ProfessionalDetails,
  type ResumeData,
} from "@/features/find-a-job";
import type { PortfolioTemplate, ResumeTemplate } from "@/types/profile";
import type { CandidatePolicy } from "../types";

export interface CandidateVideo {
  src: string;
  title: string;
}

/** Extra sample clips for a few candidates, so the shorts can show more than one video. */
const EXTRA_VIDEOS: Record<string, CandidateVideo[]> = {
  "9100001": [
    { src: "/videos/teaching-demo.mp4", title: "Teaching demo" },
    { src: "/videos/case-study.mp4", title: "Case study" },
  ],
  "9100005": [{ src: "/videos/primary-intro.mp4", title: "A day at work" }],
  "9100007": [
    { src: "/videos/case-study.mp4", title: "Project walkthrough" },
    { src: "/videos/primary-intro.mp4", title: "Why I'm a fit" },
  ],
};

export interface TalentCandidate {
  id: string;
  /** Owner account — used for the self-action guard. */
  accountKey: string;
  details: ProfessionalDetails;
  preferences: JobPreferences;
  resume: ResumeData;
  /** Layouts the candidate chose to share with recruiters. */
  sharedPresentation?: { portfolio?: PortfolioTemplate; resume?: ResumeTemplate };
  professionCode: string;
  cityCode: string;
  years: number;
  hasVideo: boolean;
  videoResume?: { src: string; sample: boolean };
  /** All of the candidate's short videos, played in order like a story. The first is always the video resume. */
  videos: CandidateVideo[];
  languages: string[];
  lastActiveDays: number;
  /** Contact details — revealed only through an authorized direct-contact projection. */
  contact: { email: string; phone: string };
  policy: CandidatePolicy;
}

const OPEN: CandidatePolicy = {
  discoverable: true,
  contactConsent: true,
  verifiedChannel: true,
  blockedContextKinds: [],
  excludedCompanies: [],
  restricted: false,
  deleted: false,
};

const sharedPresentations: Record<string, NonNullable<TalentCandidate["sharedPresentation"]>> = {
  "9100001": { portfolio: "classic", resume: "modern" },
  "9100002": { portfolio: "roberth", resume: "classic" },
  "9100003": { portfolio: "seb", resume: "creative" },
  "9100012": { portfolio: "classic", resume: "minimal" },
};

function mock(
  id: string,
  facets: { profession: string; city: string; years: number; video?: boolean; languages?: string[]; active?: number },
  details: Partial<ProfessionalDetails>,
  preferences: Partial<JobPreferences>,
  contact: { email: string; phone: string },
  policy: Partial<CandidatePolicy> = {}
): TalentCandidate {
  const d: ProfessionalDetails = { ...EMPTY_DETAILS, isAdultConfirmed: true, ...details, email: "", phone: "" };
  const p: JobPreferences = { ...EMPTY_PREFERENCES, ...preferences };
  return {
    id,
    accountKey: `mock:${id}`,
    details: d,
    preferences: p,
    resume: buildResume(d, p),
    sharedPresentation: sharedPresentations[id],
    professionCode: facets.profession,
    cityCode: facets.city,
    years: facets.years,
    hasVideo: Boolean(facets.video),
    videoResume: facets.video ? { src: `/video-resumes/${id}.webm`, sample: true } : undefined,
    videos: facets.video ? [{ src: `/video-resumes/${id}.webm`, title: "Introduction" }, ...(EXTRA_VIDEOS[id] ?? [])] : [],
    languages: facets.languages ?? ["English"],
    lastActiveDays: facets.active ?? 2,
    contact,
    policy: { ...OPEN, ...policy },
  };
}

export const TALENT_POOL: TalentCandidate[] = [
  mock(
    "9100001",
    { profession: "mathematics-teacher", city: "bengaluru", years: 5, video: true, languages: ["English", "Kannada"], active: 1 },
    {
      fullName: "Ananya Rao",
      location: "Bengaluru",
      designation: "Mathematics Teacher",
      qualification: "B.Ed / M.Ed",
      workExperienceType: "Experienced",
      totalExperience: "5–8 years",
      currentCompany: "Greenfield Public School",
      skills: ["Teaching", "Curriculum Planning", "Classroom Management", "Communication"],
      summary: "Secondary-school mathematics teacher focused on concept-first learning and exam readiness.",
    },
    { desiredRole: "Senior Mathematics Teacher", preferredIndustry: "Education & Training", preferredLocation: "Bengaluru", jobType: "Full-time", workMode: "Onsite", availability: "30 days notice" },
    { email: "ananya.rao@example.com", phone: "+91 98450 11001" }
  ),
  mock(
    "9100002",
    { profession: "accountant", city: "hubballi", years: 3, languages: ["English", "Kannada", "Hindi"], active: 3 },
    {
      fullName: "Kiran Patil",
      location: "Hubballi",
      designation: "Accountant",
      qualification: "B.Sc / B.A / B.Com",
      workExperienceType: "Experienced",
      totalExperience: "2–3 years",
      currentCompany: "Patil & Associates",
      skills: ["Tally", "GST Filing", "Accounting", "MS Excel"],
      summary: "Accountant handling GST returns, reconciliations and monthly closing for SMEs.",
    },
    { desiredRole: "Accountant", preferredIndustry: "Accounting & Audit", preferredLocation: "Hubballi", jobType: "Full-time", workMode: "Onsite", availability: "Immediate joiner" },
    { email: "kiran.patil@example.com", phone: "+91 98860 22002" }
  ),
  mock(
    "9100003",
    { profession: "digital-marketing", city: "mysuru", years: 4, video: true, active: 5 },
    {
      fullName: "Meera Shetty",
      location: "Mysuru",
      designation: "Digital Marketing Executive",
      qualification: "MCA / MBA",
      workExperienceType: "Experienced",
      totalExperience: "3–5 years",
      currentCompany: "BrightAds Studio",
      skills: ["Digital Marketing", "SEO", "Content Creation", "Google Ads"],
      summary: "Performance marketer running search and social campaigns for education brands.",
    },
    { desiredRole: "Digital Marketing Lead", preferredIndustry: "Marketing & Advertising", preferredLocation: "Mysuru", jobType: "Full-time", workMode: "Hybrid", availability: "60 days notice" },
    { email: "meera.shetty@example.com", phone: "+91 97400 33003" },
    { contactConsent: false }
  ),
  mock(
    "9100004",
    { profession: "frontend-developer", city: "bengaluru", years: 2, active: 1 },
    {
      fullName: "Rahul Hegde",
      location: "Bengaluru",
      designation: "Frontend Developer",
      qualification: "B.E / B.Tech",
      workExperienceType: "Experienced",
      totalExperience: "1–2 years",
      currentCompany: "Pixel Forge Labs",
      skills: ["React", "TypeScript", "JavaScript", "HTML & CSS"],
      summary: "Frontend developer building accessible React interfaces.",
    },
    { desiredRole: "Frontend Developer", preferredIndustry: "Information Technology", preferredLocation: "Bengaluru", jobType: "Full-time", workMode: "Hybrid", availability: "30 days notice" },
    { email: "rahul.hegde@example.com", phone: "+91 99000 44004" }
  ),
  mock(
    "9100005",
    { profession: "spoken-english-trainer", city: "dharwad", years: 6, video: true, languages: ["English", "Kannada", "Marathi"], active: 2 },
    {
      fullName: "Nandini Kulkarni",
      location: "Dharwad",
      designation: "Spoken English Trainer",
      qualification: "M.Sc / M.A / M.Com",
      workExperienceType: "Experienced",
      totalExperience: "5–8 years",
      currentCompany: "Fluent Path Institute",
      skills: ["Teaching", "Communication", "Public Speaking", "Lesson Planning"],
      summary: "Trains college students and professionals in spoken English and interview skills.",
    },
    { desiredRole: "English Trainer", preferredIndustry: "Education & Training", preferredLocation: "Dharwad", jobType: "Part-time", workMode: "Flexible (Onsite / Remote / Hybrid)", availability: "15 days notice" },
    { email: "nandini.k@example.com", phone: "+91 94480 55005" },
    { verifiedChannel: false }
  ),
  mock(
    "9100006",
    { profession: "admin-executive", city: "bengaluru", years: 8, active: 9 },
    {
      fullName: "Vikram Gowda",
      location: "Bengaluru",
      designation: "Admin Executive",
      qualification: "B.Sc / B.A / B.Com",
      workExperienceType: "Experienced",
      totalExperience: "8–12 years",
      currentCompany: "Metro Facilities Pvt Ltd",
      skills: ["Office Administration", "Vendor Management", "MS Excel", "Communication"],
      summary: "Administration professional managing facilities, vendors and office operations.",
    },
    { desiredRole: "Admin Manager", preferredIndustry: "Manufacturing", preferredLocation: "Bengaluru", jobType: "Full-time", workMode: "Onsite", availability: "60 days notice" },
    { email: "vikram.gowda@example.com", phone: "+91 98440 66006" }
  ),
  mock(
    "9100007",
    { profession: "software-engineer", city: "bengaluru", years: 5, video: true, active: 4 },
    {
      fullName: "Sanjay Kumar",
      location: "Bengaluru",
      designation: "Software Engineer",
      qualification: "B.E / B.Tech",
      workExperienceType: "Experienced",
      totalExperience: "5–8 years",
      currentCompany: "Cloudline Systems",
      skills: ["Node.js", "TypeScript", "SQL", "React"],
      summary: "Full-stack engineer working on APIs and data-heavy dashboards.",
    },
    { desiredRole: "Senior Software Engineer", preferredIndustry: "Information Technology", preferredLocation: "Bengaluru", jobType: "Full-time", workMode: "Remote", availability: "90 days notice" },
    { email: "sanjay.kumar@example.com", phone: "+91 99860 77007" },
    // This candidate excluded the demo organization (M12 exclusion).
    { excludedCompanies: ["vistas learning"] }
  ),
  mock(
    "9100008",
    { profession: "business-analyst", city: "pune", years: 3, active: 6 },
    {
      fullName: "Asha Desai",
      location: "Pune",
      designation: "Business Analyst",
      qualification: "MCA / MBA",
      workExperienceType: "Experienced",
      totalExperience: "2–3 years",
      currentCompany: "Insight Partners Consulting",
      skills: ["Data Analysis", "SQL", "Requirement Gathering", "MS Excel"],
      summary: "Business analyst translating stakeholder needs into clear product requirements.",
    },
    { desiredRole: "Business Analyst", preferredIndustry: "Banking & Finance", preferredLocation: "Pune", jobType: "Full-time", workMode: "Hybrid", availability: "30 days notice" },
    { email: "asha.desai@example.com", phone: "+91 98220 88008" },
    // Blocks personal (individual) hirers; visible to organizations only.
    { blockedContextKinds: ["PERSONAL_ACCOUNT"] }
  ),
  mock(
    "9100009",
    { profession: "customer-support", city: "hyderabad", years: 1, languages: ["English", "Hindi", "Telugu"], active: 1 },
    {
      fullName: "Farhan Ali",
      location: "Hyderabad",
      designation: "Customer Support Executive",
      qualification: "BCA / BBA",
      workExperienceType: "Experienced",
      totalExperience: "Less than 1 year",
      currentCompany: "QuickHelp BPO",
      skills: ["Customer Service", "Communication", "CRM Tools"],
      summary: "Voice and chat support executive with strong first-contact resolution.",
    },
    { desiredRole: "Customer Support Executive", preferredIndustry: "Retail & E-commerce", preferredLocation: "Hyderabad", jobType: "Full-time", workMode: "Remote", availability: "Immediate joiner" },
    { email: "farhan.ali@example.com", phone: "+91 90000 99009" }
  ),
  mock(
    "9100010",
    { profession: "video-editor", city: "mumbai", years: 0, video: true, active: 2 },
    {
      fullName: "Priya Nair",
      location: "Mumbai",
      designation: "Video Editor",
      qualification: "Diploma",
      workExperienceType: "Fresher",
      skills: ["Video Editing", "Premiere Pro", "Content Creation"],
      summary: "Fresher video editor with a portfolio of short-form educational content.",
    },
    { desiredRole: "Junior Video Editor", preferredIndustry: "Media & Entertainment", preferredLocation: "Mumbai", jobType: "Internship", workMode: "Remote", availability: "Immediate joiner" },
    { email: "priya.nair@example.com", phone: "+91 98200 10010" }
  ),
  mock(
    "9100011",
    { profession: "accountant", city: "kochi", years: 6, active: 7 },
    {
      fullName: "Fathima Nazeer",
      location: "Kochi",
      designation: "Accountant",
      qualification: "M.Sc / M.A / M.Com",
      workExperienceType: "Experienced",
      totalExperience: "5–8 years",
      currentCompany: "Coastal Traders Pvt Ltd",
      skills: ["Accounting", "Tally", "GST Filing", "MS Excel"],
      summary: "Senior accountant leading statutory compliance and audits.",
    },
    { desiredRole: "Senior Accountant", preferredIndustry: "Accounting & Audit", preferredLocation: "Kochi", jobType: "Full-time", workMode: "Hybrid", availability: "60 days notice" },
    { email: "fathima.n@example.com", phone: "+91 94470 11011" }
  ),
  mock(
    "9100012",
    { profession: "graphic-designer", city: "chennai", years: 2, video: true, active: 3 },
    {
      fullName: "Karthik Subramanian",
      location: "Chennai",
      designation: "Graphic Designer",
      qualification: "BCA / BBA",
      workExperienceType: "Experienced",
      totalExperience: "1–2 years",
      currentCompany: "Inkwell Creative",
      skills: ["Graphic Design", "Illustrator", "Branding", "Canva"],
      summary: "Brand and social media designer for startups.",
    },
    { desiredRole: "Graphic Designer", preferredIndustry: "Marketing & Advertising", preferredLocation: "Chennai", jobType: "Freelance", workMode: "Remote", availability: "Immediate joiner" },
    { email: "karthik.s@example.com", phone: "+91 98410 12012" }
  ),
  // ── Not discoverable (M12 default OFF) — can still apply to vacancies (recipient-scoped disclosure).
  mock(
    "9100013",
    { profession: "teacher", city: "bengaluru", years: 4, active: 2 },
    {
      fullName: "Deepa Menon",
      location: "Bengaluru",
      designation: "Primary Teacher",
      qualification: "B.Ed / M.Ed",
      workExperienceType: "Experienced",
      totalExperience: "3–5 years",
      currentCompany: "Little Steps School",
      skills: ["Teaching", "Phonics", "Classroom Management"],
      summary: "Primary teacher with a play-based teaching approach.",
    },
    { desiredRole: "Primary Teacher", preferredIndustry: "Education & Training", preferredLocation: "Bengaluru", jobType: "Full-time", workMode: "Onsite", availability: "30 days notice" },
    { email: "deepa.menon@example.com", phone: "+91 98450 13013" },
    { discoverable: false }
  ),
  mock(
    "9100014",
    { profession: "content-writer", city: "delhi-ncr", years: 3, active: 4 },
    {
      fullName: "Arjun Mehta",
      location: "Delhi NCR",
      designation: "Content Writer",
      qualification: "M.Sc / M.A / M.Com",
      workExperienceType: "Experienced",
      totalExperience: "2–3 years",
      currentCompany: "WordCraft Media",
      skills: ["Content Writing", "SEO", "Copywriting", "Research"],
      summary: "Long-form writer for EdTech and SaaS blogs.",
    },
    { desiredRole: "Senior Content Writer", preferredIndustry: "EdTech", preferredLocation: "Delhi NCR", jobType: "Full-time", workMode: "Remote", availability: "30 days notice" },
    { email: "arjun.mehta@example.com", phone: "+91 98110 14014" },
    { discoverable: false }
  ),
  // ── Under a Trust and Safety restriction — never shown.
  mock(
    "9100015",
    { profession: "sales-executive", city: "bengaluru", years: 2, active: 1 },
    {
      fullName: "Restricted Sample",
      location: "Bengaluru",
      designation: "Sales Executive",
      qualification: "B.Sc / B.A / B.Com",
      workExperienceType: "Experienced",
      totalExperience: "1–2 years",
      skills: ["Sales"],
    },
    { desiredRole: "Sales Executive" },
    { email: "restricted@example.com", phone: "+91 90000 15015" },
    { restricted: true }
  ),
];

export const TALENT_BY_ID = new Map(TALENT_POOL.map((c) => [c.id, c]));
