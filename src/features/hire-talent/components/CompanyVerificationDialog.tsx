"use client";

import { useState } from "react";
import type { HireTalentApi } from "../hooks/useHireTalent";
import { useSecondClock } from "../hooks/useSecondClock";
import {
  liveAuthorization,
  OTP_POLICY,
  requestWorkEmailChallenge,
  resendWorkEmailChallenge,
  verifyWorkEmailChallenge,
} from "../services/contextService";
import { errorCode, errorMessage } from "../services/errors";
import { COMPANY_DOMAIN_REGISTRY, normalizeCompany } from "../services/ownerAdapters";
import { saveReadinessItems } from "../services/profileService";
import { LIMITS, HIRER_DESIGNATIONS } from "../data/options";
import {
  btnPrimary,
  btnSecondary,
  Dialog,
  ErrorBanner,
  Field,
  InfoNote,
  inputClass,
  SimulatedTag,
  SuggestInput,
} from "./ui";

/**
 * Company self-service verification (HLD §6, LLD §5.1):
 * company → current employment → work email (domain check) → OTP.
 * Module 1 OTP delivery is SIMULATED: the code is shown in a mock inbox.
 * Verification proves mailbox control only — it never grants organization membership.
 */
export function CompanyVerificationDialog({
  api,
  initialCompany,
  onClose,
  onVerified,
}: {
  api: HireTalentApi;
  initialCompany?: string;
  onClose: () => void;
  onVerified?: () => void;
}) {
  const { state, facts, commit } = api;
  const second = useSecondClock();
  const now = second + state.demo.clockOffsetMs;
  const live = liveAuthorization(state, facts);
  const [company, setCompany] = useState(initialCompany || facts.company || "");
  const [designation, setDesignation] = useState(facts.designation);
  const [employed, setEmployed] = useState(Boolean(facts.company));
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const challenge = state.challenge;
  const employmentMatches =
    employed && normalizeCompany(company) !== "" && normalizeCompany(company) === normalizeCompany(facts.company) && designation.trim() === facts.designation.trim();
  const step = done ? 4 : challenge ? 3 : employmentMatches ? 2 : 1;

  function saveEmployment() {
    setError("");
    if (company.trim().length < 2) return setError("Select or type your company.");
    if (designation.trim().length < 2) return setError("Enter your current designation.");
    if (!employed) return setError("Confirm that you currently work at this company. Verification requires current employment.");
    try {
      commit((s) => saveReadinessItems(s, facts, { company: company.trim(), designation: designation.trim() }));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function sendCode() {
    setError("");
    setBusy(true);
    window.setTimeout(() => {
      try {
        commit((s) => requestWorkEmailChallenge(s, facts, { company, workEmail: email, currentlyEmployed: employed }));
        setCode("");
      } catch (err) {
        setError(errorMessage(err));
      }
      setBusy(false);
    }, 450);
  }

  function resend() {
    setError("");
    try {
      commit((s) => resendWorkEmailChallenge(s, facts));
      setCode("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function verify() {
    setError("");
    const outcome: { error: unknown } = { error: null };
    commit((s) => {
      const { next, error: e } = verifyWorkEmailChallenge(s, facts, code);
      outcome.error = e;
      return next;
    });
    if (outcome.error) {
      setError(errorMessage(outcome.error));
      if (errorCode(outcome.error) === "COMPANY_AUTHORIZATION_INVALID") setCode("");
      return;
    }
    setDone(true);
    onVerified?.();
  }

  const secondsToResend = challenge ? Math.min(OTP_POLICY.resendIntervalMs / 1000, Math.max(0, Math.ceil((challenge.lastSentAt + OTP_POLICY.resendIntervalMs - now) / 1000))) : 0;
  const expired = challenge ? now >= challenge.expiresAt : false;

  return (
    <Dialog title="Verify your company work email" onClose={onClose} wide>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <SimulatedTag label="Mock verification" />
          <span className="text-xs text-[#657d7b]">Step {Math.min(step, 3)} of 3</span>
        </div>
        <InfoNote>
          Work-email verification lets you post and manage vacancies <b>for your company</b> using your personal credits. It does{" "}
          <b>not</b> make you a member of the company&apos;s organization workspace or give access to its vacancies, applicants or credits.
        </InfoNote>

        {live && !done && (
          <InfoNote tone="teal">
            ✓ Already verified for <b>{live.company}</b> ({live.workEmailMasked}). Verifying again replaces it.
          </InfoNote>
        )}

        {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

        {step === 4 ? (
          <div className="rounded-2xl border border-[#bfe3d5] bg-[#e8f5ef] p-4 text-sm text-[#176b5b]">
            <p className="font-bold">✓ Work email verified</p>
            <p className="mt-1">
              You can now switch to “Hiring for {company}” and submit company vacancies. If your company or designation changes, this
              authorization is revoked and company vacancies are paused until you verify again.
            </p>
            <button type="button" className={`${btnPrimary} mt-3`} onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <>
            <fieldset className="space-y-3 rounded-2xl border border-[#dce6e3] p-4">
              <legend className="px-1 text-sm font-bold text-[#1e3a5f]">1. Company and current employment</legend>
              <div className="grid gap-3 md:grid-cols-2">
                <Field id="cv-company" label="Company">
                  <SuggestInput
                    id="cv-company"
                    value={company}
                    onChange={setCompany}
                    options={COMPANY_DOMAIN_REGISTRY.map((c) => c.name)}
                    placeholder="Select or type your company"
                    maxLength={LIMITS.company}
                  />
                </Field>
                <Field id="cv-designation" label="Your designation at this company">
                  <SuggestInput
                    id="cv-designation"
                    value={designation}
                    onChange={setDesignation}
                    options={HIRER_DESIGNATIONS}
                    placeholder="e.g. HR Manager"
                    maxLength={LIMITS.designation}
                  />
                </Field>
              </div>
              <label className="flex cursor-pointer items-start gap-2 text-sm text-[#183638]">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#176b5b]" checked={employed} onChange={(e) => setEmployed(e.target.checked)} />
                I currently work at this company.
              </label>
              {employmentMatches ? (
                <p className="text-xs font-semibold text-[#176b5b]">✓ Matches your current employment ({facts.designation} at {facts.company}).</p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={btnSecondary} onClick={saveEmployment}>
                    Save as my current employment
                  </button>
                  <span className="text-[11px] text-[#657d7b]">
                    Saved to your hiring profile’s professional details. Changing employment later revokes the verification.
                  </span>
                </div>
              )}
            </fieldset>

            <fieldset disabled={step < 2} className="space-y-3 rounded-2xl border border-[#dce6e3] p-4 disabled:opacity-60">
              <legend className="px-1 text-sm font-bold text-[#1e3a5f]">2. Work email</legend>
              <Field
                id="cv-email"
                label="Work email address"
                hint="Must use the company’s verified domain. We never send a code to a non-matching domain."
              >
                <input
                  id="cv-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className={inputClass()}
                />
              </Field>
              <button type="button" className={btnPrimary} onClick={sendCode} disabled={busy || !email.trim() || secondsToResend > 0}>
                {busy ? "Checking domain…" : challenge ? (secondsToResend > 0 ? `Send a new code in ${secondsToResend}s` : "Send a new code") : "Send verification code"}
              </button>
              <p className="text-[11px] text-[#657d7b]">
                Codes: {OTP_POLICY.length} digits · valid 10 minutes · {OTP_POLICY.maxAttempts} attempts · resend after 60 s · up to{" "}
                {OTP_POLICY.maxSendsPerHour} codes per hour.
              </p>
            </fieldset>

            {challenge && (
              <fieldset className="space-y-3 rounded-2xl border border-[#dce6e3] p-4">
                <legend className="px-1 text-sm font-bold text-[#1e3a5f]">3. Enter the code</legend>
                <div className="rounded-xl border border-dashed border-[#c9b37a] bg-[#fffaf0] p-3 text-xs text-[#7a5b12]">
                  <p className="font-bold">📨 Simulated inbox — {challenge.emailMasked}</p>
                  <p className="mt-1">
                    Your JOBSIN-360 verification code is <b className="font-mono text-sm tracking-widest">{challenge.demoCode}</b>. (Shown here
                    because no email service is connected.)
                  </p>
                </div>
                <Field id="cv-code" label="6-digit code">
                  <input
                    id="cv-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    className={`${inputClass()} max-w-[180px] font-mono tracking-[0.3em]`}
                    placeholder="••••••"
                  />
                </Field>
                <p className="text-[11px] text-[#657d7b]">
                  {expired
                    ? "This code has expired — request a new one."
                    : `Attempts used: ${challenge.attempts}/${OTP_POLICY.maxAttempts} · Expires ${new Date(challenge.expiresAt - state.demo.clockOffsetMs).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={btnPrimary} onClick={verify} disabled={code.length !== 6}>
                    Verify
                  </button>
                  <button type="button" className={btnSecondary} onClick={resend} disabled={secondsToResend > 0}>
                    {secondsToResend > 0 ? `Resend in ${secondsToResend}s` : "Resend code"}
                  </button>
                </div>
              </fieldset>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
