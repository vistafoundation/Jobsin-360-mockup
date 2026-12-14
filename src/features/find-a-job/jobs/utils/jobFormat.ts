import { EMPLOYMENT_TYPE_LABELS, PERIOD_LABELS, WORK_MODE_LABELS } from "../data/taxonomy";
import type { ApplicationStage, Vacancy } from "../types";

const inr = (n: number) =>
  n >= 100000 && n % 100000 === 0
    ? `${(n / 100000).toLocaleString("en-IN")} L`
    : n.toLocaleString("en-IN");

export function formatPay(v: Vacancy): string {
  if (v.compensationMin == null && v.compensationMax == null) return "Salary not disclosed";
  const period = v.compensationPeriod ? PERIOD_LABELS[v.compensationPeriod] : "";
  const range =
    v.compensationMin != null && v.compensationMax != null
      ? `₹${inr(v.compensationMin)}–${inr(v.compensationMax)}`
      : `₹${inr((v.compensationMin ?? v.compensationMax) as number)}`;
  if (v.compensationPeriod === "YEAR") return `${range} / year`;
  if (v.compensationPeriod === "FIXED") return `${range} per assignment`;
  return `${range} / ${period}`;
}

export function formatExperience(v: Vacancy): string {
  if (v.fresherFriendly && !v.experienceMinYears) return "Freshers welcome";
  if (v.experienceMinYears == null) return "Any experience";
  return `${v.experienceMinYears}+ year${v.experienceMinYears === 1 ? "" : "s"}`;
}

export const workModeLabel = (v: Vacancy) => WORK_MODE_LABELS[v.workMode];
export const employmentLabel = (v: Vacancy) => EMPLOYMENT_TYPE_LABELS[v.employmentType];

export function timeAgo(iso: string, now: number): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

export function timeLeft(iso: string, now: number): string {
  const diff = new Date(iso).getTime() - now;
  if (diff <= 0) return "expired";
  const h = Math.floor(diff / 3_600_000);
  if (h < 24) return `${Math.max(1, h)} hour${h === 1 ? "" : "s"} left`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"} left`;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  SELECTED: "Selected",
  REJECTED: "Not selected",
  HIRED: "Hired",
};

export const STAGE_STYLES: Record<ApplicationStage, string> = {
  APPLIED: "border-[#cbdad7] bg-[#f4f8f7] text-[#183638]",
  SHORTLISTED: "border-[#bcd3f5] bg-[#eef4ff] text-[#2456a6]",
  SELECTED: "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]",
  REJECTED: "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]",
  HIRED: "border-[#176b5b] bg-[#176b5b] text-white",
};

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter((w) => /[A-Za-z]/.test(w[0] ?? ""))
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "J"
  );
}

export function newIdempotencyKey(): string {
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
