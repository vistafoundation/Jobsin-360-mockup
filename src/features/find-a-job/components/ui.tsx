"use client";

/**
 * Small presentational helpers for the Find a Job feature.
 * Class names mirror the existing dashboard styling (ProfileUpdateView,
 * DashboardShell) so the new screens look native — no global CSS is added.
 */

import React from "react";

export const inputClass = (hasError?: boolean) =>
  `w-full rounded-[9px] border bg-white px-3 py-2.5 text-sm text-[#183638] placeholder:text-[#8ca09d] focus:outline-none ${
    hasError
      ? "border-[#c63636] focus:border-[#c63636]"
      : "border-[#cbdad7] focus:border-[#176b5b]"
  }`;

export const btnPrimary =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#0f4c42] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b3831] disabled:cursor-not-allowed disabled:opacity-60";

export const btnTeal =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#176b5b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#115447] disabled:cursor-not-allowed disabled:opacity-60";

export const btnSecondary =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#cbdad7] bg-white px-5 py-2.5 text-sm font-semibold text-[#183638] transition hover:border-[#176b5b] disabled:cursor-not-allowed disabled:opacity-60";

export const btnOutline =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#176b5b] bg-white px-5 py-2.5 text-sm font-semibold text-[#176b5b] transition hover:bg-[#eaf5f1] disabled:cursor-not-allowed disabled:opacity-60";

export function RequiredMark() {
  return <span className="text-[#c63636]">*</span>;
}

export function OptionalMark() {
  return <span className="font-semibold text-[#176b5b]">(Optional)</span>;
}

interface FieldProps {
  id: string;
  label: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Field({ id, label, error, hint, children, className }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-bold text-[#183638]">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-[#657d7b]">{hint}</p>
      ) : null}
    </div>
  );
}

interface SectionCardProps {
  icon: string;
  title: string;
  badge?: "mandatory" | "optional";
  description?: string;
  children: React.ReactNode;
}

export function SectionCard({ icon, title, badge, description, children }: SectionCardProps) {
  return (
    <section className="rounded-2xl border border-[#dce6e3] p-4 sm:p-5">
      <div className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg" aria-hidden="true">
            {icon}
          </span>
          <h2 className="text-lg font-bold text-[#1e3a5f]">{title}</h2>
          {badge === "mandatory" && (
            <span className="rounded-full bg-[#fbeeee] px-2.5 py-0.5 text-[11px] font-bold text-[#c63636]">
              (Mandatory)
            </span>
          )}
          {badge === "optional" && (
            <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[11px] font-bold text-[#176b5b]">
              (Optional)
            </span>
          )}
        </div>
        {description && <p className="mt-1 text-xs text-[#657d7b]">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Toast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-[#103438] px-4 py-3 text-sm font-medium text-white shadow-lg sm:left-auto sm:right-5 sm:translate-x-0"
    >
      {message}
    </div>
  );
}

/** Text input with a native suggestion list (works as a searchable dropdown). */
export function SuggestInput({
  id,
  value,
  onChange,
  options,
  placeholder,
  maxLength,
  hasError,
  icon,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  maxLength?: number;
  hasError?: boolean;
  icon?: string;
}) {
  return (
    <div className="relative">
      {icon && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm" aria-hidden="true">
          {icon}
        </span>
      )}
      <input
        id={id}
        type="text"
        list={`${id}-options`}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass(hasError)} ${icon ? "pl-9" : ""}`}
      />
      <datalist id={`${id}-options`}>
        {options.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
    </div>
  );
}

export function SelectInput({
  id,
  value,
  onChange,
  options,
  placeholder,
  hasError,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  hasError?: boolean;
}) {
  return (
    <select
      id={id}
      value={value}
      aria-invalid={hasError || undefined}
      aria-describedby={hasError ? `${id}-error` : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass(hasError)} cursor-pointer ${value ? "" : "text-[#8ca09d]"}`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt} value={opt} className="text-[#183638]">
          {opt}
        </option>
      ))}
    </select>
  );
}
