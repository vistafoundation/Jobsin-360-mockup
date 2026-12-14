"use client";

import React from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  error?: string;
  progressStep?: number;
  isLoginLayout?: boolean;
  onReset: () => void;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  error,
  progressStep = 0,
  isLoginLayout = false,
  onReset,
  children,
}: AuthShellProps) {
  return (
    <main className="min-h-screen md:grid md:grid-cols-[340px_1fr]">
      {/* Left Brand Sidebar */}
      <aside
        className={`bg-[#103438] text-white ${
          isLoginLayout
            ? "flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 md:block md:px-[30px] md:py-[42px]"
            : "p-5 md:px-[30px] md:py-[42px]"
        }`}
      >
        <h2 className="m-0 text-[23px] font-bold tracking-tight">
          JOBSIN<span className="text-[#7ce1b9]">-360</span>
        </h2>

        <p
          className={`mt-1.5 leading-[1.7] text-[#b4d5d0] ${
            isLoginLayout ? "hidden md:block" : ""
          }`}
        >
          Learn Grow Connect
        </p>

        <div className="hidden md:block">
          <h1 className="my-5 text-[32px] font-bold leading-tight tracking-[-1px]">
            One identity.
            <br />
            More possibilities.
          </h1>
          <p className="my-3 leading-[1.7] text-[#b4d5d0]">
            Build your professional identity, learn, find opportunities and grow
            your organization.
          </p>
          <hr className="my-4 border-white/20" />
          <p className="my-3 leading-[1.7] text-[#b4d5d0]">
            Interactive onboarding demo
            <br />
            No real accounts, emails or verification requests are created.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className={`cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white text-[#183638] transition-colors hover:border-[#176b5b] ${
            isLoginLayout
              ? "px-2.5 py-[7px] text-sm md:mt-2 md:px-[18px] md:py-[13px] md:text-[15px]"
              : "mt-2 px-[18px] py-[13px]"
          }`}
        >
          Restart journey
        </button>
      </aside>

      {/* Right Interactive Content Area */}
      <section
        className={`mx-auto my-auto w-full ${
          isLoginLayout
            ? "max-w-[950px] px-[clamp(16px,3vw,40px)] py-[clamp(16px,4vh,36px)]"
            : "max-w-[850px] p-5 md:p-10"
        }`}
      >
        {progressStep > 0 && (
          <div className="mb-3">
            <small className="block text-xs font-medium text-[#657d7b]">
              ONBOARDING · {progressStep}
            </small>
            <div className="mt-1.5 h-[5px] overflow-hidden rounded-[9px] bg-[#dbe6e2]">
              <i
                className="block h-full rounded-[9px] bg-[#168b72] transition-all duration-300"
                style={{ width: `${Math.min(progressStep * 16, 100)}%` }}
              />
            </div>
          </div>
        )}

        <h1
          className={`font-bold tracking-[-1px] text-[#183638] ${
            isLoginLayout
              ? "mb-2 mt-0 text-[28px] md:text-[32px]"
              : "mb-2 text-[32px]"
          }`}
        >
          {title}
        </h1>

        <p
          className={`text-[#183638]/90 ${
            isLoginLayout ? "mb-4 mt-0" : "mb-4"
          }`}
        >
          {subtitle}
        </p>

        <div
          className={`rounded-[18px] border border-[#dce6e3] bg-white ${
            isLoginLayout
              ? "m-0 p-[clamp(16px,3vw,28px)]"
              : "my-[18px] p-[26px]"
          }`}
        >
          {children}

          {error ? (
            <p className="mt-3 text-sm font-medium text-[#a52b2b]" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
