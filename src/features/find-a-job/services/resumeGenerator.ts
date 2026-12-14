/**
 * Resume generation.
 *
 * There is no AI backend in this project yet, so `generateResume` uses a
 * deterministic local "mock AI" that composes an ATS-friendly resume from the
 * entered profile. To plug in a real service later, replace the body of
 * `generateResume` with an API call that returns `ResumeData`; callers
 * already treat it as async.
 */

import type { JobPreferences, ProfessionalDetails, ResumeData } from "../types";
import { makeId } from "../utils/format";

const SIMULATED_LATENCY_MS = 1200;

function joinNatural(items: string[]): string {
  const list = items.filter(Boolean);
  if (list.length <= 1) return list.join("");
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

function article(word: string): string {
  return /^[aeiou]/i.test(word.trim()) ? "an" : "a";
}

function buildSummary(d: ProfessionalDetails, p: JobPreferences): string {
  if (d.summary.trim()) {
    const own = d.summary.trim().replace(/\s+/g, " ");
    return /[.!?]$/.test(own) ? own : `${own}.`;
  }
  const role = d.designation.trim() || "professional";
  const topSkills = joinNatural(d.skills.slice(0, 4));
  const experience =
    d.workExperienceType === "Fresher"
      ? `Motivated ${role.toLowerCase() === "student" ? "graduate" : role} starting my professional journey`
      : `Results-driven ${role}${d.totalExperience ? ` with ${d.totalExperience.toLowerCase()} of experience` : ""}`;
  const company = d.currentCompany.trim() ? `, most recently at ${d.currentCompany.trim()}` : "";
  const skills = topSkills ? ` Skilled in ${topSkills}.` : "";
  const goal = p.desiredRole.trim()
    ? ` Seeking ${article(p.desiredRole)} ${p.desiredRole.trim()} role${p.preferredIndustry ? ` in ${p.preferredIndustry}` : ""} to deliver measurable impact.`
    : " Committed to continuous learning and delivering quality work.";
  return `${experience}${company}.${skills}${goal}`;
}

function buildExperienceBullets(d: ProfessionalDetails): string[] {
  const skills = d.skills.length ? d.skills : ["core responsibilities"];
  const [first, second, third] = [
    skills[0],
    skills[1] ?? "attention to detail",
    skills[2] ?? "clear communication",
  ];
  if (d.workExperienceType === "Fresher") {
    return [
      `Built hands-on proficiency in ${joinNatural(skills.slice(0, 3))} through academic and personal projects.`,
      `Applied ${first} to practical assignments, consistently meeting deadlines and quality standards.`,
      "Collaborated with peers and mentors, demonstrating strong communication and a willingness to learn.",
    ];
  }
  return [
    `Delivered day-to-day ${d.designation.trim() || "role"} responsibilities with a strong focus on ${first}.`,
    `Used ${second} to improve quality and turnaround time for stakeholders.`,
    `Collaborated across teams, applying ${third} to solve problems and support business goals.`,
  ];
}

function buildCareerObjective(p: JobPreferences): string {
  const parts: string[] = [];
  if (p.desiredRole.trim()) parts.push(`Role: ${p.desiredRole.trim()}`);
  if (p.preferredIndustry) parts.push(`Industry: ${p.preferredIndustry}`);
  if (p.preferredLocation.trim()) parts.push(`Location: ${p.preferredLocation.trim()}`);
  if (p.jobType) parts.push(`Job type: ${p.jobType}`);
  if (p.workMode) parts.push(`Work mode: ${p.workMode}`);
  if (p.availability.trim()) parts.push(`Availability: ${p.availability.trim()}`);
  return parts.join(" · ");
}

/** Pure, synchronous builder — also used for instant previews. */
export function buildResume(d: ProfessionalDetails, p: JobPreferences): ResumeData {
  const now = new Date().toISOString();
  const title = d.designation.trim() || "Professional";
  const organization =
    d.currentCompany.trim() ||
    (d.workExperienceType === "Fresher" ? "Academic & Personal Projects" : "Independent / Freelance");
  const period =
    d.workExperienceType === "Fresher"
      ? "Fresher"
      : d.totalExperience
        ? `${d.totalExperience}`
        : "Experienced";

  return {
    fullName: d.fullName.trim(),
    headline: title,
    location: d.location.trim(),
    email: d.email.trim(),
    phone: d.phone.trim(),
    photoDataUrl: d.photoDataUrl,
    summary: buildSummary(d, p),
    skills: [...d.skills],
    experience: [
      {
        id: makeId("exp"),
        title: d.workExperienceType === "Fresher" ? `Aspiring ${title}` : title,
        organization,
        period,
        bullets: buildExperienceBullets(d),
      },
    ],
    education: d.qualification,
    careerObjective: buildCareerObjective(p),
    generatedAt: now,
    updatedAt: now,
    source: "mock-ai",
    edited: false,
  };
}

/** Async entry point used by the UI (simulates an AI service call). */
export async function generateResume(
  details: ProfessionalDetails,
  preferences: JobPreferences
): Promise<ResumeData> {
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_LATENCY_MS));
  return buildResume(details, preferences);
}
