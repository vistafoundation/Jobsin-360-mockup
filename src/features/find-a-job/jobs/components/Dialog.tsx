"use client";

import { useEffect, useRef } from "react";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** "sheet" slides in from the right on desktop (job detail); "center" is a normal dialog. */
  variant?: "sheet" | "center";
  footer?: React.ReactNode;
  wide?: boolean;
}

/** Accessible modal in the dashboard's visual language (rounded-[20px], teal accents). */
export function Dialog({ title, onClose, children, variant = "center", footer, wide }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);

  const sheet = variant === "sheet";
  return (
    <div
      className={`fixed inset-0 z-50 flex bg-black/40 ${
        sheet ? "items-end justify-end sm:items-stretch" : "items-end justify-center sm:items-center sm:p-4"
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`flex max-h-[94vh] w-full flex-col bg-white shadow-2xl outline-none ${
          sheet
            ? "rounded-t-[20px] sm:max-h-none sm:max-w-2xl sm:rounded-none sm:rounded-l-[20px]"
            : `rounded-t-[20px] sm:rounded-[20px] ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#e5eeeb] px-4 py-3 sm:px-6">
          <h2 className="min-w-0 truncate text-lg font-bold text-[#1e3a5f]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-2.5 py-1 text-sm text-[#183638] hover:border-[#176b5b]"
          >
            ✕
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">{children}</div>
        {footer && (
          <div className="border-t border-[#e5eeeb] px-4 py-3 sm:px-6">{footer}</div>
        )}
      </div>
    </div>
  );
}
