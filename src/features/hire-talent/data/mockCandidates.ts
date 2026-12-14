import {
  buildResume,
  EMPTY_DETAILS,
  EMPTY_PREFERENCES,
  type JobPreferences,
  type ProfessionalDetails,
  type ResumeData,
} from "@/features/find-a-job";

export interface TalentCandidate {
  id: string;
  isCurrentUser: boolean;
  details: ProfessionalDetails;
  preferences: JobPreferences;
  resume: ResumeData;
}

function mock(
  id: string,
  details: Partial<ProfessionalDetails>,
  preferences: Partial<JobPreferences>
): TalentCandidate {
  const d = { ...EMPTY_DETAILS, isAdultConfirmed: true, ...details };
  const p = { ...EMPTY_PREFERENCES, ...preferences };
  return { id, isCurrentUser: false, details: d, preferences: p, resume: buildResume(d, p) };
}

/** Sample talent pool (mock data — no backend). */
export const MOCK_CANDIDATES: TalentCandidate[] = [
  mock(
    "mock-ananya",
    {
      fullName: "Ananya Rao",
      location: "Mysuru, Karnataka",
      designation: "Mathematics Teacher",
      qualification: "B.Ed / M.Ed",
      workExperienceType: "Experienced",
      totalExperience: "3–5 years",
      currentCompany: "Little Scholars Academy",
      skills: ["Teaching", "Curriculum Planning", "Communication", "Google Classroom"],
      email: "ananya.rao@example.com",
    },
    { desiredRole: "Senior Teacher", preferredIndustry: "Education & Training", preferredLocation: "Mysuru", jobType: "Full-time", workMode: "Onsite", availability: "30 days notice" }
  ),
  mock(
    "mock-karthik",
    {
      fullName: "Karthik Iyer",
      location: "Chennai",
      designation: "Video Editor",
      qualification: "B.Sc / B.A / B.Com",
      workExperienceType: "Experienced",
      totalExperience: "1–2 years",
      skills: ["Video Editing", "Content Creation", "Premiere Pro", "Motion Graphics"],
      email: "karthik.iyer@example.com",
    },
    { desiredRole: "Video Editor", preferredIndustry: "Media & Entertainment", preferredLocation: "Remote (Anywhere in India)", jobType: "Freelance", workMode: "Remote", availability: "Immediate joiner" }
  ),
  mock(
    "mock-fathima",
    {
      fullName: "Fathima Nazeer",
      location: "Kochi",
      designation: "Accountant",
      qualification: "M.Sc / M.A / M.Com",
      workExperienceType: "Experienced",
      totalExperience: "5–8 years",
      currentCompany: "Coastal Traders Pvt Ltd",
      skills: ["Accounting", "Tally", "GST Filing", "MS Excel"],
      email: "fathima.n@example.com",
    },
    { desiredRole: "Senior Accountant", preferredIndustry: "Accounting & Audit", preferredLocation: "Kochi", jobType: "Full-time", workMode: "Hybrid", availability: "60 days notice" }
  ),
  mock(
    "mock-rahul",
    {
      fullName: "Rahul Verma",
      location: "560068",
      designation: "Frontend Developer",
      qualification: "B.E / B.Tech",
      workExperienceType: "Fresher",
      skills: ["JavaScript", "React", "TypeScript", "HTML & CSS"],
      email: "rahul.verma@example.com",
    },
    { desiredRole: "Junior Frontend Developer", preferredIndustry: "Information Technology", preferredLocation: "Bengaluru", jobType: "Full-time", workMode: "Hybrid", availability: "Immediate joiner" }
  ),
];
