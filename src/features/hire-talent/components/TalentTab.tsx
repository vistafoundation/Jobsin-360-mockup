"use client";

import { AiSearchBar } from "@/components/AiSearchBar";
import { useMemo, useState } from "react";
import { CITIES, PROFESSIONS, findCityInText, resolveCity, resolveProfession } from "@/features/find-a-job/jobs/data/taxonomy";
import { TALENT_POOL } from "../data/mockCandidates";
import { EXPERIENCE_LEVEL_MIN, HIRING_WORK_MODES, SKILL_SUGGESTIONS } from "../data/options";
import { EMPTY_TALENT_FILTERS, withScoped } from "../services/htStore";
import { searchTalent, type TalentSort } from "../services/talentService";
import type { HiringRequirements, TalentFilters } from "../types";
import type { Hub } from "./hubContext";
import { btnOutline, btnSecondary, btnSmall, Chip, inputClass } from "./ui";
import { VideoResumesTab } from "./VideoResumesTab";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** Rule-based interpretation of a free-text brief into filters (no AI, no ranking). */
export function interpretBrief(text: string): { filters: Partial<TalentFilters>; chips: string[] } {
  const q = ` ${text.toLowerCase().replace(/[^a-z0-9+ ]+/g, " ")} `;
  const filters: Partial<TalentFilters> = {};
  const chips: string[] = [];
  const profession = PROFESSIONS.find((p) => [p.label, ...(p.aliases ?? [])].some((a) => q.includes(` ${a.toLowerCase()} `) || q.includes(` ${a.toLowerCase()}s `)));
  if (profession) {
    filters.profession = profession.code;
    chips.push(`Profession: ${profession.label}`);
  }
  const city = findCityInText(text);
  if (city) {
    filters.city = city.code;
    chips.push(`City: ${city.label}`);
  }
  const years = q.match(/ (\d{1,2})\s*\+?\s*(years|year|yrs|yr) /);
  if (years) {
    filters.minExperience = Number(years[1]);
    chips.push(`Min. experience: ${years[1]} years`);
  } else if (q.includes(" fresher")) {
    filters.minExperience = 0;
    chips.push("Freshers welcome");
  }
  const skills = SKILL_SUGGESTIONS.filter((s) => q.includes(` ${s.toLowerCase()} `));
  if (skills.length) {
    filters.skills = skills;
    chips.push(`Skills: ${skills.join(", ")}`);
  }
  const mode = HIRING_WORK_MODES.find((m) => q.includes(` ${m.toLowerCase()} `));
  if (mode) {
    filters.workMode = mode;
    chips.push(`Work mode: ${mode}`);
  }
  if (q.includes(" immediate")) {
    filters.availability = "Immediate joiner";
    chips.push("Immediate joiners");
  }
  return { filters, chips };
}

export function filtersFromRequirements(r: HiringRequirements): TalentFilters {
  const p = r.preferences;
  return {
    ...EMPTY_TALENT_FILTERS,
    profession: resolveProfession(r.lookingFor)?.code ?? "",
    keyword: !resolveProfession(r.lookingFor) && r.lookingFor ? r.lookingFor : "",
    city: resolveCity(p.preferredLocation)?.code ?? findCityInText(p.preferredLocation)?.code ?? "",
    skills: p.skills,
    minExperience: p.experienceLevel ? EXPERIENCE_LEVEL_MIN[p.experienceLevel] ?? null : null,
    workMode: p.workMode,
    availability: p.availability === "Immediate joiner" ? "Immediate joiner" : "",
  };
}

export function TalentTab({ hub, paused }: { hub: Hub; paused: boolean }) {
  const { api, accountKey, scope, data } = hub;
  const filters = data.filters;
  const [letter, setLetter] = useState("A");
  const [sort, setSort] = useState<TalentSort>("ACTIVE");
  const [skillDraft, setSkillDraft] = useState("");

  const setFilters = (next: TalentFilters) => {
    api.commit((s) => withScoped(s, scope.contextId, (d) => ({ ...d, filters: next })));
  };
  const patch = (p: Partial<TalentFilters>) => setFilters({ ...filters, ...p });

  const results = useMemo(
    () => searchTalent(accountKey, api.state, scope, filters, sort, TALENT_POOL.length, true),
    [accountKey, api.state, scope, filters, sort]
  );
  const reqFilters = filtersFromRequirements(api.state.profile.requirements);
  const hasRequirements = api.state.profile.status === "COMPLETED" && JSON.stringify(reqFilters) !== JSON.stringify(EMPTY_TALENT_FILTERS);
  const usingRequirements = hasRequirements && JSON.stringify(reqFilters) === JSON.stringify(filters);
  const activeCount = [filters.keyword, filters.profession, filters.city, filters.workMode, filters.availability].filter(Boolean).length + filters.skills.length + (filters.minExperience != null ? 1 : 0);
  return (
    <div className="space-y-4">
      <section aria-labelledby="talent-search-heading" className="rounded-xl border border-[#dce6e3] px-4 py-3">
        <h3 id="talent-search-heading" className="text-sm font-semibold text-[#176b5b]">Search and filter video resumes{activeCount > 0 ? ` (${activeCount})` : ""}</h3>
        <div className="mt-3 space-y-4">
          <AiSearchBar
            placeholder="Describe who you're looking for — e.g. accountant in Hubballi with 3 years of experience"
            examples={["Maths teacher in Bengaluru", "Video editor, fresher", "Immediate joiner accountant"]}
            onSearch={(text) => {
              const r = interpretBrief(text);
              const found = Object.keys(r.filters).length > 0;
              setFilters({ ...EMPTY_TALENT_FILTERS, ...r.filters, keyword: found ? "" : text.slice(0, 80) });
              return found ? r.chips : [`“${text}”`];
            }}
            onClear={() => setFilters(EMPTY_TALENT_FILTERS)}
            aside={
              hasRequirements ? (
                <button type="button" className={usingRequirements ? btnSecondary : btnOutline} onClick={() => setFilters(reqFilters)} disabled={usingRequirements}>
                  {usingRequirements ? "✓ Matching your requirement" : "Use my hiring requirements"}
                </button>
              ) : undefined
            }
          />

          {/* Refine */}
          <section className="rounded-2xl border border-[#dce6e3] bg-white p-4">
            <h4 className="text-xs font-semibold text-[#6b7280]">Refine</h4>
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
              <select aria-label="Profession" value={filters.profession} onChange={(e) => patch({ profession: e.target.value })} className={`${inputClass()} cursor-pointer`}>
                <option value="">All professions</option>
                {PROFESSIONS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.label}
                  </option>
                ))}
              </select>
              <select aria-label="Location" value={filters.city} onChange={(e) => patch({ city: e.target.value })} className={`${inputClass()} cursor-pointer`}>
                <option value="">All locations</option>
                {CITIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Minimum experience"
                value={filters.minExperience ?? ""}
                onChange={(e) => patch({ minExperience: e.target.value === "" ? null : Number(e.target.value) })}
                className={`${inputClass()} cursor-pointer`}
              >
                <option value="">Any experience</option>
                {[0, 1, 2, 3, 5, 8].map((y) => (
                  <option key={y} value={y}>
                    {y === 0 ? "Freshers & above" : `${y}+ years`}
                  </option>
                ))}
              </select>
              <select aria-label="Work mode" value={filters.workMode} onChange={(e) => patch({ workMode: e.target.value })} className={`${inputClass()} cursor-pointer`}>
                <option value="">Any work mode</option>
                {HIRING_WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select aria-label="Availability" value={filters.availability} onChange={(e) => patch({ availability: e.target.value })} className={`${inputClass()} cursor-pointer`}>
                <option value="">Any availability</option>
                <option value="Immediate joiner">Immediate joiners</option>
              </select>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = skillDraft.trim();
                  if (v && !filters.skills.some((s) => s.toLowerCase() === v.toLowerCase())) patch({ skills: [...filters.skills, v] });
                  setSkillDraft("");
                }}
              >
                <input
                  list="ht-skill-options"
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  placeholder="+ Skill (Enter)"
                  aria-label="Add skill filter"
                  className={inputClass()}
                />
                <datalist id="ht-skill-options">
                  {SKILL_SUGGESTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </form>
            </div>
            {(filters.skills.length > 0 || activeCount > 0) && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {filters.skills.map((s) => (
                  <button key={s} type="button" className="cursor-pointer" onClick={() => patch({ skills: filters.skills.filter((x) => x !== s) })} aria-label={`Remove skill ${s}`}>
                    <Chip tone="teal">{s} ✕</Chip>
                  </button>
                ))}
                {activeCount > 0 && (
                  <button type="button" className="cursor-pointer text-xs font-semibold text-[#b42332] hover:underline" onClick={() => setFilters(EMPTY_TALENT_FILTERS)}>
                    Clear all filters
                  </button>
                )}
              </div>
            )}

            <div className="mt-3">
              <h4 className="text-xs font-semibold text-[#176b5b]">Explore professions A–Z</h4>
              <div className="mt-2 flex flex-wrap gap-1">
                {LETTERS.map((l) => {
                  const has = PROFESSIONS.some((p) => p.label.toUpperCase().startsWith(l));
                  return (
                    <button
                      key={l}
                      type="button"
                      disabled={!has}
                      onClick={() => setLetter(l === letter ? "" : l)}
                      className={`h-7 w-7 cursor-pointer rounded-md border text-xs font-bold disabled:cursor-not-allowed disabled:opacity-30 ${
                        letter === l ? "border-[#0f4c42] bg-[#0f4c42] text-white" : "border-[#dce6e3] bg-white text-[#3d5856]"
                      }`}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>
              {letter && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PROFESSIONS.filter((p) => p.label.toUpperCase().startsWith(letter)).map((p) => (
                    <button key={p.code} type="button" className={btnSmall} onClick={() => patch({ profession: p.code })}>
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-[#3d5856]">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as TalentSort)} className={`${inputClass()} w-auto cursor-pointer py-1.5`}>
                <option value="ACTIVE">Recently active</option>
                <option value="EXPERIENCE">Most experience</option>
                <option value="NAME">Name A–Z</option>
              </select>
            </label>
          </div>
        </div>
      </section>
      <VideoResumesTab key={JSON.stringify([filters, sort])} hub={hub} candidates={results.items} paused={paused} />
    </div>
  );
}
