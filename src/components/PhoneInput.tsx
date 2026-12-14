"use client";

import React from "react";
import { COUNTRY_CODES } from "@/lib/demo-auth";
import type { CountryCode } from "@/types/auth";

interface PhoneInputProps {
  id: string;
  name?: string;
  country: CountryCode;
  mobile: string;
  compact?: boolean;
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
  compact = false,
  inputRef,
  onCountryChange,
  onMobileChange,
  onEnter,
}: PhoneInputProps) {
  return (
    <div className="flex gap-2">
      <div className="relative flex flex-[0_0_90px] items-center justify-between rounded-[9px] border border-[#cbdad7] bg-white px-3 text-[#183638] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#176b5b]">
        <span aria-hidden="true">{country}</span>
        <span
          aria-hidden="true"
          className="pointer-events-none h-1.5 w-1.5 -translate-y-0.5 rotate-45 border-b-[1.5px] border-r-[1.5px] border-current"
        />
        <select
          name="country"
          aria-label="Country code"
          value={country}
          onChange={(e) => onCountryChange(e.target.value as CountryCode)}
          className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
        >
          {COUNTRY_CODES.map((code) => (
            <option key={code} value={code}>
              {code}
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
        className={`w-full min-w-0 rounded-[9px] border border-[#cbdad7] bg-white text-[#183638] focus:border-[#176b5b] focus:outline-none ${
          compact ? "min-h-[44px] px-3 py-[9px]" : "p-3"
        }`}
      />
    </div>
  );
}
