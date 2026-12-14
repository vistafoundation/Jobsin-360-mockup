import type { HireErrorCode } from "../types";

/** Mirrors the platform error envelope ({ code, message }) used by the HLD/LLD. */
export class HireError extends Error {
  constructor(public code: HireErrorCode, message?: string) {
    super(message ?? HIRE_ERROR_COPY[code]);
    this.name = "HireError";
  }
}

export const HIRE_ERROR_COPY: Record<HireErrorCode, string> = {
  CONTEXT_NOT_AUTHORIZED: "You are not authorized to act in this hiring context.",
  DUAL_VERIFICATION_REQUIRED: "This action needs both a verified email and a verified mobile number on your account.",
  CONSENT_REQUIRED: "The candidate has not given consent for direct contact, or has no verified channel. Nothing was charged.",
  PRICE_REVISION_CHANGED: "The price changed after you saw the quote. Nothing was charged. Please review the new quote.",
  INSUFFICIENT_CREDITS: "Not enough recruitment credits. Nothing was charged.",
  INTEREST_ALREADY_SENT: "You have already sent interest for this application.",
  INVITATION_DUPLICATE: "You already sent interest to this candidate. Wait for their reply.",
  STAGE_NOT_FORWARD: "That status change is not allowed from the current status.",
  JOINING_CONFIRMATION_REQUIRED: "Confirm that the candidate has joined before marking them as hired.",
  VACANCY_TRANSITION_INVALID: "This action is not available for the vacancy in its current status.",
  VERIFICATION_REQUIRED_TO_PUBLISH: "Verify your company work email before submitting or resuming a company vacancy.",
  CURRENT_EMPLOYMENT_REQUIRED: "Add your current employment at this company before verifying your work email.",
  COMPANY_DOMAIN_UNAVAILABLE: "We don't have a verified email domain for this company yet, so work-email verification isn't available.",
  COMPANY_EMAIL_DOMAIN_MISMATCH: "This email address does not belong to the company's verified domain. No code was sent.",
  OTP_INVALID: "That code is incorrect.",
  OTP_EXPIRED: "This code has expired. Request a new code.",
  OTP_ATTEMPTS_EXCEEDED: "Too many incorrect attempts. Request a new code.",
  OTP_RESEND_TOO_SOON: "Please wait before requesting another code.",
  OTP_SEND_LIMIT: "You have reached the limit of 5 codes per hour. Try again later.",
  COMPANY_AUTHORIZATION_INVALID: "Your company details changed after the code was sent. Start verification again.",
  BOOST_NOT_ELIGIBLE: "Job Boost is not available for this vacancy.",
  STALE_VERSION: "This record changed since you opened it. Refresh and try again.",
  STATE_CONFLICT: "This conflicts with an existing record.",
  NOT_FOUND: "Not found in this hiring context.",
  PRIVACY_DENIED: "This candidate's profile is not available to you.",
  PRODUCT_DISABLED: "This feature is not enabled yet — it is waiting for approval.",
  READINESS_REQUIRED: "A few details are needed before you can do this.",
};

export function errorMessage(err: unknown): string {
  if (err instanceof HireError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

export function errorCode(err: unknown): HireErrorCode | null {
  return err instanceof HireError ? err.code : null;
}
