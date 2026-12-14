"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  downloadResumeText,
  getStoreVersion,
  listSavedProfiles,
  printResumeAsPdf,
  ResumeDocument,
  subscribeProfile,
} from "@/features/find-a-job";
import { MOCK_CANDIDATES, type TalentCandidate } from "./data/mockCandidates";

export interface HireTalentPageProps {
  /** The signed-in user's account key, to label their own profile. */
  accountKey: string;
  /** Navigate to Find a Job (to complete the candidate profile). */
  onOpenFindJob: () => void;
}

const noopSubscribe = () => () => {};

/**
 * Hire Talent: browse candidates. Profiles finished in Find a Job (stored in
 * this browser) appear here alongside sample candidates.
 */
export function HireTalentPage({ accountKey, onOpenFindJob }: HireTalentPageProps) {
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const version = useSyncExternalStore(subscribeProfile, getStoreVersion, () => 0);
  const [query, setQuery] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [selected, setSelected] = useState<TalentCandidate | null>(null);

  const saved = useMemo(
    () => (isClient && version >= 0 ? listSavedProfiles() : []),
    [isClient, version]
  );

  const ownRecord = saved.find((r) => r.accountKey === accountKey) ?? null;

  const candidates = useMemo<TalentCandidate[]>(() => {
    const fromStorage: TalentCandidate[] = saved
      // Once finished, a profile stays listed even while it is being edited.
      .filter((r) => r.completedAt && r.resume)
      .map((r) => ({
        id: `saved-${r.accountKey}`,
        isCurrentUser: r.accountKey === accountKey,
        details: r.details,
        preferences: r.preferences,
        resume: r.resume!,
      }))
      .sort((a, b) => Number(b.isCurrentUser) - Number(a.isCurrentUser));
    return [...fromStorage, ...MOCK_CANDIDATES];
  }, [saved, accountKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter((c) => {
      if (workMode && c.preferences.workMode !== workMode) return false;
      if (!q) return true;
      const haystack = [
        c.details.fullName,
        c.details.designation,
        c.details.location,
        c.preferences.desiredRole,
        c.preferences.preferredLocation,
        ...c.details.skills,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [candidates, query, workMode]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  return (
    <div className="mx-auto max-w-[1340px] p-4 sm:p-6">
      <div className="rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#176b5b]">
              Hire Talent
            </div>
            <h1 className="mt-1 text-xl font-bold text-[#183638] sm:text-2xl">Candidate profiles</h1>
            <p className="mt-1 text-sm text-[#657d7b]">
              Browse job-ready candidates with AI-generated resumes.
            </p>
          </div>
          <span className="rounded-full border border-[#bfe3d5] bg-[#e8f5ef] px-3 py-1 text-xs font-bold text-[#176b5b]">
            {filtered.length} candidate{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        {isClient && !ownRecord?.completedAt && (
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-[#f0dfa6] bg-[#fef7dc] px-3.5 py-2.5 text-xs text-[#6c4f00] sm:flex-row sm:items-center sm:justify-between">
            <span>
              {ownRecord
                ? `Your candidate profile is saved as a draft (step ${ownRecord.currentStep} of 3). Finish it to appear here.`
                : "You have not created a candidate profile yet."}
            </span>
            <button
              type="button"
              onClick={onOpenFindJob}
              className="shrink-0 cursor-pointer rounded-lg border border-[#e3c76a] bg-white px-2.5 py-1 font-semibold hover:bg-[#fff9e8]"
            >
              {ownRecord ? "Continue in Find a Job →" : "Create in Find a Job →"}
            </button>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm" aria-hidden="true">
              🔍
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by role, skill or location"
              aria-label="Search candidates"
              className="w-full rounded-[9px] border border-[#cbdad7] bg-white py-2.5 pl-9 pr-3 text-sm text-[#183638] placeholder:text-[#8ca09d] focus:border-[#176b5b] focus:outline-none"
            />
          </div>
          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            aria-label="Filter by work mode"
            className="w-full cursor-pointer rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
          >
            <option value="">All work modes</option>
            <option>Onsite</option>
            <option>Remote</option>
            <option>Hybrid</option>
            <option>Flexible (Onsite / Remote / Hybrid)</option>
          </select>
        </div>

        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((c) => (
            <li
              key={c.id}
              className={`flex flex-col rounded-2xl border p-4 ${
                c.isCurrentUser ? "border-[#176b5b] bg-[#f1faf5]" : "border-[#dce6e3] bg-white"
              }`}
            >
              <div className="flex items-start gap-3">
                {c.details.photoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local data URL
                  <img
                    src={c.details.photoDataUrl}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#d6ebe5] text-sm font-bold text-[#103438]">
                    {c.details.fullName
                      .split(/\s+/)
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-bold text-[#183638]">{c.details.fullName}</span>
                    {c.isCurrentUser && (
                      <span className="rounded-full bg-[#176b5b] px-2 py-0.5 text-[10px] font-bold text-white">
                        You
                      </span>
                    )}
                  </div>
                  <div className="truncate text-xs font-semibold text-[#176b5b]">
                    {c.details.designation}
                  </div>
                  <div className="truncate text-[11px] text-[#657d7b]">
                    📍 {c.details.location} ·{" "}
                    {c.details.workExperienceType === "Fresher" ? "Fresher" : c.details.totalExperience}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {c.details.skills.slice(0, 5).map((s) => (
                  <span
                    key={s}
                    className="rounded bg-[#e8f5ef] px-1.5 py-0.5 text-[10px] font-semibold text-[#176b5b]"
                  >
                    {s}
                  </span>
                ))}
              </div>
              {c.preferences.desiredRole && (
                <p className="mt-2 text-[11px] text-[#657d7b]">
                  Looking for <b className="text-[#183638]">{c.preferences.desiredRole}</b>
                  {c.preferences.workMode ? ` · ${c.preferences.workMode}` : ""}
                </p>
              )}
              <button
                type="button"
                onClick={() => setSelected(c)}
                className="mt-4 w-full cursor-pointer rounded-[10px] border border-[#176b5b] bg-white py-2 text-sm font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
              >
                👁 View Resume
              </button>
            </li>
          ))}
        </ul>

        {filtered.length === 0 && (
          <p className="mt-6 rounded-xl bg-[#f7faf9] px-4 py-8 text-center text-sm text-[#657d7b]">
            No candidates match your search.
          </p>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.details.fullName} resume`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-[20px] bg-white p-4 shadow-2xl sm:rounded-[20px] sm:p-6"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#1e3a5f]">Candidate Resume</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => printResumeAsPdf(selected.resume)}
                  className="cursor-pointer rounded-lg border border-[#176b5b] bg-white px-3 py-1.5 text-xs font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
                >
                  ⬇ PDF
                </button>
                <button
                  type="button"
                  onClick={() => downloadResumeText(selected.resume)}
                  className="cursor-pointer rounded-lg border border-[#176b5b] bg-white px-3 py-1.5 text-xs font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
                >
                  ⬇ TXT
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setSelected(null)}
                  className="cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-3 py-1.5 text-xs font-semibold text-[#183638] hover:border-[#176b5b]"
                >
                  ✕ Close
                </button>
              </div>
            </div>
            <ResumeDocument resume={selected.resume} />
          </div>
        </div>
      )}
    </div>
  );
}
