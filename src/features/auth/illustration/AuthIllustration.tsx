"use client";

import React from "react";
import { BrandMark } from "../components/BrandMark";
import { OrbitBackdrop } from "./OrbitBackdrop";
import { OrbitEmblem } from "./OrbitEmblem";
import { ShowcaseCards, STAGE } from "./ShowcaseCards";
import { useFitScale } from "./useFitScale";

export const JOURNEY_STEPS = ["Learn skills", "Build profile", "AI resume", "Find work"];

/** Left half of the auth screens on laptops and desktops (lg and up). */
export function AuthIllustration() {
  // Extra room around the stage for the outer orbit and card shadows.
  const { ref, scale } = useFitScale<HTMLDivElement>(STAGE.width + 40, STAGE.height + 40, 1.5);

  return (
    <aside
      aria-hidden="true"
      className="relative hidden h-dvh min-w-0 flex-col gap-[clamp(12px,3vh,28px)] overflow-hidden bg-[#0C3A2E] bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:22px_22px] px-[clamp(28px,3.6vw,56px)] py-[clamp(20px,4.5vh,44px)] text-[#F3F7F4] lg:flex lg:w-[48%] xl:w-[54%]"
    >
      <div className="relative z-[2]">
        <BrandMark />
      </div>

      {/* Scaled stage: emblem in the centre, cards in two aligned columns */}
      <div ref={ref} className="relative z-[1] min-h-0 flex-1">
        <div
          className="absolute left-1/2 top-1/2 transition-opacity duration-300"
          style={{
            width: STAGE.width,
            height: STAGE.height,
            transform: `translate(-50%, -50%) scale(${scale ?? 1})`,
            opacity: scale === null ? 0 : 1,
          }}
        >
          <OrbitBackdrop />
          <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: STAGE.centerY }}>
            <OrbitEmblem size={164} />
          </div>
          <div
            className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFC56E] px-3 py-1.5 text-xs font-extrabold text-[#3A2A08] shadow-[0_8px_18px_rgba(0,0,0,0.25)]"
            style={{ top: STAGE.centerY + 96 }}
          >
            Your 360° career hub
          </div>
          <ShowcaseCards />
        </div>
      </div>

      <div className="relative z-[2] max-w-[560px]">
        <p className="mb-[clamp(8px,1.6vh,14px)] mt-0 font-[family-name:var(--font-auth-heading)] text-[clamp(28px,min(3vw,5.2vh),42px)] font-extrabold leading-[1.12] tracking-[-0.5px]">
          Learn. Build. Get hired.
        </p>
        <p className="mb-[clamp(12px,2.4vh,22px)] mt-0 text-[15px] leading-relaxed text-[#F3F7F4]/80 xl:text-base [@media(max-height:640px)]:hidden">
          Take courses, build a standout profile, create your resume with AI, and find work that fits you.
        </p>
        <div className="flex flex-wrap gap-2.5">
          {JOURNEY_STEPS.map((label, index) => (
            <div
              key={label}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] py-[5px] pl-[5px] pr-3 text-[13px] font-semibold"
            >
              <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#8FD3B4] text-[11px] font-extrabold text-[#0C3A2E]">
                {index + 1}
              </span>
              {label}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
