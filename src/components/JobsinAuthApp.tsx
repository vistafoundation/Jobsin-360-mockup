"use client";

import { redirect } from "next/navigation";
import { AuthenticatedDashboard } from "@/components/AuthenticatedDashboard";
import { AuthShell } from "@/components/AuthShell";
import {
  EmailAuthView,
  EmailEntryView,
  MobilePasswordView,
  OtpVerifyView,
  RecoverDoneView,
  RecoverPasswordView,
  SessionLimitView,
  SocialAuthView,
} from "@/components/AuthSubViews";
import { ExploreDialog } from "@/components/ExploreDialog";
import { LoginView } from "@/components/LoginView";
import {
  AccountTypeView,
  OrgStep1View,
  OrgStep2View,
  OrgStep3View,
  ProfileSetupView,
} from "@/components/OnboardingAndPreview";
import { SignupView } from "@/components/SignupView";
import {
  clearDemoSession,
  DEMO_ORG,
  DEMO_OTP_CODE,
  DEMO_PASSWORD,
  deriveDemoPassword,
  getAccountByKey,
  getActiveSessionAccount,
  getOrganizationIndex,
  isValidEmail,
  isValidMobile,
  keyForMethod,
  LIMIT_DEMO_NUMBER,
  normalizeMobileInput,
  saveAccountRecord,
  startDemoSession,
} from "@/lib/demo-auth";
import type {
  AuthIntent,
  AuthStep,
  CountryCode,
  DemoAccount,
  ExploreDestination,
} from "@/types/auth";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function JobsinAuthApp({ returnToIndividual = false, initialOrganization, initialPanel, initialTab }: { returnToIndividual?: boolean; initialOrganization?: string; initialPanel?: string; initialTab?: string }) {
  const [step, setStep] = useState<AuthStep>("login");
  const historyRef = useRef<AuthStep[]>([]);
  const [authIntent, setAuthIntent] = useState<AuthIntent>("login");
  const [account, setAccount] = useState<DemoAccount>({ country: "+91" });
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [pendingExplore, setPendingExplore] = useState<ExploreDestination>("");
  const [exploreDialogOpen, setExploreDialogOpen] = useState(false);
  const [verifiedAccount, setVerifiedAccount] = useState<DemoAccount | null>(
    null
  );
  const [sessionRevision, setSessionRevision] = useState(0);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const activeSessionAccount = useMemo(() => {
    void sessionRevision;
    return isClient ? getActiveSessionAccount() : null;
  }, [isClient, sessionRevision]);

  const mobileInputRef = useRef<HTMLInputElement>(null);

  const country: CountryCode = account.country ?? "+91";
  const mobile = account.mobile ?? "";
  const email = account.email ?? "";

  function refreshSessionBadge() {
    setSessionRevision((n) => n + 1);
  }

  function go(nextStep: AuthStep, nextData?: DemoAccount) {
    setError("");
    historyRef.current = [...historyRef.current, step];
    setStep(nextStep);
    if (nextStep === "login") {
      setAuthIntent("login");
    }
    if (nextData) {
      if (nextStep === "home" || nextStep === "orgworkspace") {
        const updated = { ...nextData, lastSpace: nextStep };
        delete updated.onboardingPending;
        saveAccountRecord(updated);
        setAccount(updated);
        refreshSessionBadge();
      } else {
        setAccount(nextData);
      }
    } else if (nextStep === "home" || nextStep === "orgworkspace") {
      setAccount((prev) => {
        const updated: DemoAccount = { ...prev, lastSpace: nextStep };
        delete updated.onboardingPending;
        saveAccountRecord(updated);
        return updated;
      });
      refreshSessionBadge();
    }
  }

  function back() {
    setError("");
    const nextHistory = [...historyRef.current];
    const previousStep = nextHistory.pop() ?? "login";
    historyRef.current = nextHistory;
    setStep(previousStep);
  }

  function reset() {
    clearDemoSession();
    setExploreDialogOpen(false);
    setPendingExplore("");
    setWelcomeMessage("");
    setVerifiedAccount(null);
    setAuthIntent("login");
    setOtp("");
    setError("");
    setAccount({ country: "+91" });
    historyRef.current = [];
    setStep("login");
    refreshSessionBadge();
  }

  function openAuth(intent: AuthIntent) {
    setAuthIntent(intent);
    setVerifiedAccount(null);
    setOtp("");
    setError("");
    if (intent === "signup") {
      setPendingExplore("");
    }
    if (step === intent) return;
    go(intent);
  }

  function openExplore(destination: "individual" | "organization", acct: DemoAccount) {
    setPendingExplore("");
    setWelcomeMessage("");
    if (destination === "individual") {
      go("home", { ...acct });
      return;
    }
    const orgIndex = getOrganizationIndex(acct);
    if (orgIndex >= 0 && acct.orgs) {
      const targetOrg = acct.orgs[orgIndex];
      go("orgworkspace", {
        ...acct,
        activeOrg: orgIndex,
        ...targetOrg,
      });
      return;
    }
    const previewAcct: DemoAccount = {
      ...acct,
      orgs: [structuredClone(DEMO_ORG)],
      activeOrg: 0,
      previewOrganization: true,
      ...DEMO_ORG,
    };
    go("orgworkspace", previewAcct);
  }

  function handleExplore(destination: "individual" | "organization") {
    const existing = getActiveSessionAccount();
    if (existing) {
      openExplore(destination, existing);
      return;
    }
    setPendingExplore(destination);
    setExploreDialogOpen(true);
  }

  function handleConfirmExploreSignIn() {
    setExploreDialogOpen(false);
    setWelcomeMessage("");
    if (step !== "login") {
      openAuth("login");
    }
    setTimeout(() => {
      mobileInputRef.current?.focus();
    }, 0);
  }

  function handleCancelExplore() {
    setPendingExplore("");
    setWelcomeMessage("");
    openAuth("login");
  }

  function completeLogin(acct: DemoAccount) {
    if (acct.authkey) {
      startDemoSession(acct.authkey);
      refreshSessionBadge();
    }
    if (pendingExplore) {
      openExplore(pendingExplore, acct);
      return;
    }
    if (acct.onboardingPending) {
      go("type", { ...acct });
      return;
    }
    const target =
      acct.lastSpace === "orgworkspace" && acct.company
        ? "orgworkspace"
        : "home";
    go(target, { ...acct });
  }

  function finishAuth(
    method: "mobile" | "email" | "google" | "apple",
    overrideEmail?: string,
    overrideName?: string
  ) {
    const effectiveEmail = overrideEmail ?? email;
    const key = keyForMethod(method, country, mobile, effectiveEmail);
    const existing = getAccountByKey(key);
    setOtp("");

    if (authIntent === "signup") {
      if (existing) {
        setError("This account already exists. Go back and choose Log in.");
        return;
      }
      const newAccount: DemoAccount =
        method === "mobile"
          ? {
              mobile,
              country,
              authkey: key,
              onboardingPending: true,
              otpOnly: true,
            }
          : {
              email: effectiveEmail,
              name: overrideName,
              authkey: key,
              onboardingPending: true,
              otpOnly: true,
            };
      saveAccountRecord(newAccount);
      startDemoSession(key);
      refreshSessionBadge();
      go("type", newAccount);
      return;
    }

    if (!existing) {
      setError(
        "No existing demo account matches those details. Check your credentials or sign up first."
      );
      return;
    }

    if (key === `mobile:+91${LIMIT_DEMO_NUMBER}`) {
      setVerifiedAccount(existing);
      go("sessionlimit");
      return;
    }

    completeLogin(existing);
  }

  function handleSubmitMobileOtp() {
    const normalized = normalizeMobileInput(mobile);
    setAccount((prev) => ({ ...prev, mobile: normalized }));
    if (!isValidMobile(normalized)) {
      setError("Enter a valid mobile number.");
      return;
    }
    setOtp("");
    go("mobileotp", { ...account, mobile: normalized });
  }

  function handleMobilePasswordSubmit(password: string) {
    const normalized = mobile.replace(/\s/g, "");
    if (!isValidMobile(normalized)) {
      setError("Enter a valid mobile number.");
      return;
    }
    const key = `mobile:${country}${normalized}`;
    const existing = getAccountByKey(key);
    if (password !== DEMO_PASSWORD || !existing || existing.otpOnly) {
      setError(
        "Mobile number or password is incorrect. Try the demo credentials below."
      );
      return;
    }
    setAccount((prev) => ({ ...prev, mobile: normalized }));
    finishAuth("mobile");
  }

  function handleVerifyOtp(method: "mobile" | "email") {
    if (otp.trim() !== DEMO_OTP_CODE) {
      setError("Enter demo code 123456.");
      return;
    }
    finishAuth(method);
  }

  function handleSendEmailOtp() {
    const trimmed = email.trim();
    setAccount((prev) => ({ ...prev, email: trimmed }));
    if (!isValidEmail(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setOtp("");
    go("emailotp", { ...account, email: trimmed });
  }

  async function handleEmailPasswordAuth(password: string) {
    if (!isValidEmail(email)) {
      setError("Enter a valid email ID.");
      return;
    }
    const key = keyForMethod("email", country, mobile, email);
    const existing = getAccountByKey(key);
    try {
      const credential = existing?.emailCredential;
      const correct = credential
        ? (await deriveDemoPassword(password, credential.salt)) ===
          credential.hash
        : password === DEMO_PASSWORD;

      if (existing?.otpOnly) {
        setError(
          "This account uses email OTP. Choose Use email OTP to log in."
        );
        return;
      }
      if (!existing || !correct) {
        setError("Email ID or password is incorrect.");
        return;
      }
      completeLogin(existing);
    } catch {
      setError(
        "Email login could not continue. Please verify your browser settings and try again."
      );
    }
  }

  function handleEndDemoSession(selectedSession: "desktop" | "mobile") {
    if (!verifiedAccount || !selectedSession) {
      setError("Select a session to end.");
      return;
    }
    const target = verifiedAccount;
    setVerifiedAccount(null);
    completeLogin(target);
  }

  function updateAccount(patch: Partial<DemoAccount>) {
    setAccount((prev) => ({ ...prev, ...patch }));
  }

  function startNewOrg() {
    const base = account.previewOrganization
      ? getActiveSessionAccount() || { country: "+91" as CountryCode }
      : { ...account };
    const cleaned: DemoAccount = {
      ...base,
      company: "",
      type: "",
      industry: "",
      city: "",
      size: "",
      orggoals: [],
      role: "",
      workemail: "",
      website: "",
      authorized: false,
      activeOrg: null,
      previewOrganization: false,
    };
    go("org1", cleaned);
  }

  function createOrganization() {
    if (!account.role || !account.authorized || account.role === "Employee") {
      setError(
        "An authorized owner or representative must register. Employees can join an existing organization from Home."
      );
      return;
    }
    const orgs = [...(account.orgs ?? [])];
    const newOrg = {
      company: account.company || "",
      type: account.type || "",
      industry: account.industry || "",
      city: account.city || "",
      size: account.size || "",
      orggoals: account.orggoals ?? [],
      role: account.role || "",
      workemail: account.workemail,
      website: account.website,
      authorized: Boolean(account.authorized),
    };
    orgs.push(newOrg);
    const updated: DemoAccount = {
      ...account,
      orgs,
      activeOrg: orgs.length - 1,
      previewOrganization: false,
    };
    saveAccountRecord(updated);
    go("orgworkspace", updated);
  }

  // Full workspace views
  const returningAccount = returnToIndividual && step === "login" ? activeSessionAccount : null;
  if (step === "home" || returningAccount) {
    return (
      <AuthenticatedDashboard
        initialOrganization={initialOrganization}
        initialPanel={initialPanel}
        initialTab={initialTab}
        account={returningAccount ?? account}
        onBackToLogin={() => returningAccount ? window.location.assign("/") : openAuth("login")}
        onSignOut={() => {
          reset();
          if (initialOrganization) window.location.replace("/");
        }}
      />
    );
  }

  if (step === "orgworkspace") {
    redirect(account.previewOrganization || account.activeOrg == null ? "/organization" : "/organization/registered-" + account.activeOrg);
  }

  const shellMeta: Record<
    Exclude<AuthStep, "home" | "orgworkspace">,
    { title: string; subtitle: string; progress?: number }
  > = {
    login: {
      title: "Log in",
      subtitle: "Sign in to your existing JOBSIN-360 account.",
    },
    signup: {
      title: "Sign up",
      subtitle: "Create a new JOBSIN-360 account.",
    },
    emailentry: {
      title:
        authIntent === "signup"
          ? "Sign up with email OTP"
          : "Log in with email OTP",
      subtitle: "Enter your email ID to continue.",
    },
    sessionlimit: {
      title: "Active session limit reached",
      subtitle:
        "Choose one of your active sessions to end before logging in on this device.",
    },
    mobilepassword: {
      title: "Sign in with mobile number and password",
      subtitle: "Use your mobile number and password to continue.",
    },
    mobileotp: {
      title: "Enter your OTP",
      subtitle: `Verify ${country} ${mobile}`,
    },
    google: {
      title: "Continue with Google",
      subtitle: "Simulated Google account selection.",
    },
    apple: {
      title: "Continue with Apple",
      subtitle: "Simulated Apple account selection.",
    },
    emailauth: {
      title: "Continue with email",
      subtitle: "Use your email address and password, or choose email OTP.",
    },
    emailotp: {
      title: "Verify your email",
      subtitle: "Use the demo verification code shown below.",
    },
    recover: {
      title: "Reset your password",
      subtitle: "Enter your email to request a reset link.",
    },
    recoverdone: {
      title: "Check your email",
      subtitle: "In production, eligible accounts receive a reset link.",
    },
    type: {
      title: "How would you like to get started?",
      subtitle: "You can always add an organization later.",
    },
    profile: {
      title: "Welcome to JOBSIN-360",
      subtitle: "Add a few details or start exploring immediately.",
    },
    org1: {
      title: "Tell us about your organization",
      subtitle: "Organization setup · 1 of 3",
      progress: 4,
    },
    org2: {
      title: "What would you like to achieve?",
      subtitle: "Organization setup · 2 of 3 · Choose all that apply.",
      progress: 5,
    },
    org3: {
      title: "Confirm your association",
      subtitle: "Organization setup · 3 of 3",
      progress: 6,
    },
  };

  const currentMeta = shellMeta[step];

  return (
    <>
      <AuthShell
        title={currentMeta.title}
        subtitle={currentMeta.subtitle}
        error={error}
        progressStep={currentMeta.progress}
        isLoginLayout={step === "login"}
        onReset={reset}
      >
        {step === "login" && (
          <LoginView
            country={country}
            mobile={mobile}
            welcomeMessage={welcomeMessage}
            pendingExplore={pendingExplore}
            activeSessionAccount={activeSessionAccount}
            mobileInputRef={mobileInputRef}
            onCountryChange={(c) => updateAccount({ country: c })}
            onMobileChange={(m) => updateAccount({ mobile: m })}
            onSubmitMobileOtp={handleSubmitMobileOtp}
            onNavigate={(s) => go(s)}
            onOpenSignup={() => openAuth("signup")}
            onExplore={handleExplore}
            onCancelExplore={handleCancelExplore}
            onSignOut={reset}
          />
        )}

        {step === "signup" && (
          <SignupView
            country={country}
            mobile={mobile}
            onCountryChange={(c) => updateAccount({ country: c })}
            onMobileChange={(m) => updateAccount({ mobile: m })}
            onSubmitMobileOtp={handleSubmitMobileOtp}
            onGoEmailEntry={() => go("emailentry")}
            onOpenLogin={() => openAuth("login")}
          />
        )}

        {step === "mobilepassword" && (
          <MobilePasswordView
            country={country}
            mobile={mobile}
            onCountryChange={(c) => updateAccount({ country: c })}
            onMobileChange={(m) => updateAccount({ mobile: m })}
            onSubmit={handleMobilePasswordSubmit}
            onBack={back}
          />
        )}

        {step === "mobileotp" && (
          <OtpVerifyView
            mode="mobile"
            otp={otp}
            onOtpChange={setOtp}
            onVerify={() => handleVerifyOtp("mobile")}
            onResend={() => {
              setOtp("");
              setError("");
            }}
            onBack={back}
          />
        )}

        {step === "emailentry" && (
          <EmailEntryView
            email={email}
            onEmailChange={(val) => updateAccount({ email: val })}
            onSubmit={handleSendEmailOtp}
            onBack={back}
          />
        )}

        {step === "emailotp" && (
          <OtpVerifyView
            mode="email"
            otp={otp}
            onOtpChange={setOtp}
            onVerify={() => handleVerifyOtp("email")}
            onBack={back}
          />
        )}

        {step === "emailauth" && (
          <EmailAuthView
            email={email}
            onEmailChange={(val) => updateAccount({ email: val })}
            onSubmit={handleEmailPasswordAuth}
            onUseOtp={() => go("emailentry")}
            onForgot={() => go("recover")}
            onBack={back}
          />
        )}

        {step === "google" && (
          <SocialAuthView
            provider="google"
            onSelectAccount={() =>
              finishAuth("google", "demo@example.com", "Demo User")
            }
            onCancel={back}
          />
        )}

        {step === "apple" && (
          <SocialAuthView
            provider="apple"
            onSelectAccount={() =>
              finishAuth("apple", "apple-demo@example.com", "Apple Demo User")
            }
            onCancel={back}
          />
        )}

        {step === "recover" && (
          <RecoverPasswordView
            email={email}
            onEmailChange={(val) => updateAccount({ email: val })}
            onSubmit={() => {
              if (!isValidEmail(email)) {
                setError("Enter a valid email.");
              } else {
                go("recoverdone");
              }
            }}
            onBack={back}
          />
        )}

        {step === "recoverdone" && (
          <RecoverDoneView onReturnLogin={() => openAuth("login")} />
        )}

        {step === "sessionlimit" && (
          <SessionLimitView
            onEndSession={handleEndDemoSession}
            onCancel={() => {
              setVerifiedAccount(null);
              go("login");
            }}
          />
        )}

        {step === "type" && (
          <AccountTypeView
            onSelectIndividual={() => go("profile")}
            onSelectOrganization={startNewOrg}
          />
        )}

        {step === "profile" && (
          <ProfileSetupView
            account={account}
            onChange={updateAccount}
            onSkip={() => go("home")}
            onSave={() => go("home")}
          />
        )}

        {step === "org1" && (
          <OrgStep1View
            account={account}
            onChange={updateAccount}
            onBack={back}
            onNext={() => {
              const required = [
                account.company,
                account.type,
                account.industry,
                account.city,
                account.size,
              ];
              if (required.some((v) => !v || !v.trim())) {
                setError("Please complete the required information.");
                return;
              }
              go("org2");
            }}
          />
        )}

        {step === "org2" && (
          <OrgStep2View
            account={account}
            onToggleGoal={(goal) => {
              const currentGoals = account.orggoals ?? [];
              const nextGoals = currentGoals.includes(goal)
                ? currentGoals.filter((g) => g !== goal)
                : [...currentGoals, goal];
              updateAccount({ orggoals: nextGoals });
            }}
            onBack={back}
            onNext={() => go("org3")}
          />
        )}

        {step === "org3" && (
          <OrgStep3View
            account={account}
            onChange={updateAccount}
            onBack={back}
            onCreate={createOrganization}
          />
        )}
      </AuthShell>

      <ExploreDialog
        open={exploreDialogOpen}
        onClose={() => {
          setExploreDialogOpen(false);
          setPendingExplore("");
        }}
        onConfirmSignIn={handleConfirmExploreSignIn}
      />
    </>
  );
}
