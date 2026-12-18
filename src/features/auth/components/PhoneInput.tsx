"use client";

import React from "react";
import { COUNTRY_CODES } from "@/lib/demo-auth";
import type { CountryCode } from "@/types/auth";
import { ChevronDownIcon } from "./icons";

const COUNTRY_LABELS: Record<CountryCode, string> = {
  "+91": "IN",
  "+1": "US",
  "+44": "UK",
  "+971": "AE",
};

interface PhoneInputProps {
  id: string;
  name?: string;
  country: CountryCode;
  mobile: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onCountryChange: (country: CountryCode) => void;
  onMobileChange: (mobile: string) => void;
  onEnter?: () => void;
}

export function PhoneInput({
  id,
  name = "mobile",
  country,
  mobile,
  inputRef,
  onCountryChange,
  onMobileChange,
  onEnter,
}: PhoneInputProps) {
  return (
    <div className="flex gap-2">
      <div className="relative flex h-(--auth-control) shrink-0 items-center gap-1.5 rounded-xl border-[1.5px] border-[#E1E7E3] bg-white px-3 text-sm font-semibold text-[#13201C] focus-within:border-[#1F6F52] focus-within:shadow-[0_0_0_4px_rgba(31,111,82,0.12)]">
        <span aria-hidden="true">
          {COUNTRY_LABELS[country]} {country}
        </span>
        <ChevronDownIcon />
        <select
          name="country"
          aria-label="Country code"
          value={country}
          onChange={(e) => onCountryChange(e.target.value as CountryCode)}
          className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
        >
          {COUNTRY_CODES.map((code) => (
            <option key={code} value={code}>
              {COUNTRY_LABELS[code]} {code}
            </option>
          ))}
        </select>
      </div>

      <input
        ref={inputRef}
        id={id}
        name={name}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="Enter mobile number"
        value={mobile}
        onChange={(e) => onMobileChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
        className="h-(--auth-control) w-full min-w-0 rounded-xl border-[1.5px] border-[#E1E7E3] bg-white px-4 text-[15px] text-[#13201C] placeholder:text-[#6B7873] focus:border-[#1F6F52] focus:shadow-[0_0_0_4px_rgba(31,111,82,0.12)] focus:outline-none"
      />
    </div>
  );
}
