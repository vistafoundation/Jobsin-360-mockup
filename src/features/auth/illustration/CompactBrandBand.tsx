import React from "react";
import { BrandMark } from "../components/BrandMark";
import { OrbitEmblem } from "./OrbitEmblem";

/** Phones and tablets (below lg): a short green band in place of the full illustration. */
export function CompactBrandBand() {
  return (
    <header className="relative overflow-hidden bg-[#0C3A2E] bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:22px_22px] px-5 py-5 text-[#F3F7F4] sm:px-8 sm:py-7 lg:hidden">
      <div className="mx-auto flex max-w-[600px] items-center justify-between gap-4">
        <div className="min-w-0">
          <BrandMark compact />
          <p className="mb-0 mt-3 font-[family-name:var(--font-auth-heading)] text-[22px] font-extrabold leading-tight tracking-[-0.3px] sm:text-[28px]">
            Learn. Build. Get hired.
          </p>
          <p className="mb-0 mt-1.5 hidden text-sm leading-relaxed text-[#F3F7F4]/80 sm:block">
            Courses, a standout profile, an AI resume and work that fits you.
          </p>
        </div>
        <div className="hidden min-[360px]:block">
          <div className="sm:hidden">
            <OrbitEmblem size={76} />
          </div>
          <div className="hidden sm:block">
            <OrbitEmblem size={104} />
          </div>
        </div>
      </div>
    </header>
  );
}
