"use client";

/**
 * Hire Talent UI kit. Reuses (imports, never modifies) the Find a Job
 * primitives so both features share the dashboard's look, and adds a few
 * Hire Talent-specific pieces.
 */

import { useCallback, useRef, useState } from "react";
import { Dialog } from "@/features/find-a-job/jobs/components/Dialog";
import { STATUS_LABELS, STATUS_STYLES } from "../services/vacancyService";
import type { OperationState, VacancyStatus } from "../types";

export {
  inputClass,
  btnPrimary,
  btnTeal,
  btnSecondary,
  btnOutline,
  RequiredMark,
  OptionalMark,
  Field,
  SectionCard,
  Toast,
  SuggestInput,
  SelectInput,
} from "@/features/find-a-job/components/ui";
export { SkillsInput } from "@/features/find-a-job/components/SkillsInput";
export {
  VerificationBadge,
  StageBadge,
  Chip,
  SimulatedTag,
  EmptyState,
  Spinner,
  CompletionRing,
  ErrorBanner,
} from "@/features/find-a-job/jobs/components/parts";
export { Dialog };

export const btnSmall =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#cbdad7] bg-white px-3 py-1.5 text-xs font-semibold text-[#183638] transition hover:border-[#176b5b] disabled:cursor-not-allowed disabled:opacity-50";
export const btnSmallPrimary =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0f4c42] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0b3831] disabled:cursor-not-allowed disabled:opacity-50";
export const btnSmallDanger =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#f3c6c6] bg-white px-3 py-1.5 text-xs font-semibold text-[#b42332] transition hover:bg-[#fbeeee] disabled:cursor-not-allowed disabled:opacity-50";
export const cardClass = "rounded-[20px] border border-[#dce6e3] bg-white p-4 shadow-sm sm:p-5";

export function VacancyStatusBadge({ status }: { status: VacancyStatus }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

const OP_STYLES: Record<OperationState, string> = {
  RESERVED: "border-[#f0dca8] bg-[#fdf7e6] text-[#7a5b12]",
  COMPLETED: "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]",
  FAILED: "border-[#f3c6c6] bg-[#fbeeee] text-[#b42332]",
  COMPENSATED: "border-[#bcd3f5] bg-[#eef4ff] text-[#2456a6]",
};
const OP_LABELS: Record<OperationState, string> = {
  RESERVED: "Pending",
  COMPLETED: "Successful",
  FAILED: "Failed",
  COMPENSATED: "Failed · refunded",
};

export function OperationBadge({ state }: { state: OperationState }) {
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${OP_STYLES[state]}`}>{OP_LABELS[state]}</span>;
}

export function StatTile({ label, value, hint, onClick }: { label: string; value: React.ReactNode; hint?: string; onClick?: () => void }) {
  const body = (
    <>
      <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#657d7b]">{label}</span>
      <span className="mt-1 block text-xl font-bold text-[#183638]">{value}</span>
      {hint && <span className="mt-0.5 block text-[11px] text-[#657d7b]">{hint}</span>}
    </>
  );
  const cls = "rounded-2xl border border-[#dce6e3] bg-white px-3 py-3 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} cursor-pointer transition hover:border-[#176b5b]`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function InfoNote({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "amber" | "teal" }) {
  const tones = {
    neutral: "border-[#dce6e3] bg-[#f6f9f8] text-[#3d5856]",
    amber: "border-[#f0dca8] bg-[#fdf7e6] text-[#7a5b12]",
    teal: "border-[#bfe3d5] bg-[#e8f5ef] text-[#176b5b]",
  };
  return <div className={`rounded-xl border px-3 py-2.5 text-xs leading-relaxed ${tones[tone]}`}>{children}</div>;
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="inline-flex cursor-pointer items-center justify-center rounded-[10px] border border-[#cbdad7] bg-white px-5 py-2.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b]">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex cursor-pointer items-center justify-center rounded-[10px] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
              danger ? "bg-[#b42332] hover:bg-[#931c29]" : "bg-[#0f4c42] hover:bg-[#0b3831]"
            }`}
          >
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="space-y-3 text-sm text-[#3d5856]">{children}</div>
    </Dialog>
  );
}

/** Small toast helper (timer set in the event handler, not during render). */
export function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef<number | null>(null);
  const show = useCallback((text: string) => {
    setMessage(text);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 3200);
  }, []);
  return { message, show };
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
}: {
  tabs: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              on ? "border-[#0f4c42] bg-[#0f4c42] text-white" : "border-[#dce6e3] bg-white text-[#3d5856] hover:border-[#176b5b]"
            }`}
          >
            {t.label}
            {t.count != null && t.count > 0 && (
              <span className={`ml-1.5 rounded-full px-1.5 text-[10px] ${on ? "bg-white/20" : "bg-[#eaf5f1] text-[#176b5b]"}`}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", withTime ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#176b5b] to-[#0f4c42] font-bold text-white"
      style={{ width: size, height: size, fontSize: size / 2.8 }}
    >
      {initials(name)}
    </span>
  );
}
