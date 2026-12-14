"use client";

import React from "react";
import { AppleIcon } from "@/components/Icons";
import { PhoneInput } from "@/components/PhoneInput";
import type {
  AuthStep,
  CountryCode,
  DemoAccount,
  ExploreDestination,
} from "@/types/auth";

interface LoginViewProps {
  country: CountryCode;
  mobile: string;
  welcomeMessage: string;
  pendingExplore: ExploreDestination;
  activeSessionAccount: DemoAccount | null;
  mobileInputRef: React.RefObject<HTMLInputElement | null>;
  onCountryChange: (country: CountryCode) => void;
  onMobileChange: (mobile: string) => void;
  onSubmitMobileOtp: () => void;
  onNavigate: (step: AuthStep) => void;
  onOpenSignup: () => void;
  onExplore: (destination: "individual" | "organization") => void;
  onCancelExplore: () => void;
  onSignOut: () => void;
}

export function LoginView({
  country,
  mobile,
  welcomeMessage,
  pendingExplore,
  activeSessionAccount,
  mobileInputRef,
  onCountryChange,
  onMobileChange,
  onSubmitMobileOtp,
  onNavigate,
  onOpenSignup,
  onExplore,
  onCancelExplore,
  onSignOut,
}: LoginViewProps) {
  return (
    <div className="max-w-full">
      {/* Status Banner */}
      {welcomeMessage ? (
        <p
          className="my-3 rounded-[9px] bg-[#fbeeee] px-3 py-2.5 text-[#a52b2b]"
          role="alert"
        >
          {welcomeMessage}
        </p>
      ) : pendingExplore ? (
        <p
          className="my-3 rounded-[9px] bg-[#eaf5f1] px-3 py-2.5 text-[#183638]"
          role="status"
        >
          Sign in to continue to{" "}
          {pendingExplore === "individual"
            ? "your Profile / Courses page."
            : "the organization dashboard."}{" "}
          <button
            type="button"
            onClick={onCancelExplore}
            className="inline cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#176b5b] underline"
          >
            Cancel
          </button>
        </p>
      ) : activeSessionAccount ? (
        <p className="my-3 rounded-[9px] bg-[#eaf5f1] px-3 py-2.5 text-[#183638]">
          Signed in as{" "}
          <b>{activeSessionAccount.name || "Demo user"}</b>.{" "}
          <button
            type="button"
            onClick={onSignOut}
            className="inline cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#176b5b] underline"
          >
            Sign out
          </button>
        </p>
      ) : null}

      {/* Two-Column Login Methods */}
      <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-[18px]">
        {/* Mobile OTP & Mobile+Password */}
        <div>
          <label
            htmlFor="welcomeMobile"
            className="mb-1.5 block font-semibold text-[#183638]"
          >
            Mobile number
          </label>
          <PhoneInput
            id="welcomeMobile"
            country={country}
            mobile={mobile}
            compact
            inputRef={mobileInputRef}
            onCountryChange={onCountryChange}
            onMobileChange={onMobileChange}
            onEnter={onSubmitMobileOtp}
          />
          <button
            type="button"
            onClick={onSubmitMobileOtp}
            className="mt-2 block min-h-[44px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-3 py-[9px] font-medium text-white transition-colors hover:bg-[#115447]"
          >
            Continue with mobile OTP →
          </button>
          <button
            type="button"
            onClick={() => onNavigate("mobilepassword")}
            className="mt-2 block min-h-[44px] w-full cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-3 py-[9px] text-[#183638] transition-colors hover:border-[#176b5b]"
          >
            Mobile Number + Password
          </button>
        </div>

        {/* Social & Email Options */}
        <div className="border-t border-[#dce6e3] pt-2.5 lg:border-s lg:border-t-0 lg:ps-[18px] lg:pt-0">
          <span className="mb-1.5 block font-semibold text-[#183638]">
            Other login options
          </span>
          <button
            type="button"
            onClick={() => onNavigate("google")}
            className="mt-0 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#cbdad7] bg-white px-3 py-[9px] text-[#183638] transition-colors hover:border-[#176b5b]"
          >
            <b className="text-[20px] leading-none text-[#4285f4]">G</b>
            <span>Continue with Google</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("apple")}
            className="mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[10px] border border-[#cbdad7] bg-white px-3 py-[9px] text-[#183638] transition-colors hover:border-[#176b5b]"
          >
            <AppleIcon className="mr-2 h-[19px] w-[19px]" />
            <span>Continue with Apple</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("emailauth")}
            className="mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#cbdad7] bg-white px-3 py-[9px] text-[#183638] transition-colors hover:border-[#176b5b]"
          >
            <span aria-hidden="true">✉</span>
            <span>Continue with email</span>
          </button>
        </div>
      </div>

      {/* Sign up Prompt */}
      <p className="mb-3 mt-3.5 text-center">
        New here?{" "}
        <button
          type="button"
          onClick={onOpenSignup}
          className="inline cursor-pointer border-0 bg-transparent p-0 font-semibold text-[#176b5b] underline"
        >
          Sign up
        </button>
      </p>

      {/* Explore Shortcuts */}
      <div className="grid grid-cols-1 gap-[7px] border-t border-[#dce6e3] pt-3 min-[421px]:grid-cols-2 min-[421px]:gap-[18px]">
        <button
          type="button"
          onClick={() => onExplore("individual")}
          className="m-0 block min-h-[44px] w-full cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-3 py-[9px] text-[#183638] transition-colors hover:border-[#176b5b]"
        >
          Explore as existing individual
        </button>
        <button
          type="button"
          onClick={() => onExplore("organization")}
          className="m-0 block min-h-[44px] w-full cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-3 py-[9px] text-[#183638] transition-colors hover:border-[#176b5b]"
        >
          Explore organization dashboard
        </button>
      </div>
    </div>
  );
}
