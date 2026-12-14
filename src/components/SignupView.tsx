"use client";

import React from "react";
import { PhoneInput } from "@/components/PhoneInput";
import type { CountryCode } from "@/types/auth";

interface SignupViewProps {
  country: CountryCode;
  mobile: string;
  onCountryChange: (country: CountryCode) => void;
  onMobileChange: (mobile: string) => void;
  onSubmitMobileOtp: () => void;
  onGoEmailEntry: () => void;
  onOpenLogin: () => void;
}

export function SignupView({
  country,
  mobile,
  onCountryChange,
  onMobileChange,
  onSubmitMobileOtp,
  onGoEmailEntry,
  onOpenLogin,
}: SignupViewProps) {
  return (
    <div className="mx-auto max-w-[420px]">
      <div>
        <label
          htmlFor="welcomeMobile"
          className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
        >
          Mobile number
        </label>
        <PhoneInput
          id="welcomeMobile"
          country={country}
          mobile={mobile}
          onCountryChange={onCountryChange}
          onMobileChange={onMobileChange}
          onEnter={onSubmitMobileOtp}
        />
        <button
          type="button"
          onClick={onSubmitMobileOtp}
          className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
        >
          Continue with mobile OTP →
        </button>
      </div>

      <div className="my-[18px] flex items-center gap-3 text-[#718581] before:h-px before:flex-1 before:bg-[#dce6e3] before:content-[''] after:h-px after:flex-1 after:bg-[#dce6e3] after:content-['']">
        or
      </div>

      <button
        type="button"
        onClick={onGoEmailEntry}
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] transition-colors hover:border-[#176b5b]"
      >
        Sign up with email OTP
      </button>

      <p className="my-4 text-center">
        Already have an account?{" "}
        <button
          type="button"
          onClick={onOpenLogin}
          className="inline cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#176b5b] underline"
        >
          Log in
        </button>
      </p>
    </div>
  );
}