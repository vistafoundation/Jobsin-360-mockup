"use client";

import React from "react";

export const OUTLINE_BUTTON =
  "w-full cursor-pointer rounded-xl border-[1.5px] border-[#E1E7E3] bg-white text-sm font-semibold text-[#13201C] transition-colors hover:border-[#1F6F52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F6F52]";

export function PrimaryButton({
  children,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="mb-(--auth-gap-sm) flex min-h-(--auth-cta) w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border-0 bg-[#1F6F52] px-4 text-[15px] font-bold text-white shadow-[0_10px_22px_rgba(15,61,50,0.22)] transition-colors hover:bg-[#185B43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F6F52]"
    >
      {children}
    </button>
  );
}

export function OutlineButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${OUTLINE_BUTTON} min-h-(--auth-control)`}>
      {children}
    </button>
  );
}

export function TextLink({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline cursor-pointer border-0 bg-transparent p-0 font-bold text-[#1F6F52] hover:text-[#0F3D32] hover:underline"
    >
      {children}
    </button>
  );
}

export function OrDivider({ label = "or continue with" }: { label?: string }) {
  return (
    <div className="mb-(--auth-gap-sm) mt-(--auth-gap) flex items-center gap-3">
      <div className="h-px flex-1 bg-[#E6ECE8]" />
      <div className="text-xs font-semibold text-[#5F6E68]">{label}</div>
      <div className="h-px flex-1 bg-[#E6ECE8]" />
    </div>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) {
  const className = "mb-2 block text-xs font-bold text-[#44544D]";
  return htmlFor ? (
    <label htmlFor={htmlFor} className={className}>
      {children}
    </label>
  ) : (
    <div className={className}>{children}</div>
  );
}
