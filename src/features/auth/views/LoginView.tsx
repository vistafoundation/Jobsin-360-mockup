"use client";

import React from "react";
import type { AuthStep, CountryCode, DemoAccount, ExploreDestination } from "@/types/auth";
import { FieldLabel, OrDivider, OutlineButton, PrimaryButton, TextLink } from "../components/buttons";
import { ArrowIcon } from "../components/icons";
import { PhoneInput } from "../components/PhoneInput";
import { SocialButtons } from "../components/SocialButtons";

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
  onCancelExplore: () => void;
  onSignOut: () => void;
}

const BANNER = "mb-4 mt-0 rounded-[10px] px-3 py-2.5 text-sm";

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
  onCancelExplore,
  onSignOut,
}: LoginViewProps) {
  return (
    <div className="max-w-full">
      {welcomeMessage ? (
        <p className={`${BANNER} bg-[#FBEEEE] text-[#A52B2B]`} role="alert">
          {welcomeMessage}
        </p>
      ) : pendingExplore ? (
        <p className={`${BANNER} bg-[#EAF5F1] text-[#13201C]`} role="status">
          Sign in to continue to{" "}
          {pendingExplore === "individual" ? "your Profile / Courses page." : "the organization dashboard."}{" "}
          <TextLink onClick={onCancelExplore}>Cancel</TextLink>
        </p>
      ) : activeSessionAccount ? (
        <p className={`${BANNER} bg-[#EAF5F1] text-[#13201C]`}>
          Signed in as <b>{activeSessionAccount.name || "Demo user"}</b>.{" "}
          <TextLink onClick={onSignOut}>Sign out</TextLink>
        </p>
      ) : null}

      <FieldLabel htmlFor="welcomeMobile">Mobile number</FieldLabel>
      <div className="mb-(--auth-gap-sm)">
        <PhoneInput
          id="welcomeMobile"
          country={country}
          mobile={mobile}
          inputRef={mobileInputRef}
          onCountryChange={onCountryChange}
          onMobileChange={onMobileChange}
          onEnter={onSubmitMobileOtp}
        />
      </div>
      <PrimaryButton onClick={onSubmitMobileOtp}>
        Continue with mobile OTP
        <ArrowIcon />
      </PrimaryButton>
      <OutlineButton onClick={() => onNavigate("vistaid")}>Vistas ID + password</OutlineButton>

      <OrDivider />
      <SocialButtons
        onGoogle={() => onNavigate("google")}
        onApple={() => onNavigate("apple")}
        onEmail={() => onNavigate("emailauth")}
      />

      <p className="mb-0 mt-(--auth-gap) text-center text-sm text-[#44544D]">
        New to JOBSIN-360? <TextLink onClick={onOpenSignup}>Create an account</TextLink>
      </p>
    </div>
  );
}
