/** Static option lists (mock data) for the Professional Profile flow. */

export const DESIGNATION_SUGGESTIONS = [
  "Software Engineer",
  "Frontend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Teacher",
  "Lecturer",
  "Content Creator",
  "Video Editor",
  "Graphic Designer",
  "Accountant",
  "Sales Executive",
  "Marketing Executive",
  "HR Executive",
  "Customer Support Executive",
  "Freelancer",
  "Student",
];

export const QUALIFICATIONS = [
  "No formal qualification",
  "10th / SSLC",
  "12th / PUC",
  "Diploma",
  "ITI",
  "B.Sc / B.A / B.Com",
  "BCA / BBA",
  "B.E / B.Tech",
  "M.Sc / M.A / M.Com",
  "MCA / MBA",
  "M.E / M.Tech",
  "B.Ed / M.Ed",
  "Ph.D / Doctorate",
];

export const EXPERIENCE_RANGES = [
  "Less than 1 year",
  "1–2 years",
  "2–3 years",
  "3–5 years",
  "5–8 years",
  "8–12 years",
  "12+ years",
];

export const SKILL_SUGGESTIONS = [
  "Teaching",
  "Content Creation",
  "Video Editing",
  "Communication",
  "MS Excel",
  "Tally",
  "Accounting",
  "Customer Service",
  "Sales",
  "Digital Marketing",
  "Graphic Design",
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Python",
  "SQL",
  "Data Analysis",
  "Project Management",
  "Leadership",
];

export const INDUSTRIES = [
  "Information Technology",
  "Education & Training",
  "EdTech",
  "Media & Entertainment",
  "Banking & Finance",
  "Accounting & Audit",
  "Healthcare",
  "Retail & E-commerce",
  "Manufacturing",
  "Marketing & Advertising",
  "Hospitality",
  "Government & Public Sector",
];

export const PREFERRED_LOCATIONS = [
  "Bengaluru",
  "Chennai",
  "Hyderabad",
  "Mumbai",
  "Pune",
  "Delhi NCR",
  "Kolkata",
  "Kochi",
  "Mysuru",
  "Remote (Anywhere in India)",
];

export const JOB_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Freelance",
];

export const WORK_MODES = ["Onsite", "Remote", "Hybrid", "Flexible (Onsite / Remote / Hybrid)"];

export const AVAILABILITY_OPTIONS = [
  "Immediate joiner",
  "15 days notice",
  "30 days notice",
  "60 days notice",
  "90 days notice",
];

export const LIMITS = {
  fullName: 60,
  location: 80,
  designation: 60,
  company: 80,
  skill: 40,
  maxSkills: 15,
  summary: 300,
  desiredRole: 60,
  expectedSalary: 40,
  availability: 40,
  photoBytes: 5 * 1024 * 1024,
} as const;
