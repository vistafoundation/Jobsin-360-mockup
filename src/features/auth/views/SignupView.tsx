"use client";

import React from "react";
import type { CountryCode, SignupAccountType } from "@/types/auth";
import { AccountTypePicker } from "../components/AccountTypePicker";
import { FieldLabel, OrDivider, PrimaryButton, TextLink } from "../components/buttons";
import { ArrowIcon } from "../components/icons";
import { PhoneInput } from "../components/PhoneInput";
import { SocialButtons } from "../components/SocialButtons";

interface SignupViewProps {
  country: CountryCode;
  mobile: string;
  accountType: SignupAccountType;
  onAccountTypeChange: (type: SignupAccountType) => void;
  onCountryChange: (country: CountryCode) => void;
  onMobileChange: (mobile: string) => void;
  onSubmitMobileOtp: () => void;
  onGoogle: () => void;
  onApple: () => void;
  onGoEmailEntry: () => void;
  onOpenLogin: () => void;
}

export function SignupView({
  country,
  mobile,
  accountType,
  onAccountTypeChange,
  onCountryChange,
  onMobileChange,
  onSubmitMobileOtp,
  onGoogle,
  onApple,
  onGoEmailEntry,
  onOpenLogin,
}: SignupViewProps) {
  return (
    <div className="max-w-full">
      <AccountTypePicker value={accountType} onChange={onAccountTypeChange} />

      <FieldLabel htmlFor="welcomeMobile">Mobile number</FieldLabel>
      <div className="mb-(--auth-gap-sm)">
        <PhoneInput
          id="welcomeMobile"
          country={country}
          mobile={mobile}
          onCountryChange={onCountryChange}
          onMobileChange={onMobileChange}
          onEnter={onSubmitMobileOtp}
        />
      </div>
      <PrimaryButton onClick={onSubmitMobileOtp}>
        Get started with OTP
        <ArrowIcon />
      </PrimaryButton>

      <OrDivider />
      <SocialButtons onGoogle={onGoogle} onApple={onApple} onEmail={onGoEmailEntry} />

      <p className="mb-0 mt-(--auth-gap) text-center text-sm text-[#44544D]">
        Already have an account? <TextLink onClick={onOpenLogin}>Log in</TextLink>
      </p>
      <p className="mb-0 mt-(--auth-gap-sm) text-center text-xs leading-normal text-[#5F6E68]">
        By continuing you agree to the JOBSIN-360 Terms and Privacy Policy.
      </p>
    </div>
  );
}
