/**
 * Mock discovery service (LLD §5.1, HLD §5 RE-08).
 * - Live eligibility: PUBLISHED and not expired; applied to search, detail,
 *   saved and recently viewed cards alike.
 * - Hide / Not interested apply to the vacancy's current material revision.
 * - Ranking is deterministic and explainable (relevance, then id).
 * - Keyword-first; recognised taxonomy terms become explicit filters,
 *   unknown words stay safe keywords.
 */

import type { JobPreferences, ProfessionalDetails } from "../../types";
import {
  CITIES,
  findCityInText,
  INDUSTRY_TERMS,
  PROFESSIONS,
  resolveCity,
  resolveIndustry,
  resolveProfession,
} from "../data/taxonomy";
import type {
  EmploymentType,
  JobFeedback,
  SearchFilters,
  SortOrder,
  Vacancy,
  WorkMode,
} from "../types";

export const PAGE_SIZE = 20;

export function isLive(v: Vacancy, now: number): boolean {
  return v.status === "PUBLISHED" && new Date(v.expiresAt).getTime() > now;
}

export function isHiddenNow(v: Vacancy, fb: JobFeedback | undefined): boolean {
  if (!fb) return false;
  const hidden = fb.hidden && fb.hiddenMaterialRevision === v.materialRevision;
  const notInterested =
    Boolean(fb.notInterestedAt) && fb.notInterestedMaterialRevision === v.materialRevision;
  return hidden || notInterested;
}

export function monthlyPay(v: Vacancy): number | null {
  const max = v.compensationMax ?? v.compensationMin;
  if (max == null || !v.compensationPeriod) return null;
  switch (v.compensationPeriod) {
    case "MONTH":
      return max;
    case "YEAR":
      return Math.round(max / 12);
    case "HOUR":
      return max * 8 * 22;
    default:
      return null;
  }
}

const tokenize = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((t) => t.length > 1);

function haystack(v: Vacancy): string {
  const prof = PROFESSIONS.find((p) => p.code === v.professionCode);
  const ind = INDUSTRY_TERMS.find((i) => i.code === v.industryCode);
  const city = CITIES.find((c) => c.code === v.cityCode);
  return [
    v.title,
    v.hirerName,
    v.description,
    v.locality ?? "",
    prof?.label ?? "",
    ...(prof?.aliases ?? []),
    ind?.label ?? "",
    city?.label ?? "",
    ...(city?.aliases ?? []),
    ...v.skills.map((s) => s.label),
  ]
    .join(" ")
    .toLowerCase();
}

function keywordScore(v: Vacancy, keyword: string): number {
  const tokens = tokenize(keyword);
  if (!tokens.length) return 0;
  const hay = haystack(v);
  const title = v.title.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (title.includes(t)) score += 3;
    else if (hay.includes(t)) score += 1;
    else return -1; // every keyword must match somewhere
  }
  return score;
}

function experienceMatches(v: Vacancy, exp: SearchFilters["experience"]): boolean {
  const min = v.experienceMinYears ?? 0;
  switch (exp) {
    case "FRESHER":
      return v.fresherFriendly || min === 0;
    case "0-2":
      return min <= 2;
    case "2-5":
      return min >= 2 && min <= 5;
    case "5+":
      return min >= 5;
    default:
      return true;
  }
}

export function matchesFilters(v: Vacancy, f: SearchFilters, now: number): boolean {
  if (f.cityCode && v.cityCode !== f.cityCode && v.workMode !== "REMOTE") return false;
  if (f.professionCode && v.professionCode !== f.professionCode) return false;
  if (f.industryCode && v.industryCode !== f.industryCode) return false;
  if (f.workModes.length && !f.workModes.includes(v.workMode)) return false;
  if (f.employmentTypes.length && !f.employmentTypes.includes(v.employmentType)) return false;
  if (!experienceMatches(v, f.experience)) return false;
  if (f.minMonthlySalary) {
    const pay = monthlyPay(v);
    if (pay == null || pay < f.minMonthlySalary) return false;
  }
  if (f.postedWithinDays) {
    if (now - new Date(v.publishedAt).getTime() > f.postedWithinDays * 86_400_000) return false;
  }
  if (f.keyword.trim() && keywordScore(v, f.keyword) < 0) return false;
  return true;
}

// ───────────── Recommendations (explainable, rule-based) ─────────────

const JOB_TYPE_MAP: Record<string, EmploymentType> = {
  "Full-time": "FULL_TIME",
  "Part-time": "PART_TIME",
  Contract: "CONTRACT",
  Internship: "INTERNSHIP",
  Freelance: "FREELANCE",
};
const WORK_MODE_MAP: Record<string, WorkMode> = {
  Onsite: "ONSITE",
  Remote: "REMOTE",
  Hybrid: "HYBRID",
};

export interface RecommendationContext {
  details: ProfessionalDetails;
  preferences: JobPreferences;
}

export function hasPersonalisation(ctx: RecommendationContext): boolean {
  const { details: d, preferences: p } = ctx;
  return Boolean(
    p.desiredRole || p.preferredIndustry || p.preferredLocation || p.jobType || p.workMode ||
      d.designation || d.skills.length
  );
}

/** Preferred city: job preference first, then the profile location. */
export function preferredCityCode(ctx: RecommendationContext): string {
  const fromPref = ctx.preferences.preferredLocation
    ? resolveCity(ctx.preferences.preferredLocation) ?? findCityInText(ctx.preferences.preferredLocation)
    : undefined;
  if (fromPref) return fromPref.code;
  return findCityInText(ctx.details.location)?.code ?? "";
}

export function recommend(v: Vacancy, ctx: RecommendationContext): { score: number; reasons: string[] } {
  const { details: d, preferences: p } = ctx;
  const reasons: string[] = [];
  let score = 0;
  const title = v.title.toLowerCase();
  const prof = PROFESSIONS.find((x) => x.code === v.professionCode);
  const profWords = [prof?.label ?? "", ...(prof?.aliases ?? [])].map((x) => x.toLowerCase());

  const roleMatch = (role: string) => {
    const r = role.trim().toLowerCase();
    if (!r) return false;
    return title.includes(r) || profWords.some((w) => w && (w.includes(r) || r.includes(w)));
  };

  if (p.desiredRole && roleMatch(p.desiredRole)) {
    score += 6;
    reasons.push(`Matches the role you want (${p.desiredRole})`);
  } else if (d.designation && roleMatch(d.designation)) {
    score += 4;
    reasons.push(`Similar to your current role (${d.designation})`);
  }

  const vSkills = v.skills.map((s) => s.label.toLowerCase());
  const shared = d.skills.filter((s) => vSkills.includes(s.toLowerCase()));
  if (shared.length) {
    score += Math.min(6, shared.length * 2);
    reasons.push(`${shared.length} of your skills: ${shared.slice(0, 3).join(", ")}`);
  }

  const ind = resolveIndustry(p.preferredIndustry);
  if (ind && ind.code === v.industryCode) {
    score += 3;
    reasons.push(`In your preferred industry (${ind.label})`);
  }

  const city = preferredCityCode(ctx);
  if (city && v.cityCode === city) {
    score += 3;
    reasons.push(`Near your preferred location`);
  } else if (/remote/i.test(p.preferredLocation) && v.workMode === "REMOTE") {
    score += 3;
    reasons.push("Remote, as you prefer");
  }

  if (p.jobType && JOB_TYPE_MAP[p.jobType] === v.employmentType) {
    score += 2;
    reasons.push(`${p.jobType}, as you prefer`);
  }
  if (p.workMode && WORK_MODE_MAP[p.workMode] === v.workMode) {
    score += 1;
    reasons.push(`${p.workMode} work mode`);
  }

  if (d.workExperienceType === "Fresher" && v.fresherFriendly) {
    score += 2;
    reasons.push("Fresher friendly");
  }

  return { score, reasons };
}

export interface RankedVacancy {
  vacancy: Vacancy;
  score: number;
  reasons: string[];
}

export function rankVacancies(
  vacancies: Vacancy[],
  filters: SearchFilters,
  sort: SortOrder,
  ctx: RecommendationContext | null
): RankedVacancy[] {
  const ranked = vacancies.map((vacancy) => {
    const kw = filters.keyword.trim() ? Math.max(0, keywordScore(vacancy, filters.keyword)) * 2 : 0;
    const rec = ctx ? recommend(vacancy, ctx) : { score: 0, reasons: [] };
    return { vacancy, score: kw + rec.score, reasons: rec.reasons };
  });
  return ranked.sort((a, b) => {
    if (sort === "NEWEST") {
      const d = new Date(b.vacancy.publishedAt).getTime() - new Date(a.vacancy.publishedAt).getTime();
      if (d) return d;
    } else if (b.score !== a.score) {
      return b.score - a.score;
    } else {
      const d = new Date(b.vacancy.publishedAt).getTime() - new Date(a.vacancy.publishedAt).getTime();
      if (d) return d;
    }
    return Number(b.vacancy.id) - Number(a.vacancy.id);
  });
}

// ───────────── Query interpretation (taxonomy aliases; no AI) ─────────────

export interface Interpretation {
  filters: Partial<SearchFilters>;
  chips: string[];
  keyword: string;
}

/**
 * Deterministic interpreter for the search box and the "describe the job"
 * brief. Emits only allowlisted filters; unknown terms stay keywords.
 * The raw text is never stored.
 */
export function interpretQuery(text: string): Interpretation {
  const filters: Partial<SearchFilters> = {};
  const chips: string[] = [];
  let rest = ` ${text.toLowerCase().replace(/[,;]+/g, " ")} `;

  const take = (phrase: string) => {
    const p = ` ${phrase.toLowerCase()} `;
    if (rest.includes(p)) {
      rest = rest.replace(p, " ");
      return true;
    }
    return false;
  };

  for (const c of CITIES) {
    const hit = [c.label, ...(c.aliases ?? [])].sort((a, b) => b.length - a.length).find((a) => take(a));
    if (hit) {
      filters.cityCode = c.code;
      chips.push(`Location: ${c.label}`);
      break;
    }
  }
  for (const p of [...PROFESSIONS].sort((a, b) => b.label.length - a.label.length)) {
    const hit = [p.label, ...(p.aliases ?? [])].sort((a, b) => b.length - a.length).find((a) => take(a));
    if (hit) {
      filters.professionCode = p.code;
      chips.push(`Profession: ${p.label}`);
      break;
    }
  }
  const types: [string[], EmploymentType][] = [
    [["full time", "full-time", "fulltime", "permanent"], "FULL_TIME"],
    [["part time", "part-time", "parttime"], "PART_TIME"],
    [["internship", "intern"], "INTERNSHIP"],
    [["contract", "temporary"], "CONTRACT"],
    [["freelance", "freelancer"], "FREELANCE"],
  ];
  for (const [words, code] of types) {
    if (words.some((w) => take(w))) {
      filters.employmentTypes = [code];
      chips.push(`Job type: ${code.replace("_", "-").toLowerCase()}`);
      break;
    }
  }
  const modes: [string[], WorkMode][] = [
    [["work from home", "wfh", "remote", "remotely"], "REMOTE"],
    [["hybrid"], "HYBRID"],
    [["onsite", "on-site", "office"], "ONSITE"],
  ];
  for (const [words, code] of modes) {
    if (words.some((w) => take(w))) {
      filters.workModes = [code];
      chips.push(`Work mode: ${code.toLowerCase()}`);
      break;
    }
  }
  if (["fresher", "freshers", "no experience", "entry level", "first job"].some((w) => take(w))) {
    filters.experience = "FRESHER";
    chips.push("Fresher friendly");
  }
  const salary = rest.match(/(?:₹|rs\.?|inr)?\s?(\d{2,3})[,]?(\d{3})|(\d{2,3})\s?k\b/);
  if (salary) {
    const amount = salary[3] ? Number(salary[3]) * 1000 : Number(`${salary[1]}${salary[2]}`);
    if (amount >= 5000 && amount <= 500000) {
      filters.minMonthlySalary = amount;
      chips.push(`Salary from ₹${amount.toLocaleString("en-IN")}/month`);
      rest = rest.replace(salary[0], " ");
    }
  }
  for (const i of INDUSTRY_TERMS) {
    if ([i.label, ...(i.aliases ?? [])].some((a) => a.length > 2 && take(a))) {
      if (!filters.professionCode) {
        filters.industryCode = i.code;
        chips.push(`Industry: ${i.label}`);
      }
      break;
    }
  }

  const stop = new Set([
    "i", "am", "looking", "for", "a", "an", "the", "job", "jobs", "in", "at", "near", "with",
    "and", "or", "to", "of", "my", "me", "want", "need", "role", "position", "preferably",
    "work", "per", "month", "salary", "above", "minimum", "years", "year", "experience", "as",
  ]);
  const keyword = tokenize(rest)
    .filter((t) => !stop.has(t) && !/^\d+$/.test(t))
    .slice(0, 4)
    .join(" ");
  return { filters, chips, keyword };
}

export function filtersHash(f: SearchFilters): string {
  return JSON.stringify([
    f.keyword, f.cityCode, f.professionCode, f.industryCode, f.workModes, f.employmentTypes,
    f.experience, f.minMonthlySalary, f.postedWithinDays,
  ]);
}

export function resolveProfessionInput(input: string) {
  return resolveProfession(input);
}
