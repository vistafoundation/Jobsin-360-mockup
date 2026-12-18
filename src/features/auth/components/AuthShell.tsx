"use client";

import React from "react";
import { AuthIllustration } from "../illustration/AuthIllustration";
import { CompactBrandBand } from "../illustration/CompactBrandBand";
import { AuthTabs, type AuthTab } from "./AuthTabs";
import styles from "./density.module.css";

const AUTH_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap";

const FONT_VARIABLES = {
  "--font-auth-heading": "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
  "--font-auth-body": "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
} as React.CSSProperties;

interface AuthShellProps {
  title: string;
  subtitle: string;
  error?: string;
  progressStep?: number;
  /** Shows the Log in / Sign up switch above the title. */
  activeTab?: AuthTab;
  onTabChange?: (tab: AuthTab) => void;
  /** Wider form column for the onboarding steps (profile, organization setup). */
  wide?: boolean;
  children: React.ReactNode;
}

/**
 * Layout for every sign-in and onboarding step.
 * - lg and up: illustration left, form right, fixed to the screen height; only the form column scrolls.
 * - below lg: a short brand band on top and the form underneath, scrolling as one page.
 */
export function AuthShell({
  title,
  subtitle,
  error,
  progressStep = 0,
  activeTab,
  onTabChange,
  wide = false,
  children,
}: AuthShellProps) {
  return (
    <main
      className="flex min-h-dvh flex-col bg-white font-[family-name:var(--font-auth-body)] text-[#13201C] lg:h-dvh lg:flex-row lg:overflow-hidden"
      style={FONT_VARIABLES}
    >
      <link rel="stylesheet" href={AUTH_FONTS_URL} precedence="default" />

      <AuthIllustration />
      <CompactBrandBand />

      <section className="flex min-w-0 flex-1 lg:overflow-y-auto">
        <div
          className={`${styles.density} mx-auto w-full px-5 py-(--auth-pad-y) sm:px-8 lg:my-auto ${
            wide ? "max-w-[640px]" : "max-w-[500px]"
          }`}
        >
          {activeTab && onTabChange ? <AuthTabs active={activeTab} onChange={onTabChange} /> : null}

          {progressStep > 0 && (
            <div className="mb-(--auth-gap)">
              <small className="block text-xs font-semibold tracking-[0.4px] text-[#5F6E68]">
                ONBOARDING · {progressStep}
              </small>
              <div className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-[#E1E7E3]">
                <i
                  className="block h-full rounded-full bg-[#1F6F52] transition-all duration-300"
                  style={{ width: `${Math.min(progressStep * 16, 100)}%` }}
                />
              </div>
            </div>
          )}

          <h1 className="mb-1 mt-0 font-[family-name:var(--font-auth-heading)] text-(length:--auth-title) font-extrabold leading-[1.2] tracking-[-0.3px] text-[#13201C]">
            {title}
          </h1>
          <p className="mb-(--auth-gap) mt-0 text-sm leading-normal text-[#5F6E68]">{subtitle}</p>

          {children}

          {error ? (
            <p className="mb-0 mt-3 rounded-[10px] bg-[#FBEEEE] px-3 py-2.5 text-sm font-medium text-[#A52B2B]" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
