"use client";

import React from "react";
import type { SignupAccountType } from "@/types/auth";
import { FieldLabel } from "./buttons";
import { BuildingIcon, UserIcon } from "./icons";
import styles from "./density.module.css";

const ACCOUNT_TYPES: {
  value: SignupAccountType;
  label: string;
  description: string;
  Icon: typeof UserIcon;
}[] = [
  { value: "individual", label: "Individual", description: "Learn, build your profile & find work", Icon: UserIcon },
  { value: "organization", label: "Organization", description: "Hire talent & upskill your team", Icon: BuildingIcon },
];

export function AccountTypePicker({
  value,
  onChange,
}: {
  value: SignupAccountType;
  onChange: (type: SignupAccountType) => void;
}) {
  return (
    <>
      <FieldLabel>
        <span id="joiningAsLabel">I&apos;m joining as</span>
      </FieldLabel>
      <div
        role="radiogroup"
        aria-labelledby="joiningAsLabel"
        className="mb-(--auth-gap) grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2"
      >
        {ACCOUNT_TYPES.map(({ value: type, label, description, Icon }) => {
          const selected = type === value;
          return (
            <button
              key={type}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(type)}
              className={`flex cursor-pointer flex-col gap-1 rounded-[14px] border-[1.5px] px-3.5 py-(--auth-gap-sm) text-left transition-colors ${
                selected ? "border-[#1F6F52] bg-[#1F6F52]/[0.06]" : "border-[#E1E7E3] bg-white hover:border-[#1F6F52]/50"
              }`}
            >
              <span className="mb-0.5 flex w-full items-center justify-between">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-[9px] ${
                    selected ? "bg-[#1F6F52] text-white" : "bg-[#F1F4F2] text-[#44544D]"
                  }`}
                >
                  <Icon />
                </span>
                <span
                  className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 ${
                    selected ? "border-[#1F6F52]" : "border-[#C9D3CE]"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${selected ? "bg-[#1F6F52]" : "bg-transparent"}`} />
                </span>
              </span>
              <span className="text-sm font-bold text-[#13201C]">{label}</span>
              <span className={`${styles.optional} text-xs leading-snug text-[#5F6E68]`}>{description}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
