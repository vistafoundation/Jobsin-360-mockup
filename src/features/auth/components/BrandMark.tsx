import React from "react";

/** "J" tile + JOBSIN·360 wordmark, sized for the dark brand surfaces. */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex items-center justify-center rounded-[10px] bg-[#8FD3B4] font-[family-name:var(--font-auth-heading)] font-extrabold text-[#0C3A2E] ${
          compact ? "h-7 w-7 text-sm" : "h-9 w-9 text-lg"
        }`}
      >
        J
      </div>
      <div
        className={`font-[family-name:var(--font-auth-heading)] font-extrabold tracking-[0.2px] text-[#F3F7F4] ${
          compact ? "text-base" : "text-xl"
        }`}
      >
        JOBSIN<span className="text-[#8FD3B4]">·</span>360
      </div>
    </div>
  );
}
