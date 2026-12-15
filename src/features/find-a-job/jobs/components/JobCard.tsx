"use client";

import { useEffect, useRef, useState } from "react";
import { cityLabel } from "../data/taxonomy";
import type { Application, Vacancy } from "../types";
import {
  employmentLabel,
  formatExperience,
  formatPay,
  initials,
  timeAgo,
  workModeLabel,
} from "../utils/jobFormat";
import { Chip, StageBadge, VerificationBadge } from "./parts";

export interface JobCardActions {
  onOpen: (v: Vacancy) => void;
  onToggleSave: (v: Vacancy) => void;
  onHide: (v: Vacancy) => void;
  onNotInterested: (v: Vacancy) => void;
  onReport: (v: Vacancy) => void;
}

interface JobCardProps extends JobCardActions {
  vacancy: Vacancy;
  saved: boolean;
  application?: Application;
  reasons?: string[];
  now: number;
  meta?: React.ReactNode;
}

export function JobCard({
  vacancy: v,
  saved,
  application,
  reasons,
  now,
  meta,
  onOpen,
  onToggleSave,
  onHide,
  onNotInterested,
  onReport,
}: JobCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  const menuItem =
    "block w-full cursor-pointer px-3 py-2 text-left text-sm text-[#183638] hover:bg-[#f2f7f6]";

  return (
    <article
      className="flex min-w-0 flex-col rounded-2xl border border-[#dce6e3] bg-white p-4 shadow-sm transition hover:border-[#9fc5bb] hover:shadow"
      aria-label={`${v.title} at ${v.hirerName}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ef] text-sm font-bold text-[#176b5b]">
          {initials(v.hirerName)}
        </div>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpen(v)}
            className="block cursor-pointer text-left text-[15px] font-bold leading-snug text-[#1e3a5f] hover:underline"
          >
            {v.title}
          </button>
          <div className="mt-0.5 truncate text-sm text-[#3d5856]">{v.hirerName}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleSave(v)}
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved jobs" : "Save job"}
            title={saved ? "Saved" : "Save"}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border text-base ${
              saved ? "border-[#f3c6c6] bg-[#fbeeee] text-[#c63636]" : "border-[#dce6e3] text-[#657d7b] hover:border-[#176b5b]"
            }`}
          >
            {saved ? "♥" : "♡"}
          </button>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="More actions"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#dce6e3] text-[#657d7b] hover:border-[#176b5b]"
            >
              ⋯
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-xl border border-[#dce6e3] bg-white py-1 shadow-lg">
                <button role="menuitem" type="button" className={menuItem} onClick={() => { setMenuOpen(false); onHide(v); }}>
                  🙈 Hide job
                </button>
                <button role="menuitem" type="button" className={menuItem} onClick={() => { setMenuOpen(false); onNotInterested(v); }}>
                  👎 Not interested
                </button>
                <button role="menuitem" type="button" className={`${menuItem} text-[#b42332]`} onClick={() => { setMenuOpen(false); onReport(v); }}>
                  ⚑ Report job
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <VerificationBadge mode={v.representationMode} />
        {application && <StageBadge stage={application.stage} withdrawn={application.state === "WITHDRAWN"} />}
      </div>

      <div className="mt-3 space-y-1 text-sm text-[#3d5856]">
        <div>
          📍 {v.locality ? `${v.locality}, ` : ""}
          {cityLabel(v.cityCode)} · {workModeLabel(v)}
        </div>
        <div>💼 {employmentLabel(v)} · {formatExperience(v)}</div>
        <div className="font-semibold text-[#183638]">💰 {formatPay(v)}</div>
      </div>

      {reasons && reasons.length > 0 && (
        <div className="mt-3 rounded-lg bg-[#f2f8f6] px-2.5 py-2 text-xs text-[#245d52]">
          <span className="font-bold">Why this job: </span>
          {reasons.slice(0, 2).join(" · ")}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#657d7b]">
          {meta ?? <span>Posted {timeAgo(v.publishedAt, now)}</span>}
          {v.openings > 1 && <Chip>{v.openings} openings</Chip>}
        </div>
        <button
          type="button"
          onClick={() => onOpen(v)}
          className="cursor-pointer rounded-[9px] border border-[#176b5b] px-3 py-1.5 text-xs font-bold text-[#176b5b] hover:bg-[#eaf5f1]"
        >
          View job
        </button>
      </div>
    </article>
  );
}
