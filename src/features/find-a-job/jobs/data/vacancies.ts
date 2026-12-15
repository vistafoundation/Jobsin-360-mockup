/**
 * Mock published vacancies (stand-in for recruitment.vacancies served by
 * vl-api). Dates are relative to the moment the module loads so the demo
 * always has fresh and expiring jobs. A few non-live vacancies are included
 * to exercise the eligibility rules (closed, expired, paused, restricted).
 */

import type {
  CompensationPeriod,
  EmploymentType,
  RepresentationMode,
  Vacancy,
  VacancySkill,
  VacancyStatus,
  WorkMode,
} from "../types";

const DAY = 24 * 60 * 60 * 1000;
const LOADED_AT = Date.now();

interface Seed {
  id: number;
  title: string;
  hirer: string;
  mode: RepresentationMode;
  profession: string;
  industry: string;
  city: string;
  locality?: string;
  work: WorkMode;
  type: EmploymentType;
  exp: number | null;
  fresher?: boolean;
  pay?: [number, number, CompensationPeriod];
  skills: [string, boolean][];
  summary: string;
  daysAgo: number;
  status?: VacancyStatus;
  openings?: number;
}

const SEEDS: Seed[] = [
  { id: 1001, title: "Mathematics Teacher (Classes 8–10)", hirer: "Greenfield Academy", mode: "OFFICIAL", profession: "mathematics-teacher", industry: "education", city: "bengaluru", locality: "Jayanagar", work: "ONSITE", type: "FULL_TIME", exp: 2, pay: [30000, 45000, "MONTH"], skills: [["Teaching", true], ["Mathematics", true], ["Classroom Management", false], ["CBSE Curriculum", false]], summary: "Teach mathematics to middle and high-school students, plan lessons aligned with the CBSE curriculum and track learner progress.", daysAgo: 1, openings: 2 },
  { id: 1002, title: "Digital Marketing Executive", hirer: "BrightLeaf Media", mode: "OFFICIAL", profession: "digital-marketing", industry: "marketing", city: "bengaluru", locality: "Indiranagar", work: "HYBRID", type: "FULL_TIME", exp: 1, pay: [25000, 40000, "MONTH"], skills: [["Digital Marketing", true], ["SEO", false], ["Social Media", true], ["Google Analytics", false]], summary: "Plan and run social media and search campaigns for education and lifestyle brands, and report on campaign performance.", daysAgo: 3 },
  { id: 1003, title: "Accountant", hirer: "Sampada Enterprises", mode: "COMPANY_SELF_SERVICE", profession: "accountant", industry: "accounting", city: "mysuru", work: "ONSITE", type: "FULL_TIME", exp: 2, pay: [22000, 35000, "MONTH"], skills: [["Accounting", true], ["Tally", true], ["GST Filing", false], ["MS Excel", false]], summary: "Maintain books of accounts, prepare GST returns and support month-end closing for a growing trading business.", daysAgo: 6 },
  { id: 1004, title: "Frontend Developer (React)", hirer: "Northstar Labs", mode: "OFFICIAL", profession: "frontend-developer", industry: "it", city: "bengaluru", locality: "HSR Layout", work: "HYBRID", type: "FULL_TIME", exp: 1, pay: [600000, 900000, "YEAR"], skills: [["React", true], ["JavaScript", true], ["TypeScript", false], ["CSS", false]], summary: "Build accessible, responsive web interfaces for a learning platform used by thousands of students.", daysAgo: 2 },
  { id: 1005, title: "Spoken English Trainer", hirer: "Horizon Public School", mode: "OFFICIAL", profession: "spoken-english-trainer", industry: "education", city: "yadgir", work: "ONSITE", type: "PART_TIME", exp: null, fresher: true, pay: [20000, 30000, "MONTH"], skills: [["Communication", true], ["Teaching", false], ["Spoken English", true]], summary: "Run spoken English sessions for school students and help them build confidence in everyday conversation.", daysAgo: 4 },
  { id: 1006, title: "Video Editor — Education Content", hirer: "Vista Learning Studio", mode: "OFFICIAL", profession: "video-editor", industry: "edtech", city: "bengaluru", locality: "Koramangala", work: "HYBRID", type: "FULL_TIME", exp: 2, pay: [35000, 50000, "MONTH"], skills: [["Video Editing", true], ["Premiere Pro", false], ["Motion Graphics", false], ["Teaching", false]], summary: "Edit lesson recordings into engaging short-form and long-form learning videos with captions and graphics.", daysAgo: 1 },
  { id: 1007, title: "Content Creator (Part-time)", hirer: "Priya Nair", mode: "PERSONAL", profession: "content-writer", industry: "media", city: "bengaluru", work: "REMOTE", type: "FREELANCE", exp: null, fresher: true, pay: [15000, 25000, "MONTH"], skills: [["Content Creation", true], ["Video Editing", false], ["Communication", false]], summary: "Create weekly social media posts and short videos for an independent yoga and wellness channel.", daysAgo: 5 },
  { id: 1008, title: "Customer Support Executive (Kannada & English)", hirer: "QuickServe Solutions", mode: "OFFICIAL", profession: "customer-support", industry: "it", city: "bengaluru", locality: "Whitefield", work: "ONSITE", type: "FULL_TIME", exp: null, fresher: true, pay: [18000, 24000, "MONTH"], skills: [["Customer Service", true], ["Communication", true], ["Kannada", true]], summary: "Resolve customer queries over phone and chat, and record issues accurately in the support tool.", daysAgo: 2, openings: 10 },
  { id: 1009, title: "Data Analyst", hirer: "Insight Grid Analytics", mode: "OFFICIAL", profession: "data-analyst", industry: "it", city: "hyderabad", work: "HYBRID", type: "FULL_TIME", exp: 2, pay: [700000, 1100000, "YEAR"], skills: [["SQL", true], ["Data Analysis", true], ["Python", false], ["MS Excel", false]], summary: "Turn operational data into dashboards and insights for business teams.", daysAgo: 9 },
  { id: 1010, title: "Staff Nurse", hirer: "Sanjeevini Hospital", mode: "OFFICIAL", profession: "nurse", industry: "healthcare", city: "mangaluru", work: "ONSITE", type: "FULL_TIME", exp: 1, pay: [22000, 30000, "MONTH"], skills: [["Patient Care", true], ["GNM / B.Sc Nursing", true]], summary: "Provide patient care in general wards and support doctors during rounds.", daysAgo: 7 },
  { id: 1011, title: "Sales Executive — Two Wheelers", hirer: "Speedway Motors", mode: "COMPANY_SELF_SERVICE", profession: "sales-executive", industry: "retail", city: "hubballi", work: "ONSITE", type: "FULL_TIME", exp: null, fresher: true, pay: [15000, 22000, "MONTH"], skills: [["Sales", true], ["Communication", true], ["Two-wheeler Licence", false]], summary: "Guide walk-in customers, arrange test rides and close vehicle sales with attractive incentives.", daysAgo: 3 },
  { id: 1012, title: "Graphic Designer", hirer: "Pixel & Pine Studio", mode: "OFFICIAL", profession: "graphic-designer", industry: "marketing", city: "pune", work: "REMOTE", type: "CONTRACT", exp: 1, pay: [30000, 45000, "MONTH"], skills: [["Graphic Design", true], ["Adobe Illustrator", false], ["Canva", false]], summary: "Design social creatives, brochures and presentation decks for client campaigns.", daysAgo: 12 },
  { id: 1013, title: "Home Tutor — Science (Class 9)", hirer: "Ramesh Kulkarni", mode: "PERSONAL", profession: "tutor", industry: "education", city: "dharwad", work: "ONSITE", type: "PART_TIME", exp: null, fresher: true, pay: [500, 800, "HOUR"], skills: [["Teaching", true], ["Science", true]], summary: "Tutor one Class 9 student in physics, chemistry and biology three evenings a week.", daysAgo: 2 },
  { id: 1014, title: "Software Engineer — Backend", hirer: "CloudNine Systems", mode: "OFFICIAL", profession: "software-engineer", industry: "it", city: "chennai", work: "HYBRID", type: "FULL_TIME", exp: 3, pay: [1200000, 1800000, "YEAR"], skills: [["Node.js", true], ["SQL", true], ["TypeScript", false], ["System Design", false]], summary: "Design and build reliable APIs and background workers for a payments platform.", daysAgo: 14 },
  { id: 1015, title: "HR Executive — Recruitment", hirer: "Prism Staffing", mode: "COMPANY_SELF_SERVICE", profession: "hr-executive", industry: "it", city: "mumbai", work: "ONSITE", type: "FULL_TIME", exp: 1, pay: [25000, 35000, "MONTH"], skills: [["Recruitment", true], ["Communication", true], ["MS Excel", false]], summary: "Source and screen candidates, coordinate interviews and maintain hiring trackers.", daysAgo: 8 },
  { id: 1016, title: "Lecturer — Commerce", hirer: "St. Mary's PU College", mode: "OFFICIAL", profession: "lecturer", industry: "education", city: "mysuru", work: "ONSITE", type: "FULL_TIME", exp: 2, pay: [32000, 42000, "MONTH"], skills: [["Teaching", true], ["Accounting", true], ["M.Com", true]], summary: "Teach accountancy and business studies to PU students and mentor them for board exams.", daysAgo: 10 },
  { id: 1017, title: "Delivery Executive", hirer: "FreshCart", mode: "OFFICIAL", profession: "delivery-executive", industry: "logistics", city: "bengaluru", locality: "Electronic City", work: "ONSITE", type: "FULL_TIME", exp: null, fresher: true, pay: [18000, 26000, "MONTH"], skills: [["Two-wheeler Licence", true], ["Navigation", false]], summary: "Deliver grocery orders on time within assigned zones. Fuel allowance and weekly payouts.", daysAgo: 1, openings: 25 },
  { id: 1018, title: "UI/UX Designer", hirer: "Northstar Labs", mode: "OFFICIAL", profession: "ui-ux-designer", industry: "edtech", city: "bengaluru", work: "REMOTE", type: "FULL_TIME", exp: 2, pay: [800000, 1200000, "YEAR"], skills: [["Figma", true], ["User Research", false], ["Design Systems", false]], summary: "Design learner-first flows for web and mobile, from research to high-fidelity prototypes.", daysAgo: 6 },
  { id: 1019, title: "Content Writer — EdTech", hirer: "LearnLoop", mode: "OFFICIAL", profession: "content-writer", industry: "edtech", city: "kochi", work: "REMOTE", type: "FULL_TIME", exp: 1, pay: [25000, 38000, "MONTH"], skills: [["Content Creation", true], ["Research", false], ["SEO", false]], summary: "Write clear lesson scripts, blogs and assessment content for school learners.", daysAgo: 4 },
  { id: 1020, title: "Receptionist", hirer: "Lotus Dental Care", mode: "COMPANY_SELF_SERVICE", profession: "receptionist", industry: "healthcare", city: "mysuru", work: "ONSITE", type: "FULL_TIME", exp: null, fresher: true, pay: [14000, 18000, "MONTH"], skills: [["Communication", true], ["MS Office", false]], summary: "Greet patients, manage appointments and handle billing at a busy dental clinic.", daysAgo: 11 },
  { id: 1021, title: "Photographer & Video Shooter (Weddings)", hirer: "Arjun Shetty", mode: "PERSONAL", profession: "photographer", industry: "media", city: "mangaluru", work: "ONSITE", type: "FREELANCE", exp: 1, pay: [3000, 6000, "FIXED"], skills: [["Photography", true], ["Video Editing", false]], summary: "Shoot candid photos and short videos for weddings and events on weekends.", daysAgo: 3 },
  { id: 1022, title: "Yoga Instructor", hirer: "Prana Wellness", mode: "OFFICIAL", profession: "yoga-instructor", industry: "hospitality", city: "bengaluru", work: "ONSITE", type: "PART_TIME", exp: 1, pay: [20000, 30000, "MONTH"], skills: [["Yoga", true], ["Communication", false]], summary: "Lead morning and evening yoga batches for adults at a wellness studio.", daysAgo: 13 },
  { id: 1023, title: "Quality Analyst (Manual Testing) — Intern", hirer: "CloudNine Systems", mode: "OFFICIAL", profession: "quality-analyst", industry: "it", city: "chennai", work: "HYBRID", type: "INTERNSHIP", exp: null, fresher: true, pay: [12000, 15000, "MONTH"], skills: [["Testing", true], ["Attention to Detail", false]], summary: "Write and run test cases for web releases and log defects clearly.", daysAgo: 5 },
  { id: 1024, title: "Science Teacher", hirer: "Sunrise International School", mode: "OFFICIAL", profession: "teacher", industry: "education", city: "delhi-ncr", locality: "Gurugram", work: "ONSITE", type: "FULL_TIME", exp: 3, pay: [40000, 55000, "MONTH"], skills: [["Teaching", true], ["Science", true], ["Lab Safety", false]], summary: "Teach science to middle-school students with hands-on experiments.", daysAgo: 16 },
  { id: 1025, title: "Warehouse Associate", hirer: "Swift Logistics", mode: "OFFICIAL", profession: "warehouse-associate", industry: "logistics", city: "pune", work: "ONSITE", type: "CONTRACT", exp: null, fresher: true, pay: [15000, 19000, "MONTH"], skills: [["Inventory", false], ["Physical Fitness", true]], summary: "Pick, pack and dispatch orders accurately during day or night shifts.", daysAgo: 20 },
  // Not live — must never appear in search, detail, saved or recent cards.
  { id: 1090, title: "Mathematics Teacher (Closed)", hirer: "Greenfield Academy", mode: "OFFICIAL", profession: "mathematics-teacher", industry: "education", city: "bengaluru", work: "ONSITE", type: "FULL_TIME", exp: 2, pay: [30000, 40000, "MONTH"], skills: [["Teaching", true]], summary: "This vacancy has closed and should not be discoverable.", daysAgo: 25, status: "CLOSED" },
  { id: 1091, title: "Video Editor (Expired)", hirer: "ReelCraft", mode: "OFFICIAL", profession: "video-editor", industry: "media", city: "bengaluru", work: "REMOTE", type: "FREELANCE", exp: 1, pay: [20000, 30000, "MONTH"], skills: [["Video Editing", true]], summary: "This vacancy has expired and should not be discoverable.", daysAgo: 40, status: "EXPIRED" },
  { id: 1092, title: "Accountant (Paused)", hirer: "Sampada Enterprises", mode: "COMPANY_SELF_SERVICE", profession: "accountant", industry: "accounting", city: "mysuru", work: "ONSITE", type: "FULL_TIME", exp: 1, skills: [["Accounting", true]], summary: "This vacancy is paused by the hirer and should not be discoverable.", daysAgo: 8, status: "PAUSED" },
  { id: 1093, title: "Work From Home Data Entry — Pay Registration Fee", hirer: "Quick Earn Online", mode: "PERSONAL", profession: "data-entry", industry: "it", city: "bengaluru", work: "REMOTE", type: "PART_TIME", exp: null, fresher: true, pay: [30000, 50000, "MONTH"], skills: [["Typing", true]], summary: "Restricted by Trust and Safety; must not be discoverable.", daysAgo: 2, status: "RESTRICTED" },
];

function toVacancy(s: Seed): Vacancy {
  const publishedAt = new Date(LOADED_AT - s.daysAgo * DAY - (s.id % 7) * 3600_000);
  const status = s.status ?? "PUBLISHED";
  const expiresAt =
    status === "EXPIRED"
      ? new Date(LOADED_AT - DAY)
      : new Date(publishedAt.getTime() + 30 * DAY);
  const skills: VacancySkill[] = s.skills.map(([label, mandatory]) => ({ label, mandatory }));
  return {
    id: String(s.id),
    contextId: String(5000 + (s.id % 40)),
    hirerName: s.hirer,
    representationMode: s.mode,
    title: s.title,
    description: s.summary,
    responsibilities: [
      s.summary,
      "Coordinate with the team and report progress regularly.",
      "Maintain quality, punctuality and professional conduct.",
    ],
    requirements: [
      s.fresher
        ? "Freshers are welcome to apply."
        : `At least ${s.exp ?? 0} year${s.exp === 1 ? "" : "s"} of relevant experience.`,
      `Skills: ${skills.map((k) => k.label).join(", ")}.`,
      "Good communication and willingness to learn.",
    ],
    professionCode: s.profession,
    industryCode: s.industry,
    cityCode: s.city,
    locality: s.locality,
    workMode: s.work,
    employmentType: s.type,
    experienceMinYears: s.exp,
    fresherFriendly: Boolean(s.fresher),
    compensationMin: s.pay?.[0],
    compensationMax: s.pay?.[1],
    compensationPeriod: s.pay?.[2],
    skills,
    openings: s.openings ?? 1,
    status,
    materialRevision: 1,
    publishedAt: publishedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

export const SEED_VACANCIES: Vacancy[] = SEEDS.map(toVacancy);
