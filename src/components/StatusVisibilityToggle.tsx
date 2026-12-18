"use client";

import { useId } from "react";

export type StatusVisibility = "public" | "private";

export interface StatusVisibilityToggleProps {
  /** e.g. "Open to work", "Hiring" */
  label: string;
  enabled: boolean;
  visibility: StatusVisibility;
  onChange: (fields: { enabled?: boolean; visibility?: StatusVisibility }) => void;
  /** Explanation shown under the selector for each visibility. */
  hints: Record<StatusVisibility, string>;
  /** Prompt shown while the status is off. */
  offHint: string;
  className?: string;
  /** "dark" for the green hero banners, "light" for white cards. */
  tone?: "dark" | "light";
}

const TONES = {
  dark: {
    box: "text-white",
    on: "bg-white/15 ring-1 ring-[#7fd1b3]/60",
    off: "bg-white/10 ring-1 ring-white/10",
    dotOff: "bg-white/40",
    track: "bg-white/25",
    focus: "focus-visible:outline-white",
    group: "bg-black/15",
    selected: "bg-white text-[#0f4c42] shadow-sm",
    idle: "text-[#d7ece6] hover:bg-white/10",
    hint: "text-[#d7ece6]",
  },
  light: {
    box: "text-[#183638]",
    on: "bg-[#f2fbf7] ring-1 ring-[#bfe3d5]",
    off: "bg-white ring-1 ring-[#dce6e3]",
    dotOff: "bg-[#c4d2cf]",
    track: "bg-[#c4d2cf]",
    focus: "focus-visible:outline-[#176b5b]",
    group: "bg-[#e8f0ee]",
    selected: "bg-[#176b5b] text-white shadow-sm",
    idle: "text-[#3d5856] hover:bg-white",
    hint: "text-[#657d7b]",
  },
} as const;

const OPTIONS: { value: StatusVisibility; label: string }[] = [
  { value: "public", label: "Public" },
  { value: "private", label: "Private" },
];

/**
 * On/off status with Public/Private visibility, styled for the dark green hero banners.
 * Visibility is only offered while the status is on.
 */
export function StatusVisibilityToggle({
  label,
  enabled,
  visibility,
  onChange,
  hints,
  offHint,
  className = "",
  tone = "dark",
}: StatusVisibilityToggleProps) {
  const labelId = useId();
  const t = TONES[tone];
  return (
    <div
      className={`flex min-w-[240px] flex-col justify-center gap-2 rounded-2xl px-4 py-3 transition ${t.box} ${enabled ? t.on : t.off} ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={`h-2 w-2 rounded-full ${enabled ? "bg-[#4ade80] shadow-[0_0_0_3px_rgba(74,222,128,0.25)]" : t.dotOff}`}
          />
          <span id={labelId} className="text-sm font-semibold">
            {label}
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby={labelId}
          onClick={() => onChange({ enabled: !enabled })}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 ${t.focus} ${
            enabled ? "bg-[#22c55e]" : t.track
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
              enabled ? "translate-x-[22px]" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      {enabled ? (
        <>
          <div role="radiogroup" aria-label={`Who can see your ${label.toLowerCase()} status`} className={`grid grid-cols-2 gap-1 rounded-xl p-1 ${t.group}`}>
            {OPTIONS.map((o) => {
              const selected = o.value === visibility;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChange({ visibility: o.value })}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    selected ? t.selected : t.idle
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
          <p className={`text-[11px] leading-snug ${t.hint}`}>{hints[visibility]}</p>
        </>
      ) : (
        <p className={`text-[11px] leading-snug ${t.hint}`}>{offHint}</p>
      )}
    </div>
  );
}
