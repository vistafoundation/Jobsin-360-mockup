"use client";

import type { WizardStep } from "../types";

const STEPS: { step: WizardStep; label: string }[] = [
  { step: 1, label: "Professional Details" },
  { step: 2, label: "Job Preferences" },
  { step: 3, label: "AI Resume" },
];

interface StepIndicatorProps {
  current: WizardStep;
  /** Steps the user is allowed to jump to. */
  isReachable: (step: WizardStep) => boolean;
  isDone: (step: WizardStep) => boolean;
  onSelect: (step: WizardStep) => void;
}

/** Same look as the stepper in the existing Profile Updation screen. */
export function StepIndicator({ current, isReachable, isDone, onSelect }: StepIndicatorProps) {
  return (
    <nav aria-label="Profile progress" className="mt-6 border-b border-[#e5eeeb] pb-5">
      <p className="mb-3 text-center text-xs font-semibold text-[#657d7b] md:hidden">
        Step {current} of {STEPS.length}
      </p>
      <ol className="flex items-center justify-center gap-2 md:gap-8">
        {STEPS.map(({ step, label }, index) => {
          const active = current === step;
          const done = !active && isDone(step);
          const reachable = isReachable(step);
          return (
            <li key={step} className="flex items-center gap-2 md:gap-8">
              <button
                type="button"
                onClick={() => onSelect(step)}
                disabled={!reachable}
                aria-current={active ? "step" : undefined}
                className="flex items-center gap-2 text-sm font-semibold enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    active
                      ? "bg-[#2563eb] text-white"
                      : done
                        ? "bg-[#176b5b] text-white"
                        : "bg-[#d5dde4] text-[#475569]"
                  }`}
                >
                  {done ? "✓" : step}
                </span>
                <span
                  className={`whitespace-nowrap ${active ? "inline text-[#2563eb]" : "hidden text-[#64748b] md:inline"}`}
                >
                  {label}
                </span>
              </button>
              {index < STEPS.length - 1 && (
                <span aria-hidden="true" className="h-px w-5 bg-[#d5dde4] md:w-8" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
