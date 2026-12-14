/**
 * Mock Recruitment taxonomy (recruitment.taxonomy_terms / taxonomy_aliases).
 * Aliases resolve user input such as "Bangalore" to the canonical term.
 */

import type {
  CompensationPeriod,
  EmploymentType,
  RepresentationMode,
  TaxonomyTerm,
  WorkMode,
} from "../types";

export const TAXONOMY_VERSION = 1;

export const PROFESSIONS: TaxonomyTerm[] = [
  { code: "accountant", label: "Accountant", aliases: ["accounts executive", "accounting"] },
  { code: "admin-executive", label: "Admin Executive", aliases: ["administrator", "office admin"] },
  { code: "architect", label: "Architect" },
  { code: "business-analyst", label: "Business Analyst" },
  { code: "cashier", label: "Cashier" },
  { code: "chef", label: "Chef", aliases: ["cook"] },
  { code: "civil-engineer", label: "Civil Engineer" },
  { code: "content-writer", label: "Content Writer", aliases: ["copywriter", "content creator"] },
  { code: "customer-support", label: "Customer Support Executive", aliases: ["customer service", "call centre", "bpo"] },
  { code: "data-analyst", label: "Data Analyst", aliases: ["analyst"] },
  { code: "data-entry", label: "Data Entry Operator" },
  { code: "delivery-executive", label: "Delivery Executive", aliases: ["delivery boy", "rider"] },
  { code: "digital-marketing", label: "Digital Marketing Executive", aliases: ["digital marketer", "seo executive", "marketing executive"] },
  { code: "electrician", label: "Electrician" },
  { code: "frontend-developer", label: "Frontend Developer", aliases: ["front end developer", "react developer"] },
  { code: "graphic-designer", label: "Graphic Designer", aliases: ["designer"] },
  { code: "hr-executive", label: "HR Executive", aliases: ["human resources", "recruiter"] },
  { code: "interior-designer", label: "Interior Designer" },
  { code: "journalist", label: "Journalist", aliases: ["reporter"] },
  { code: "lab-technician", label: "Lab Technician" },
  { code: "lecturer", label: "Lecturer", aliases: ["professor", "assistant professor"] },
  { code: "mathematics-teacher", label: "Mathematics Teacher", aliases: ["maths teacher", "math teacher"] },
  { code: "nurse", label: "Nurse", aliases: ["staff nurse"] },
  { code: "office-assistant", label: "Office Assistant", aliases: ["office boy", "peon"] },
  { code: "pharmacist", label: "Pharmacist" },
  { code: "photographer", label: "Photographer" },
  { code: "quality-analyst", label: "Quality Analyst", aliases: ["qa", "tester", "software tester"] },
  { code: "receptionist", label: "Receptionist", aliases: ["front office"] },
  { code: "sales-executive", label: "Sales Executive", aliases: ["sales", "field sales"] },
  { code: "software-engineer", label: "Software Engineer", aliases: ["software developer", "programmer", "full stack developer"] },
  { code: "spoken-english-trainer", label: "Spoken English Trainer", aliases: ["english trainer", "english teacher"] },
  { code: "teacher", label: "Teacher", aliases: ["school teacher", "primary teacher"] },
  { code: "tutor", label: "Tutor", aliases: ["home tutor"] },
  { code: "ui-ux-designer", label: "UI/UX Designer", aliases: ["ux designer", "ui designer", "product designer"] },
  { code: "video-editor", label: "Video Editor", aliases: ["editor", "video editing"] },
  { code: "warehouse-associate", label: "Warehouse Associate", aliases: ["picker", "packer"] },
  { code: "web-developer", label: "Web Developer" },
  { code: "xray-technician", label: "X-ray Technician", aliases: ["radiographer"] },
  { code: "yoga-instructor", label: "Yoga Instructor", aliases: ["fitness trainer"] },
  { code: "zoology-lecturer", label: "Zoology Lecturer" },
];

/** Labels match the Job Preferences industry options so saved preferences resolve directly. */
export const INDUSTRY_TERMS: TaxonomyTerm[] = [
  { code: "it", label: "Information Technology", aliases: ["it", "software", "technology", "tech"] },
  { code: "education", label: "Education & Training", aliases: ["education", "school", "teaching", "training"] },
  { code: "edtech", label: "EdTech" },
  { code: "media", label: "Media & Entertainment", aliases: ["media", "entertainment"] },
  { code: "banking", label: "Banking & Finance", aliases: ["banking", "finance", "bank"] },
  { code: "accounting", label: "Accounting & Audit", aliases: ["audit"] },
  { code: "healthcare", label: "Healthcare", aliases: ["hospital", "medical"] },
  { code: "retail", label: "Retail & E-commerce", aliases: ["retail", "ecommerce", "e-commerce"] },
  { code: "manufacturing", label: "Manufacturing", aliases: ["factory"] },
  { code: "marketing", label: "Marketing & Advertising", aliases: ["marketing", "advertising"] },
  { code: "hospitality", label: "Hospitality", aliases: ["hotel", "restaurant"] },
  { code: "logistics", label: "Logistics & Supply Chain", aliases: ["logistics", "warehouse"] },
  { code: "government", label: "Government & Public Sector", aliases: ["government", "public sector"] },
];

export const CITIES: TaxonomyTerm[] = [
  { code: "bengaluru", label: "Bengaluru", aliases: ["bangalore", "blr", "bengaluru urban"] },
  { code: "mysuru", label: "Mysuru", aliases: ["mysore"] },
  { code: "mangaluru", label: "Mangaluru", aliases: ["mangalore"] },
  { code: "hubballi", label: "Hubballi", aliases: ["hubli"] },
  { code: "dharwad", label: "Dharwad" },
  { code: "yadgir", label: "Yadgir" },
  { code: "chennai", label: "Chennai", aliases: ["madras"] },
  { code: "hyderabad", label: "Hyderabad", aliases: ["secunderabad"] },
  { code: "mumbai", label: "Mumbai", aliases: ["bombay", "navi mumbai"] },
  { code: "pune", label: "Pune", aliases: ["poona"] },
  { code: "delhi-ncr", label: "Delhi NCR", aliases: ["delhi", "new delhi", "gurugram", "gurgaon", "noida"] },
  { code: "kolkata", label: "Kolkata", aliases: ["calcutta"] },
  { code: "kochi", label: "Kochi", aliases: ["cochin", "ernakulam"] },
];

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  ONSITE: "Onsite",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

export const PERIOD_LABELS: Record<CompensationPeriod, string> = {
  MONTH: "month",
  YEAR: "year",
  HOUR: "hour",
  FIXED: "fixed",
};

/** HLD §5 verification labels. */
export const REPRESENTATION_LABELS: Record<RepresentationMode, string> = {
  OFFICIAL: "Verified organization",
  COMPANY_SELF_SERVICE: "Hiring for company · work email verified",
  PERSONAL: "Personal hiring",
};

export const EXPERIENCE_FILTERS = [
  { value: "", label: "Any experience" },
  { value: "FRESHER", label: "Fresher friendly" },
  { value: "0-2", label: "0–2 years" },
  { value: "2-5", label: "2–5 years" },
  { value: "5+", label: "5+ years" },
] as const;

export const POSTED_WITHIN = [
  { value: null, label: "Any time" },
  { value: 1, label: "Last 24 hours" },
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
] as const;

export const NOT_INTERESTED_REASONS = [
  "Not relevant to my skills",
  "Location does not suit me",
  "Salary is too low",
  "Not the right job type",
  "Already applied elsewhere",
  "Other",
];

export const REPORT_REASONS = [
  "Fraud or scam",
  "Asks for payment or fees",
  "Misleading or false information",
  "Discriminatory content",
  "Inappropriate or offensive content",
  "Duplicate or spam listing",
  "Other",
];

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

function findTerm(terms: TaxonomyTerm[], input: string): TaxonomyTerm | undefined {
  const q = norm(input);
  if (!q) return undefined;
  return terms.find(
    (t) => t.code === q || norm(t.label) === q || (t.aliases ?? []).some((a) => norm(a) === q)
  );
}

export const resolveCity = (input: string) => findTerm(CITIES, input);
export const resolveProfession = (input: string) => findTerm(PROFESSIONS, input);
export const resolveIndustry = (input: string) => findTerm(INDUSTRY_TERMS, input);

/** Finds a city mentioned anywhere in free text (e.g. "560068, Bengaluru"). */
export function findCityInText(text: string): TaxonomyTerm | undefined {
  const q = ` ${norm(text).replace(/[^a-z0-9 ]+/g, " ")} `;
  return CITIES.find((c) =>
    [c.label, ...(c.aliases ?? [])].some((a) => q.includes(` ${norm(a)} `))
  );
}

export const cityLabel = (code: string) => CITIES.find((c) => c.code === code)?.label ?? code;
export const professionLabel = (code: string) =>
  PROFESSIONS.find((p) => p.code === code)?.label ?? code;
export const industryLabel = (code: string) =>
  INDUSTRY_TERMS.find((i) => i.code === code)?.label ?? code;
