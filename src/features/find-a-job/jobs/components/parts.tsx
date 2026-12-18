"use client";

import { REPRESENTATION_LABELS } from "../data/taxonomy";
import type { ApplicationStage, RepresentationMode } from "../types";
import { STAGE_LABELS, STAGE_STYLES } from "../utils/jobFormat";

export function VerificationBadge({ mode }: { mode: RepresentationMode }) {
  const verified = mode !== "PERSONAL";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        verified
          ? "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]"
          : "border-[#e2d9c3] bg-[#fbf6ea] text-[#7a5b12]"
      }`}
    >
      <span aria-hidden="true">{verified ? "✓" : "👤"}</span>
      {REPRESENTATION_LABELS[mode]}
    </span>
  );
}

export function StageBadge({ stage, withdrawn }: { stage: ApplicationStage; withdrawn?: boolean }) {
  if (withdrawn) {
    return (
      <span className="inline-flex rounded-full border border-[#d7dcdb] bg-[#f2f4f4] px-2.5 py-0.5 text-[11px] font-bold text-[#5b6b69]">
        Withdrawn
      </span>
    );
  }
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STAGE_STYLES[stage]}`}>
      {STAGE_LABELS[stage]}
    </span>
  );
}

export function Chip({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "teal" | "blue" | "amber" }) {
  const tones = {
    neutral: "border-[#dce6e3] bg-[#f6f9f8] text-[#3d5856]",
    teal: "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]",
    blue: "border-[#bcd3f5] bg-[#eef4ff] text-[#2456a6]",
    amber: "border-[#f0dca8] bg-[#fdf7e6] text-[#7a5b12]",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Marks a control or panel whose behaviour is simulated in the browser. */
export function SimulatedTag({ label = "Simulated" }: { label?: string }) {
  return (
    <span
      title="No backend is connected. This behaviour is simulated in your browser for the demo."
      className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#c9b37a] bg-[#fffaf0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7a5b12]"
    >
      ⚙ {label}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: string;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#cbdad7] bg-[#fbfdfc] px-4 py-10 text-center">
      <div className="text-3xl" aria-hidden="true">
        {icon}
      </div>
      <h3 className="mt-2 text-base font-bold text-[#183638]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#657d7b]">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      {label}
    </span>
  );
}

export function CompletionRing({ percent, size = 64 }: { percent: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`Profile ${percent}% complete`} role="img">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5eeeb" strokeWidth="7" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={percent >= 100 ? "#176b5b" : "#2563eb"}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * percent) / 100}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-bold tracking-tight text-[#183638]"
        style={{ fontSize: Math.max(14, Math.round(size * 0.24)) }}
      >
        {percent}%
      </span>
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-[#f3c6c6] bg-[#fbeeee] px-3 py-2.5 text-sm text-[#b42332]">
      <span>⚠ {message}</span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="cursor-pointer text-xs font-bold" aria-label="Dismiss">
          ✕
        </button>
      )}
    </div>
  );
}
