"use client";

import React from "react";
import type { DemoAccount } from "@/types/auth";

export function AccountTypeView({
  onSelectIndividual,
  onSelectOrganization,
}: {
  onSelectIndividual: () => void;
  onSelectOrganization: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <button
        type="button"
        onClick={onSelectIndividual}
        className="min-h-[85px] cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-left transition-colors hover:border-[#176b5b]"
      >
        <b className="mb-1.5 block text-[#183638]">Individual</b>
        <small className="text-[#657d7b]">
          Learn, find jobs or hire personally.
        </small>
      </button>
      <button
        type="button"
        onClick={onSelectOrganization}
        className="min-h-[85px] cursor-pointer rounded-[10px] border-2 border-[#176b5b] bg-[#e8f5ef] px-[18px] py-[13px] text-left transition-colors"
      >
        <b className="mb-1.5 block text-[#183638]">Organization</b>
        <small className="text-[#657d7b]">
          Build your company profile, hire and develop your team.
        </small>
      </button>
    </div>
  );
}

export function ProfileSetupView({
  account,
  onChange,
  onSkip,
  onSave,
}: {
  account: DemoAccount;
  onChange: (patch: Partial<DemoAccount>) => void;
  onSkip: () => void;
  onSave: () => void;
}) {
  return (
    <div>
      <label
        htmlFor="profileName"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Full name
      </label>
      <input
        id="profileName"
        type="text"
        value={account.name ?? ""}
        onChange={(e) => onChange({ name: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="profileHeadline"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Role / designation
      </label>
      <input
        id="profileHeadline"
        type="text"
        value={account.headline ?? ""}
        onChange={(e) => onChange({ headline: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="profileLocation"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Location
      </label>
      <input
        id="profileLocation"
        type="text"
        value={account.location ?? ""}
        onChange={(e) => onChange({ location: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="profileBio"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        About me
      </label>
      <textarea
        id="profileBio"
        value={account.bio ?? ""}
        onChange={(e) => onChange({ bio: e.target.value })}
        rows={3}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <div className="mt-6 flex justify-between gap-3">
        <button
          type="button"
          onClick={onSkip}
          className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] hover:border-[#176b5b]"
        >
          Skip for now
        </button>
        <button
          type="button"
          onClick={onSave}
          className="cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white hover:bg-[#115447]"
        >
          Save profile →
        </button>
      </div>
    </div>
  );
}

const ORG_TYPES = [
  "Private company",
  "Sole proprietorship",
  "Partnership",
  "School / institution",
  "Nonprofit / trust",
  "Recruitment agency",
  "Other",
];

const TEAM_SIZES: [string, string][] = [
  ["Just me", "Founder or independent business"],
  ["2–10", "Small team"],
  ["11–50", "Growing business"],
  ["51–200", "Medium business"],
  ["201–1000", "Large business"],
  ["1000+", "Enterprise"],
];

const ORG_GOALS = [
  "Build company profile",
  "Hire talent",
  "Manage recruiters",
  "Train employees",
  "Connect employees",
];

export function OrgStep1View({
  account,
  onChange,
  onBack,
  onNext,
}: {
  account: DemoAccount;
  onChange: (patch: Partial<DemoAccount>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div>
      <label
        htmlFor="orgCompany"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Organization name
      </label>
      <input
        id="orgCompany"
        type="text"
        value={account.company ?? ""}
        onChange={(e) => onChange({ company: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="orgType"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Organization type
      </label>
      <select
        id="orgType"
        value={account.type ?? ""}
        onChange={(e) => onChange({ type: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      >
        <option value="">Select</option>
        {ORG_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>

      <label
        htmlFor="orgIndustry"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Industry
      </label>
      <input
        id="orgIndustry"
        type="text"
        value={account.industry ?? ""}
        onChange={(e) => onChange({ industry: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="orgCity"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Location
      </label>
      <input
        id="orgCity"
        type="text"
        value={account.city ?? ""}
        onChange={(e) => onChange({ city: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <h2 className="mb-3 mt-6 text-[23px] font-bold text-[#183638]">
        How big is your team?
      </h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {TEAM_SIZES.map(([size, desc]) => {
          const selected = account.size === size;
          return (
            <button
              key={size}
              type="button"
              onClick={() => onChange({ size })}
              className={`min-h-[85px] cursor-pointer rounded-[10px] px-[18px] py-[13px] text-left transition-colors ${
                selected
                  ? "border-2 border-[#176b5b] bg-[#e8f5ef]"
                  : "border border-[#cbdad7] bg-white hover:border-[#176b5b]"
              }`}
            >
              <b className="mb-1.5 block text-[#183638]">{size}</b>
              <small className="text-[#657d7b]">{desc}</small>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] hover:border-[#176b5b]"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white hover:bg-[#115447]"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}

export function OrgStep2View({
  account,
  onToggleGoal,
  onBack,
  onNext,
}: {
  account: DemoAccount;
  onToggleGoal: (goal: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const selectedGoals = account.orggoals ?? [];

  return (
    <div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {ORG_GOALS.map((goal) => {
          const selected = selectedGoals.includes(goal);
          return (
            <button
              key={goal}
              type="button"
              onClick={() => onToggleGoal(goal)}
              className={`min-h-[85px] cursor-pointer rounded-[10px] px-[18px] py-[13px] text-left font-medium text-[#183638] transition-colors ${
                selected
                  ? "border-2 border-[#176b5b] bg-[#e8f5ef]"
                  : "border border-[#cbdad7] bg-white hover:border-[#176b5b]"
              }`}
            >
              {goal}
            </button>
          );
        })}
      </div>

      <p className="mt-4 rounded-[10px] bg-[#eaf5f1] p-3.5 leading-[1.6] text-[#183638]">
        We will tailor your workspace to your goals. You can change these later.
      </p>

      <div className="mt-6 flex justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] hover:border-[#176b5b]"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          className="cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white hover:bg-[#115447]"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}

export function OrgStep3View({
  account,
  onChange,
  onBack,
  onCreate,
}: {
  account: DemoAccount;
  onChange: (patch: Partial<DemoAccount>) => void;
  onBack: () => void;
  onCreate: () => void;
}) {
  return (
    <div>
      <label
        htmlFor="orgRole"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Your role
      </label>
      <select
        id="orgRole"
        value={account.role ?? ""}
        onChange={(e) => onChange({ role: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      >
        <option value="">Select</option>
        <option value="Founder / Owner">Founder / Owner</option>
        <option value="Authorized representative">
          Authorized representative
        </option>
        <option value="Employee">Employee</option>
      </select>

      <label
        htmlFor="orgWorkEmail"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Official work email (optional)
      </label>
      <input
        id="orgWorkEmail"
        type="email"
        value={account.workemail ?? ""}
        onChange={(e) => onChange({ workemail: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label
        htmlFor="orgWebsite"
        className="mb-[5px] mt-[14px] block font-semibold text-[#183638]"
      >
        Company website (optional)
      </label>
      <input
        id="orgWebsite"
        type="text"
        value={account.website ?? ""}
        onChange={(e) => onChange({ website: e.target.value })}
        className="w-full rounded-[9px] border border-[#cbdad7] bg-white p-3 text-[#183638] focus:border-[#176b5b] focus:outline-none"
      />

      <label className="mt-4 flex cursor-pointer items-center gap-2 font-semibold text-[#183638]">
        <input
          type="checkbox"
          checked={Boolean(account.authorized)}
          onChange={(e) => onChange({ authorized: e.target.checked })}
          className="h-4 w-4 accent-[#176b5b]"
        />
        <span>I confirm I am authorized to register this organization.</span>
      </label>

      <p className="mt-4 rounded-[10px] bg-[#eaf5f1] p-3.5 leading-[1.6] text-[#183638]">
        You can build your company profile immediately. Official recruitment and
        sensitive administration require verification.
      </p>

      <div className="mt-6 flex justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] hover:border-[#176b5b]"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onCreate}
          className="cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white hover:bg-[#115447]"
        >
          Create organization →
        </button>
      </div>
    </div>
  );
}

export function WorkspacePreview({
  mode,
  account,
  onSwitchPersonal,
  onSwitchOrg,
  onNewOrg,
  onReturnLogin,
  onSignOut,
}: {
  mode: "home" | "orgworkspace";
  account: DemoAccount;
  onSwitchPersonal: () => void;
  onSwitchOrg: (index: number) => void;
  onNewOrg: () => void;
  onReturnLogin: () => void;
  onSignOut: () => void;
}) {
  const isOrg = mode === "orgworkspace";
  const orgs = account.orgs ?? [];

  return (
    <div className="min-h-screen bg-[#f3f6f8] md:grid md:grid-cols-[260px_1fr]">
      <aside className="flex flex-col justify-between bg-[#102e32] p-6 text-white">
        <div>
          <div className="text-[26px] font-extrabold tracking-tight">
            JOBSIN<span className="text-[#79dfbb]">-360</span>
          </div>
          <p className="text-xs text-[#a9c9c3]">Learn Grow Connect</p>

          <div className="mt-6 rounded-xl border border-white/15 bg-white/5 p-3.5">
            <div className="font-semibold">
              {isOrg ? account.company || "Organization" : account.name || "Demo User"}
            </div>
            <div className="text-xs text-[#a9c9c3]">
              {isOrg
                ? `${account.role || "Owner"} · ${account.industry || "Organization"}`
                : account.headline || "Personal profile"}
            </div>
          </div>

          <div className="mt-6 space-y-1.5">
            <div className="text-[10px] font-bold tracking-widest text-[#a9c9c3]">
              SWITCH PROFILE
            </div>
            <button
              type="button"
              onClick={onSwitchPersonal}
              className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                !isOrg
                  ? "bg-[#226257] font-semibold text-white"
                  : "bg-transparent text-[#dce9e8] hover:bg-[#235653]"
              }`}
            >
              {account.name || "My personal profile"} · Individual
            </button>
            {orgs.map((org, idx) => (
              <button
                key={`${org.company}-${idx}`}
                type="button"
                onClick={() => onSwitchOrg(idx)}
                className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  isOrg && account.activeOrg === idx
                    ? "bg-[#226257] font-semibold text-white"
                    : "bg-transparent text-[#dce9e8] hover:bg-[#235653]"
                }`}
              >
                {org.company} · Organization
              </button>
            ))}
            <button
              type="button"
              onClick={onNewOrg}
              className="w-full cursor-pointer rounded-lg bg-transparent px-3 py-2 text-left text-sm text-[#7ce1b9] hover:bg-[#235653]"
            >
              + Register organization
            </button>
          </div>
        </div>

        <div className="mt-8 space-y-2 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={onReturnLogin}
            className="w-full cursor-pointer rounded-lg bg-[#234447] px-3 py-2 text-left text-sm text-white hover:bg-[#2d575b]"
          >
            Back to login screen
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full cursor-pointer rounded-lg bg-transparent px-3 py-2 text-left text-sm text-[#f4b6b6] hover:bg-[#234447]"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="p-6 md:p-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="rounded-2xl bg-gradient-to-r from-[#103438] to-[#176b5b] p-7 text-white">
            <div className="text-xs font-bold uppercase tracking-widest text-[#7ce1b9]">
              {isOrg ? "Organization Workspace" : "Personal Space"}
            </div>
            <h1 className="mt-1 text-3xl font-bold">
              {isOrg
                ? `Welcome to ${account.company || "Organization"}`
                : `Welcome${account.name ? `, ${account.name}` : ""}`}
            </h1>
            <p className="mt-1 text-sm text-[#d1eee4]">
              {isOrg
                ? `${account.type || "Organization"} · ${account.city || "Location"} · ${account.size || "Team"}`
                : `${account.headline || "Professional profile"} · ${account.location || "JOBSIN-360 Member"}`}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {(isOrg
              ? [
                  ["Employees", "0"],
                  ["Active vacancies", "0"],
                  ["Recruitment credits", "0"],
                ]
              : [
                  ["Courses started", "3"],
                  ["Saved jobs", "2"],
                  ["Profile status", "Active"],
                ]
            ).map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-[#dce6e3] bg-white p-5"
              >
                <div className="text-xs font-medium text-[#657d7b]">
                  {label}
                </div>
                <div className="mt-2 text-2xl font-bold text-[#183638]">
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#dce6e3] bg-white p-6">
            <h2 className="text-lg font-bold text-[#183638]">
              Authenticated Session Active
            </h2>
            <p className="mt-1.5 text-sm text-[#657d7b]">
              You have successfully signed in
              {account.previewOrganization
                ? " (preview organization mode)"
                : ""}{" "}
              using{" "}
              <span className="font-semibold text-[#183638]">
                {account.authkey || account.email || account.mobile || "demo session"}
              </span>
              .
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
