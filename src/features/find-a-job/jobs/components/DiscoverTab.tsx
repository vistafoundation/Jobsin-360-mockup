"use client";

import { useMemo, useState } from "react";
import { btnPrimary, btnSecondary, inputClass } from "../../components/ui";
import {
  cityLabel,
  CITIES,
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_FILTERS,
  findCityInText,
  INDUSTRY_TERMS,
  industryLabel,
  POSTED_WITHIN,
  PROFESSIONS,
  professionLabel,
  resolveCity,
  WORK_MODE_LABELS,
} from "../data/taxonomy";
import { EMPTY_FILTERS } from "../services/careerStore";
import {
  filtersHash,
  interpretQuery,
  matchesFilters,
  PAGE_SIZE,
  rankVacancies,
  type RecommendationContext,
} from "../services/discoveryService";
import type {
  Application,
  CareerState,
  EmploymentType,
  SearchFilters,
  SortOrder,
  Vacancy,
  WorkMode,
} from "../types";
import { JobCard, type JobCardActions } from "./JobCard";
import { Chip, EmptyState } from "./parts";

interface DiscoverTabProps extends JobCardActions {
  live: Vacancy[];
  state: CareerState;
  ctx: RecommendationContext | null;
  profileCityCode: string;
  appByVacancy: Map<string, Application>;
  now: number;
  onChangeFilters: (filters: SearchFilters, sort?: SortOrder) => void;
  onSaveSearch: (name: string) => void;
  onDeleteSearch: (id: string) => void;
  onCompleteProfile: () => void;
}

const SALARY_OPTIONS = [10000, 15000, 20000, 30000, 50000, 75000];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function DiscoverTab(props: DiscoverTabProps) {
  const { live, state, ctx, profileCityCode, appByVacancy, now, onChangeFilters } = props;
  const filters = state.searchFilters;
  const hash = filtersHash(filters);

  const isFiltered = hash !== filtersHash(EMPTY_FILTERS);
  const ranked = useMemo(
    () =>
      rankVacancies(
        live.filter((v) => matchesFilters(v, filters, now)),
        filters,
        state.sortOrder,
        ctx
      ),
    [live, filters, state.sortOrder, ctx, now]
  );

  // Page count is keyed to the current filter set so new searches start at page 1.
  const [pageState, setPageState] = useState({ hash, pages: 1 });
  const pages = pageState.hash === hash ? pageState.pages : 1;
  const visible = ranked.slice(0, pages * PAGE_SIZE);

  const [showFilters, setShowFilters] = useState(false);
  const [showAZ, setShowAZ] = useState(false);
  const [letter, setLetter] = useState("A");

  const set = (patch: Partial<SearchFilters>) => onChangeFilters({ ...filters, ...patch });

  const industryCounts = useMemo(() => {
    const m = new Map<string, number>();
    live.forEach((v) => m.set(v.industryCode, (m.get(v.industryCode) ?? 0) + 1));
    return m;
  }, [live]);
  const professionCounts = useMemo(() => {
    const m = new Map<string, number>();
    live.forEach((v) => m.set(v.professionCode, (m.get(v.professionCode) ?? 0) + 1));
    return m;
  }, [live]);

  const activeFilterCount =
    filters.workModes.length +
    filters.employmentTypes.length +
    (filters.experience ? 1 : 0) +
    (filters.minMonthlySalary ? 1 : 0) +
    (filters.postedWithinDays ? 1 : 0);

  const personalised = Boolean(ctx) && !isFiltered && state.sortOrder === "RELEVANCE";
  const heading = personalised
    ? "Recommended for you"
    : isFiltered
      ? `${ranked.length} job${ranked.length === 1 ? "" : "s"} found`
      : "Explore all opportunities";
  const subheading = personalised
    ? "Matched using your profile and job preferences. Each card explains why it was suggested."
    : isFiltered
      ? "Results use your search and filters only."
      : "Complete your profile and job preferences to personalise this feed.";

  return (
    <div className="space-y-4">
      <SearchBar
        key={`${filters.keyword}|${filters.cityCode}`}
        filters={filters}
        profileCityCode={profileCityCode}
        onSubmit={(keyword, cityCode) => set({ keyword, cityCode })}
      />

      <SmartBrief
        onApply={(patch) => onChangeFilters({ ...EMPTY_FILTERS, ...patch })}
      />

      {/* Categories (industry) */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Job categories">
        <CategoryChip active={!filters.industryCode} onClick={() => set({ industryCode: "" })}>
          All
        </CategoryChip>
        {INDUSTRY_TERMS.filter((i) => industryCounts.get(i.code)).map((i) => (
          <CategoryChip
            key={i.code}
            active={filters.industryCode === i.code}
            onClick={() => set({ industryCode: filters.industryCode === i.code ? "" : i.code })}
          >
            {i.label} <span className="opacity-70">({industryCounts.get(i.code)})</span>
          </CategoryChip>
        ))}
      </div>

      {/* A–Z professions */}
      <div className="rounded-2xl border border-[#dce6e3] bg-white">
        <button
          type="button"
          aria-expanded={showAZ}
          onClick={() => setShowAZ((s) => !s)}
          className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold text-[#1e3a5f]"
        >
          <span>🔤 Browse professions A–Z</span>
          <span aria-hidden="true">{showAZ ? "▲" : "▼"}</span>
        </button>
        {showAZ && (
          <div className="border-t border-[#e5eeeb] px-4 py-3">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Profession initial">
              {LETTERS.map((l) => {
                const has = PROFESSIONS.some((p) => p.label.toUpperCase().startsWith(l));
                return (
                  <button
                    key={l}
                    type="button"
                    role="tab"
                    aria-selected={letter === l}
                    disabled={!has}
                    onClick={() => setLetter(l)}
                    className={`h-8 w-8 cursor-pointer rounded-lg text-xs font-bold disabled:cursor-default disabled:opacity-30 ${
                      letter === l ? "bg-[#176b5b] text-white" : "border border-[#dce6e3] text-[#183638] hover:border-[#176b5b]"
                    }`}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {PROFESSIONS.filter((p) => p.label.toUpperCase().startsWith(letter)).map((p) => {
                const count = professionCounts.get(p.code) ?? 0;
                return (
                  <li key={p.code}>
                    <button
                      type="button"
                      onClick={() => onChangeFilters({ ...EMPTY_FILTERS, professionCode: p.code })}
                      className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#e5eeeb] px-3 py-2 text-left text-sm text-[#183638] hover:border-[#176b5b]"
                    >
                      <span>{p.label}</span>
                      <span className={`text-xs ${count ? "font-bold text-[#176b5b]" : "text-[#8ca09d]"}`}>
                        {count ? `${count} job${count === 1 ? "" : "s"}` : "No openings"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Filters */}
        <aside className="rounded-2xl border border-[#dce6e3] bg-white" aria-label="Filters">
          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((s) => !s)}
            className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-sm font-bold text-[#1e3a5f] lg:cursor-default"
          >
            <span>Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}</span>
            <span className="lg:hidden" aria-hidden="true">
              {showFilters ? "▲" : "▼"}
            </span>
          </button>
          <div className={`${showFilters ? "block" : "hidden"} space-y-4 border-t border-[#e5eeeb] px-4 py-4 lg:block`}>
            <FilterGroup title="Work mode">
              {(Object.keys(WORK_MODE_LABELS) as WorkMode[]).map((m) => (
                <Check
                  key={m}
                  label={WORK_MODE_LABELS[m]}
                  checked={filters.workModes.includes(m)}
                  onChange={(on) => set({ workModes: toggle(filters.workModes, m, on) })}
                />
              ))}
            </FilterGroup>
            <FilterGroup title="Job type">
              {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((t) => (
                <Check
                  key={t}
                  label={EMPLOYMENT_TYPE_LABELS[t]}
                  checked={filters.employmentTypes.includes(t)}
                  onChange={(on) => set({ employmentTypes: toggle(filters.employmentTypes, t, on) })}
                />
              ))}
            </FilterGroup>
            <FilterGroup title="Experience">
              <select
                aria-label="Experience"
                value={filters.experience}
                onChange={(e) => set({ experience: e.target.value as SearchFilters["experience"] })}
                className={`${inputClass()} cursor-pointer`}
              >
                {EXPERIENCE_FILTERS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FilterGroup>
            <FilterGroup title="Minimum monthly salary">
              <select
                aria-label="Minimum monthly salary"
                value={filters.minMonthlySalary ?? ""}
                onChange={(e) => set({ minMonthlySalary: e.target.value ? Number(e.target.value) : null })}
                className={`${inputClass()} cursor-pointer`}
              >
                <option value="">Any salary</option>
                {SALARY_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    ₹{s.toLocaleString("en-IN")}+ / month
                  </option>
                ))}
              </select>
            </FilterGroup>
            <FilterGroup title="Date posted">
              <select
                aria-label="Date posted"
                value={filters.postedWithinDays ?? ""}
                onChange={(e) => set({ postedWithinDays: e.target.value ? Number(e.target.value) : null })}
                className={`${inputClass()} cursor-pointer`}
              >
                {POSTED_WITHIN.map((o) => (
                  <option key={o.label} value={o.value ?? ""}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FilterGroup>
            <button
              type="button"
              onClick={() => onChangeFilters({ ...EMPTY_FILTERS })}
              disabled={!isFiltered}
              className={`${btnSecondary} w-full`}
            >
              Clear all
            </button>
          </div>
        </aside>

        {/* Results */}
        <section aria-labelledby="fj-results-heading" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="fj-results-heading" className="text-lg font-bold text-[#1e3a5f]">
                {heading}
              </h2>
              <p className="text-xs text-[#657d7b]">{subheading}</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#3d5856]">
              Sort
              <select
                value={state.sortOrder}
                onChange={(e) => onChangeFilters(filters, e.target.value as SortOrder)}
                className="cursor-pointer rounded-[9px] border border-[#cbdad7] bg-white px-2 py-1.5 text-sm"
              >
                <option value="RELEVANCE">{ctx ? "Best match" : "Relevance"}</option>
                <option value="NEWEST">Newest first</option>
              </select>
            </label>
          </div>

          <ActiveFilterChips filters={filters} onChange={(f) => onChangeFilters(f)} />

          <SavedSearches
            state={state}
            canSave={isFiltered}
            onApply={(f) => onChangeFilters(f)}
            onSave={props.onSaveSearch}
            onDelete={props.onDeleteSearch}
          />

          {!ctx && !isFiltered && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#bcd3f5] bg-[#eef4ff] px-4 py-3 text-sm text-[#1e3a5f]">
              <span>You can browse every job now. Add your role and preferences for better matches.</span>
              <button type="button" onClick={props.onCompleteProfile} className="cursor-pointer font-bold text-[#2456a6] underline">
                Complete profile →
              </button>
            </div>
          )}

          {visible.length === 0 ? (
            <EmptyState
              icon="🔍"
              title="No matching jobs"
              text="Try another category, remove a filter, or search with a different word."
              action={
                isFiltered ? (
                  <button type="button" className={btnSecondary} onClick={() => onChangeFilters({ ...EMPTY_FILTERS })}>
                    Clear search and filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {visible.map(({ vacancy, reasons }) => (
                  <JobCard
                    key={vacancy.id}
                    vacancy={vacancy}
                    saved={Boolean(state.feedback[vacancy.id]?.saved)}
                    application={appByVacancy.get(vacancy.id)}
                    reasons={personalised ? reasons : undefined}
                    now={now}
                    onOpen={props.onOpen}
                    onToggleSave={props.onToggleSave}
                    onHide={props.onHide}
                    onNotInterested={props.onNotInterested}
                    onReport={props.onReport}
                  />
                ))}
              </div>
              <div className="mt-4 flex flex-col items-center gap-2 text-xs text-[#657d7b]">
                <span>
                  Showing {visible.length} of {ranked.length}
                </span>
                {visible.length < ranked.length && (
                  <button type="button" className={btnSecondary} onClick={() => setPageState({ hash, pages: pages + 1 })}>
                    Load more jobs
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function toggle<T>(list: T[], item: T, on: boolean): T[] {
  return on ? [...list.filter((x) => x !== item), item] : list.filter((x) => x !== item);
}

function CategoryChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
        active ? "border-[#176b5b] bg-[#176b5b] text-white" : "border-[#cbdad7] bg-white text-[#183638] hover:border-[#176b5b]"
      }`}
    >
      {children}
    </button>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-bold text-[#183638]">{title}</legend>
      <div className="space-y-1.5">{children}</div>
    </fieldset>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#3d5856]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 cursor-pointer accent-[#176b5b]"
      />
      {label}
    </label>
  );
}

function SearchBar({
  filters,
  profileCityCode,
  onSubmit,
}: {
  filters: SearchFilters;
  profileCityCode: string;
  onSubmit: (keyword: string, cityCode: string) => void;
}) {
  const [keyword, setKeyword] = useState(filters.keyword);
  const [city, setCity] = useState(filters.cityCode ? cityLabel(filters.cityCode) : "");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const k = keyword.trim().slice(0, 80);
    if (!city.trim()) {
      setError("");
      onSubmit(k, "");
      return;
    }
    const term = resolveCity(city) ?? findCityInText(city);
    if (!term) {
      setError(`We don't have jobs listed for “${city.trim()}” yet. Try a nearby city.`);
      return;
    }
    setError("");
    onSubmit(k, term.code);
  }

  return (
    <form onSubmit={submit} role="search" className="rounded-2xl border border-[#dce6e3] bg-white p-3 shadow-sm sm:p-4">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,240px)_auto]">
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm" aria-hidden="true">
            🔍
          </span>
          <input
            type="search"
            aria-label="Search jobs by title, skill or company"
            value={keyword}
            maxLength={80}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Job title, skill or company"
            className={`${inputClass()} pl-9`}
          />
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm" aria-hidden="true">
            📍
          </span>
          <input
            type="text"
            list="fj-city-options"
            aria-label="City"
            aria-invalid={Boolean(error) || undefined}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g. Bengaluru)"
            className={`${inputClass(Boolean(error))} pl-9`}
          />
          <datalist id="fj-city-options">
            {CITIES.map((c) => (
              <option key={c.code} value={c.label} />
            ))}
          </datalist>
        </div>
        <button type="submit" className={btnPrimary}>
          Search
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {profileCityCode && filters.cityCode !== profileCityCode && (
          <button
            type="button"
            onClick={() => onSubmit(filters.keyword, profileCityCode)}
            className="cursor-pointer font-semibold text-[#176b5b] underline"
          >
            📍 Jobs near {cityLabel(profileCityCode)} (from your profile)
          </button>
        )}
        <span className="text-[#657d7b]">Remote jobs are included in every city search.</span>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-[#c63636]">
          {error}
        </p>
      )}
    </form>
  );
}

/** Natural-language brief → explicit filters, using taxonomy rules (AI brief is pending approval). */
function SmartBrief({ onApply }: { onApply: (patch: Partial<SearchFilters>) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<ReturnType<typeof interpretQuery> | null>(null);

  return (
    <div className="rounded-2xl border border-[#d9d4f7] bg-[#f8f7ff]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span>
          <span className="block text-sm font-bold text-[#3b2fa8]">✨ Describe the job you want</span>
          <span className="block text-xs text-[#5d5a7a]">
            We turn your words into filters you can check. Rule-based matching — AI search is awaiting approval.
          </span>
        </span>
        <span aria-hidden="true" className="text-[#3b2fa8]">
          {open ? "▲" : "▼"}
        </span>
      </button>
      {open && (
        <div className="border-t border-[#e4e0fb] px-4 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim().length < 3) return;
              setResult(interpretQuery(text.slice(0, 300)));
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              aria-label="Describe the job you want"
              value={text}
              maxLength={300}
              onChange={(e) => {
                setText(e.target.value);
                setResult(null);
              }}
              placeholder="e.g. part-time teaching job in Bangalore for freshers"
              className={inputClass()}
            />
            <button type="submit" className={btnSecondary} disabled={text.trim().length < 3}>
              Suggest filters
            </button>
          </form>
          {result && (
            <div className="mt-3 rounded-xl border border-[#e4e0fb] bg-white p-3">
              {result.chips.length || result.keyword ? (
                <>
                  <p className="text-xs font-bold text-[#183638]">We understood:</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {result.chips.map((c) => (
                      <Chip key={c} tone="blue">
                        {c}
                      </Chip>
                    ))}
                    {result.keyword && <Chip>Keyword: {result.keyword}</Chip>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => {
                        onApply({ ...result.filters, keyword: result.keyword });
                        setText("");
                        setResult(null);
                        setOpen(false);
                      }}
                    >
                      Apply these filters
                    </button>
                    <button type="button" className={btnSecondary} onClick={() => setResult(null)}>
                      Edit description
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-[#657d7b]">Your description is not saved.</p>
                </>
              ) : (
                <p className="text-sm text-[#657d7b]">
                  We couldn&apos;t recognise a role, place or job type. Try words like “teacher”, “Mysuru” or “part-time”.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ActiveFilterChips({ filters, onChange }: { filters: SearchFilters; onChange: (f: SearchFilters) => void }) {
  const chips: { label: string; clear: Partial<SearchFilters> }[] = [];
  if (filters.keyword) chips.push({ label: `“${filters.keyword}”`, clear: { keyword: "" } });
  if (filters.cityCode) chips.push({ label: `📍 ${cityLabel(filters.cityCode)}`, clear: { cityCode: "" } });
  if (filters.professionCode) chips.push({ label: professionLabel(filters.professionCode), clear: { professionCode: "" } });
  if (filters.industryCode) chips.push({ label: industryLabel(filters.industryCode), clear: { industryCode: "" } });
  filters.workModes.forEach((m) =>
    chips.push({ label: WORK_MODE_LABELS[m], clear: { workModes: filters.workModes.filter((x) => x !== m) } })
  );
  filters.employmentTypes.forEach((t) =>
    chips.push({ label: EMPLOYMENT_TYPE_LABELS[t], clear: { employmentTypes: filters.employmentTypes.filter((x) => x !== t) } })
  );
  if (filters.experience) {
    chips.push({ label: EXPERIENCE_FILTERS.find((e) => e.value === filters.experience)?.label ?? "", clear: { experience: "" } });
  }
  if (filters.minMonthlySalary) {
    chips.push({ label: `₹${filters.minMonthlySalary.toLocaleString("en-IN")}+/month`, clear: { minMonthlySalary: null } });
  }
  if (filters.postedWithinDays) {
    chips.push({ label: POSTED_WITHIN.find((p) => p.value === filters.postedWithinDays)?.label ?? "", clear: { postedWithinDays: null } });
  }
  if (!chips.length) return null;
  return (
    <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Active filters">
      {chips.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={() => onChange({ ...filters, ...c.clear })}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#bfe3d5] bg-[#e8f5ef] px-2.5 py-1 text-xs font-semibold text-[#176b5b] hover:border-[#176b5b]"
          aria-label={`Remove filter ${c.label}`}
        >
          {c.label} <span aria-hidden="true">✕</span>
        </button>
      ))}
    </div>
  );
}

function SavedSearches({
  state,
  canSave,
  onApply,
  onSave,
  onDelete,
}: {
  state: CareerState;
  canSave: boolean;
  onApply: (f: SearchFilters) => void;
  onSave: (name: string) => void;
  onDelete: (id: string) => void;
}) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  if (!canSave && state.savedSearches.length === 0) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      {state.savedSearches.length > 0 && <span className="font-bold text-[#3d5856]">Saved searches:</span>}
      {state.savedSearches.map((s) => (
        <span key={s.id} className="inline-flex items-center overflow-hidden rounded-full border border-[#cbdad7] bg-white">
          <button type="button" onClick={() => onApply(s.filters)} className="cursor-pointer px-2.5 py-1 font-semibold text-[#183638] hover:bg-[#f2f7f6]">
            {s.name}
          </button>
          <button
            type="button"
            onClick={() => onDelete(s.id)}
            aria-label={`Delete saved search ${s.name}`}
            className="cursor-pointer border-l border-[#e5eeeb] px-2 py-1 text-[#657d7b] hover:text-[#c63636]"
          >
            ✕
          </button>
        </span>
      ))}
      {canSave &&
        (naming ? (
          <form
            className="inline-flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              onSave(name.trim().slice(0, 40));
              setName("");
              setNaming(false);
            }}
          >
            <input
              autoFocus
              aria-label="Saved search name"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name this search"
              className="rounded-full border border-[#cbdad7] px-2.5 py-1 text-xs focus:border-[#176b5b] focus:outline-none"
            />
            <button type="submit" className="cursor-pointer rounded-full bg-[#176b5b] px-2.5 py-1 font-bold text-white">
              Save
            </button>
            <button type="button" onClick={() => setNaming(false)} className="cursor-pointer px-1 text-[#657d7b]">
              Cancel
            </button>
          </form>
        ) : (
          state.savedSearches.length < 10 && (
            <button type="button" onClick={() => setNaming(true)} className="cursor-pointer font-bold text-[#176b5b] underline">
              ＋ Save this search
            </button>
          )
        ))}
    </div>
  );
}
