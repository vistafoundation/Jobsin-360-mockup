"use client";

import { AppleIcon } from "@/components/Icons";
import { PhoneInput } from "@/components/PhoneInput";
import {
  DEMO_MOBILE_NUMBER,
  DEMO_OTP_CODE,
  DEMO_PASSWORD,
  LIMIT_DEMO_NUMBER,
} from "@/lib/demo-auth";
import type { CountryCode } from "@/types/auth";
import { useState } from "react";

export function MobilePasswordView({
  country,
  mobile,
  onCountryChange,
  onMobileChange,
  onSubmit,
  onBack,
}: {
  country: CountryCode;
  mobile: string;
  onCountryChange: (country: CountryCode) => void;
  onMobileChange: (mobile: string) => void;
  onSubmit: (password: string) => void;
  onBack: () => void;
}) {
  const [password, setPassword] = useState("");

  return (
    <form
      className="mx-auto max-w-[420px]"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(password);
      }}
    >
      <label
        htmlFor="mobileSignInNumber"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Mobile number
      </label>
      <PhoneInput
        id="mobileSignInNumber"
        country={country}
        mobile={mobile}
        onCountryChange={onCountryChange}
        onMobileChange={onMobileChange}
      />

      <label
        htmlFor="mobileSignInPassword"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Password
      </label>
      <input
        id="mobileSignInPassword"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <button
        type="submit"
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
      >
        Sign in →
      </button>

      <button
        type="button"
        onClick={onBack}
        className="block cursor-pointer border-0 bg-transparent py-2.5 text-[#176b5b] hover:underline"
      >
        Other sign-in options
      </button>

      <p className="mt-2">
        <small className="block leading-[1.6] text-[#657d7b]">
          Demo account · +91 {DEMO_MOBILE_NUMBER} · Password <b>{DEMO_PASSWORD}</b>
          <br />
          Session-limit demo · +91 {LIMIT_DEMO_NUMBER} · same password
        </small>
      </p>
    </form>
  );
}

export function OtpVerifyView({
  mode,
  otp,
  onOtpChange,
  onVerify,
  onResend,
  onBack,
}: {
  mode: "mobile" | "email";
  otp: string;
  onOtpChange: (otp: string) => void;
  onVerify: () => void;
  onResend?: () => void;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto max-w-[420px]">
      <label
        htmlFor="otpInput"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        {mode === "mobile" ? "6-digit verification code" : "Verification code"}
      </label>
      <input
        id="otpInput"
        type="text"
        inputMode="numeric"
        placeholder={DEMO_OTP_CODE}
        value={otp}
        onChange={(e) => onOtpChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onVerify();
          }
        }}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <button
        type="button"
        onClick={onVerify}
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
      >
        Verify &amp; continue →
      </button>

      {mode === "mobile" ? (
        <p className="my-2 flex flex-wrap items-center gap-2 text-sm text-[#657d7b]">
          <button
            type="button"
            onClick={onResend}
            className="cursor-pointer border-0 bg-transparent p-0 text-[#176b5b] hover:underline"
          >
            Resend demo code
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer border-0 bg-transparent p-0 text-[#176b5b] hover:underline"
          >
            Change number
          </button>
        </p>
      ) : (
        <button
          type="button"
          onClick={onBack}
          className="block cursor-pointer border-0 bg-transparent py-2.5 text-[#176b5b] hover:underline"
        >
          Back
        </button>
      )}

      <small className="block leading-[1.6] text-[#657d7b]">
        Demo code: {DEMO_OTP_CODE}.{" "}
        {mode === "mobile" ? "No SMS sent." : "No email sent."}
      </small>
    </div>
  );
}

export function EmailEntryView({
  email,
  onEmailChange,
  onSubmit,
  onBack,
}: {
  email: string;
  onEmailChange: (email: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto max-w-[420px]">
      <label
        htmlFor="otpEmailId"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Email ID
      </label>
      <input
        id="otpEmailId"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmit();
          }
        }}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />
      <button
        type="button"
        onClick={onSubmit}
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
      >
        Send email OTP →
      </button>
      <button
        type="button"
        onClick={onBack}
        className="block cursor-pointer border-0 bg-transparent py-2.5 text-[#176b5b] hover:underline"
      >
        Back
      </button>
    </div>
  );
}

export function EmailAuthView({
  email,
  onEmailChange,
  onSubmit,
  onUseOtp,
  onForgot,
  onBack,
}: {
  email: string;
  onEmailChange: (email: string) => void;
  onSubmit: (password: string) => void;
  onUseOtp: () => void;
  onForgot: () => void;
  onBack: () => void;
}) {
  const [password, setPassword] = useState("");

  return (
    <form
      className="mx-auto max-w-[420px]"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(password);
      }}
    >
      <label
        htmlFor="email"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Email address
      </label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="password"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Password
      </label>
      <input
        id="password"
        type="password"
        autoComplete="current-password"
        placeholder="At least 8 characters"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <button
        type="submit"
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
      >
        Continue →
      </button>

      <div className="space-y-0.5">
        <button
          type="button"
          onClick={onUseOtp}
          className="block cursor-pointer border-0 bg-transparent py-2 text-[#176b5b] hover:underline"
        >
          Use email OTP
        </button>
        <button
          type="button"
          onClick={onForgot}
          className="block cursor-pointer border-0 bg-transparent py-2 text-[#176b5b] hover:underline"
        >
          Forgot password?
        </button>
        <button
          type="button"
          onClick={onBack}
          className="block cursor-pointer border-0 bg-transparent py-2 text-[#176b5b] hover:underline"
        >
          Other sign-in options
        </button>
      </div>
    </form>
  );
}

export function SocialAuthView({
  provider,
  onSelectAccount,
  onCancel,
}: {
  provider: "google" | "apple";
  onSelectAccount: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mx-auto max-w-[420px]">
      <button
        type="button"
        onClick={onSelectAccount}
        className="my-3 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] transition-colors hover:border-[#176b5b]"
      >
        {provider === "google" ? (
          <>
            <b className="text-[20px] leading-none text-[#4285f4]">G</b>
            <span>Demo User · demo@example.com</span>
          </>
        ) : (
          <>
            <AppleIcon className="h-[19px] w-[19px]" />
            <span>Apple Demo User · apple-demo@example.com</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onCancel}
        className="block cursor-pointer border-0 bg-transparent py-2.5 text-[#176b5b] hover:underline"
      >
        Cancel
      </button>

      <p className="mt-2">
        <small className="block leading-[1.6] text-[#657d7b]">
          {provider === "google"
            ? "No Google account is accessed."
            : "No Apple account is accessed."}
        </small>
      </p>
    </div>
  );
}

export function RecoverPasswordView({
  email,
  onEmailChange,
  onSubmit,
  onBack,
}: {
  email: string;
  onEmailChange: (email: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}) {
  return (
    <div className="mx-auto max-w-[420px]">
      <label
        htmlFor="recoverEmail"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Email address
      </label>
      <input
        id="recoverEmail"
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />
      <button
        type="button"
        onClick={onSubmit}
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
      >
        Request reset link
      </button>
      <button
        type="button"
        onClick={onBack}
        className="block cursor-pointer border-0 bg-transparent py-2.5 text-[#176b5b] hover:underline"
      >
        Back
      </button>
    </div>
  );
}

export function RecoverDoneView({ onReturnLogin }: { onReturnLogin: () => void }) {
  return (
    <div className="mx-auto max-w-[420px]">
      <p className="mb-4 text-[#183638]">No email was sent in this demo.</p>
      <button
        type="button"
        onClick={onReturnLogin}
        className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] transition-colors hover:border-[#176b5b]"
      >
        Return to login
      </button>
    </div>
  );
}

export function SessionLimitView({
  onEndSession,
  onCancel,
}: {
  onEndSession: (session: "desktop" | "mobile") => void;
  onCancel: () => void;
}) {
  const [selectedSession, setSelectedSession] = useState<
    "desktop" | "mobile" | ""
  >("");

  return (
    <form
      className="mx-auto max-w-[420px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (selectedSession === "desktop" || selectedSession === "mobile") {
          onEndSession(selectedSession);
        }
      }}
    >
      <fieldset className="rounded-[10px] border border-[#cbdad7] p-4">
        <legend className="px-1.5 font-semibold text-[#183638]">
          Your active sessions
        </legend>
        <label className="mt-2 flex cursor-pointer items-center gap-2.5 font-medium">
          <input
            type="radio"
            name="selectedSession"
            value="desktop"
            required
            checked={selectedSession === "desktop"}
            onChange={() => setSelectedSession("desktop")}
            className="h-4 w-4 accent-[#176b5b]"
          />
          <span>Chrome on Windows</span>
        </label>
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 font-medium">
          <input
            type="radio"
            name="selectedSession"
            value="mobile"
            checked={selectedSession === "mobile"}
            onChange={() => setSelectedSession("mobile")}
            className="h-4 w-4 accent-[#176b5b]"
          />
          <span>Safari on iPhone</span>
        </label>
      </fieldset>

      <button
        type="submit"
        className="my-3 block min-h-[48px] w-full cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white transition-colors hover:bg-[#115447]"
      >
        End selected session and log in
      </button>

      <button
        type="button"
        onClick={onCancel}
        className="block cursor-pointer border-0 bg-transparent py-2.5 text-[#176b5b] hover:underline"
      >
        Cancel
      </button>

      <small className="block leading-[1.6] text-[#657d7b]">
        Simulated sessions for the device-limit demo account.
      </small>
    </form>
  );
}
