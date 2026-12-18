"use client";

import React from "react";

export type AuthTab = "login" | "signup";

const TABS: { value: AuthTab; label: string }[] = [
  { value: "login", label: "Log in" },
  { value: "signup", label: "Sign up" },
];

export function AuthTabs({ active, onChange }: { active: AuthTab; onChange: (tab: AuthTab) => void }) {
  return (
    <div role="tablist" aria-label="Log in or sign up" className="mb-(--auth-gap) flex rounded-xl bg-[#F1F4F2] p-1">
      {TABS.map((tab) => {
        const selected = tab.value === active;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={`min-h-(--auth-tab) flex-1 cursor-pointer rounded-[9px] border-0 text-sm font-bold transition-colors ${
              selected
                ? "bg-white text-[#13201C] shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
                : "bg-transparent text-[#5F6E68] hover:text-[#13201C]"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
