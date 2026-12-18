"use client";
import Link from "next/link";
import React, { useState } from "react";
import type { OrganizationData } from "@/types/auth";
import { workspaceUrl } from "./notifications";
import { OrgLogo } from "./OrgLogo";
import {
  ArrowIcon,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  CheckIcon,
  ClockIcon,
  FIELD,
  InfoIcon,
  LABEL,
  Notice,
  OrgPage,
  PageTitle,
} from "./ui";

/* Same values the onboarding organization steps use, so saved data stays compatible. */
const ORG_TYPES: { value: string; hint: string }[] = [
  { value: "Private company", hint: "Registered businesses of any size" },
  { value: "Sole proprietorship", hint: "Owned and run by one person" },
  { value: "Partnership", hint: "Two or more partners, including LLPs" },
  { value: "School / institution", hint: "Schools, colleges and training centres" },
  { value: "Nonprofit / trust", hint: "NGOs, trusts and societies" },
  { value: "Recruitment agency", hint: "Hires on behalf of other companies" },
];
const OTHER_TYPE = "Other";
const OTHER_TYPE_LIMIT = 40;
const TEAM_SIZES: [string, string][] = [
  ["Just me", "Founder or independent business"],
  ["2–10", "Small team"],
  ["11–50", "Growing business"],
  ["51–200", "Medium business"],
  ["201–1000", "Large business"],
  ["1000+", "Enterprise"],
];
const ORG_GOALS: [string, string][] = [
  ["Build company profile", "Show who you are to job seekers and partners"],
  ["Hire talent", "Post vacancies and review applicants"],
  ["Manage recruiters", "Give your hiring team access and credits"],
  ["Train employees", "Assign courses and track progress"],
  ["Connect employees", "Keep your team in one workspace"],
];
const ROLES: [string, string][] = [
  ["Founder / Owner", "You started or own the organization"],
  ["Authorized representative", "You act for it, for example HR or admin"],
  ["Employee", "You work there"],
];
const INDUSTRY_SUGGESTIONS = [
  "Education", "Education technology", "IT services", "Healthcare", "Manufacturing",
  "Retail", "Financial services", "Staffing and recruiting", "Media", "Logistics",
];
const STEP_LABELS = ["Company details", "Goals", "Your association"];

const EMPTY: OrganizationData = { company: "", type: "", industry: "", city: "", size: "", role: "", authorized: false, orggoals: [] };

/**
 * Register organization: 3 steps (company details, goals, association) with a live preview,
 * then a "Registration received" screen. Validation matches the existing registration rules.
 * `onSave` stores the organization and returns its id so the finished screen can link to it.
 */
export function Registration({
  onSave,
  onCancel,
  onOpenJoin,
}: {
  /** Saves the organization; returns its id, or null when it could not be saved (the error is shown by the page). */
  onSave: (org: OrganizationData) => string | null;
  onCancel: () => void;
  onOpenJoin?: () => void;
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OrganizationData>(EMPTY);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);

  function change(patch: Partial<OrganizationData>) {
    setError("");
    setData((prev) => ({ ...prev, ...patch }));
  }

  const isOther = data.type === OTHER_TYPE;
  const typeOk = Boolean(data.type) && (!isOther || Boolean(data.otherType?.trim()));
  const detailsOk = typeOk && [data.company, data.industry, data.city, data.size].every((value) => value.trim());
  const emailBad = Boolean(data.workemail?.trim()) && !/^\S+@\S+\.\S+$/.test(data.workemail!.trim());
  const showErrors1 = tried && step === 1;
  const showErrors3 = tried && step === 3;

  function next() {
    if (step === 1) {
      if (!detailsOk) {
        setTried(true);
        return setError(isOther && !data.otherType?.trim() ? "Tell us what kind of organization it is." : "Complete the company details to continue.");
      }
    }
    if (step === 3) {
      setTried(true);
      if (data.role === "Employee") return setError("Use Join organization to request employee access.");
      if (!data.role || !data.authorized) return setError("Select your role and confirm your authority to register.");
      if (emailBad) return setError("Enter a valid work email.");
      const id = onSave({
        ...data,
        company: data.company.trim(),
        industry: data.industry.trim(),
        city: data.city.trim(),
        otherType: isOther ? data.otherType?.trim() : undefined,
        workemail: data.workemail?.trim() || undefined,
        website: data.website?.trim() || undefined,
      });
      if (id === null) return;
      setSavedId(id);
      setStep(4);
      setTried(false);
      return;
    }
    setTried(false);
    setError("");
    setStep(step + 1);
  }

  function back() {
    setError("");
    setTried(false);
    setStep(Math.max(1, step - 1));
  }

  const typeLabel = isOther ? data.otherType?.trim() || "Other" : data.type || "Organization type";

  return (
    <OrgPage onBack={onCancel} crumbs={[{ label: "Create organization", onClick: onCancel }, { label: "Register" }]}>
      <PageTitle title="Register your organization" />

      {step < 4 && (
        <ol className="m-0 mt-5 grid max-w-[1100px] list-none grid-cols-3 gap-2.5 p-0" aria-label="Registration steps">
          {STEP_LABELS.map((label, index) => {
            const number = index + 1;
            const current = number === step;
            const done = number < step;
            return (
              <li key={label} aria-current={current ? "step" : undefined} className="min-w-0">
                <div className={`h-1 rounded-sm ${done || current ? "bg-[#1C6B53]" : "bg-[#DCE4E0]"}`} />
                <div className={`mt-2 truncate text-[12.5px] ${current ? "font-bold text-[#13201C]" : done ? "font-medium text-[#1C6B53]" : "text-[#5B6A65]"}`}>
                  {number}. {label}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-6 flex max-w-[1100px] flex-wrap items-start gap-8">
        <section className={`${CARD} min-w-0 flex-[999_1_520px] p-5 sm:p-6`}>
          {step === 1 && (
            <>
              <h2 className="m-0 text-[22px] font-bold">Company details</h2>
              <p className="mb-5 mt-1.5 text-sm text-[#5B6A65]">The basics people see when they find your organization.</p>

              <div id="orgTypeLabel" className="mb-3 text-[15px] font-bold">
                Organization type <span className="text-[#A12C2C]">*</span>
              </div>
              <div role="radiogroup" aria-labelledby="orgTypeLabel" className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 xl:grid-cols-3">
                {ORG_TYPES.map((type) => {
                  const selected = data.type === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => change({ type: type.value })}
                      className={`relative cursor-pointer rounded-[14px] border-[1.5px] bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(19,32,28,0.08)] ${
                        selected ? "border-[#1C6B53] shadow-[0_6px_18px_rgba(28,107,83,0.14)]" : showErrors1 && !data.type ? "border-[#D64545]" : "border-[#E3E9E6]"
                      }`}
                    >
                      <span className="block pr-6 text-[14.5px] font-bold">{type.value}</span>
                      <span className="mt-1 block text-[12.5px] leading-snug text-[#5B6A65]">{type.hint}</span>
                      <RadioDot selected={selected} className="absolute right-3 top-3" />
                    </button>
                  );
                })}
                <div
                  className={`col-span-full rounded-[14px] border-[1.5px] border-dashed ${
                    isOther ? "border-[#1C6B53] bg-[#F3FAF6]" : showErrors1 && !data.type ? "border-[#D64545]" : "border-[#C9D5CF] bg-white"
                  }`}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isOther}
                    onClick={() => change({ type: OTHER_TYPE })}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border-0 bg-transparent px-4 py-3.5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-bold">Other</span>
                      <span className="mt-0.5 block text-[12.5px] text-[#5B6A65]">Not listed? Tell us what kind of organization it is.</span>
                    </span>
                    <RadioDot selected={isOther} />
                  </button>
                  {isOther && (
                    <div className="px-4 pb-4">
                      <label htmlFor="orgOtherType" className="sr-only">Kind of organization</label>
                      <input
                        id="orgOtherType"
                        value={data.otherType ?? ""}
                        maxLength={OTHER_TYPE_LIMIT}
                        onChange={(e) => change({ otherType: e.target.value })}
                        placeholder="For example: Hospital, Cooperative society"
                        className={`${FIELD} ${showErrors1 && !data.otherType?.trim() ? "border-[#D64545]" : ""}`}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="orgName" className={LABEL}>Organization name *</label>
                  <input id="orgName" value={data.company} onChange={(e) => change({ company: e.target.value })} placeholder="For example: Brightpath Academy"
                    className={`${FIELD} ${showErrors1 && !data.company.trim() ? "border-[#D64545]" : ""}`} />
                </div>
                <div>
                  <label htmlFor="orgIndustry" className={LABEL}>Industry *</label>
                  <input id="orgIndustry" list="orgIndustryOptions" value={data.industry} onChange={(e) => change({ industry: e.target.value })} placeholder="For example: Education"
                    className={`${FIELD} ${showErrors1 && !data.industry.trim() ? "border-[#D64545]" : ""}`} />
                  <datalist id="orgIndustryOptions">
                    {INDUSTRY_SUGGESTIONS.map((industry) => <option key={industry} value={industry} />)}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="orgCity" className={LABEL}>Location *</label>
                  <input id="orgCity" value={data.city} onChange={(e) => change({ city: e.target.value })} placeholder="City, for example: Chennai"
                    className={`${FIELD} ${showErrors1 && !data.city.trim() ? "border-[#D64545]" : ""}`} />
                </div>
              </div>

              <div id="orgSizeLabel" className="mb-3 mt-6 text-[15px] font-bold">
                How big is your team? <span className="text-[#A12C2C]">*</span>
              </div>
              <div role="radiogroup" aria-labelledby="orgSizeLabel" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {TEAM_SIZES.map(([size, hint]) => {
                  const selected = data.size === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => change({ size })}
                      className={`cursor-pointer rounded-xl border-[1.5px] px-3.5 py-3 text-left transition-colors ${
                        selected ? "border-[#1C6B53] bg-[#E8F5EF]" : showErrors1 && !data.size ? "border-[#D64545] bg-white" : "border-[#E3E9E6] bg-white hover:border-[#1C6B53]/50"
                      }`}
                    >
                      <span className="block text-[15px] font-bold">{size}</span>
                      <span className="mt-0.5 block text-[12.5px] text-[#5B6A65]">{hint}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="m-0 text-[22px] font-bold">What do you want to do on JOBSIN-360?</h2>
              <p className="mb-5 mt-1.5 text-sm text-[#5B6A65]">Pick any that apply. It&apos;s optional, and you can change it later.</p>
              <div role="group" aria-label="Organization goals" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ORG_GOALS.map(([goal, hint]) => {
                  const goals = data.orggoals ?? [];
                  const selected = goals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => change({ orggoals: selected ? goals.filter((g) => g !== goal) : [...goals, goal] })}
                      className={`flex cursor-pointer items-start gap-3 rounded-[14px] border-[1.5px] p-4 text-left transition-colors ${
                        selected ? "border-[#1C6B53] bg-[#F3FAF6]" : "border-[#E3E9E6] bg-white hover:border-[#1C6B53]/50"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-bold">{goal}</span>
                        <span className="mt-1 block text-[13px] leading-snug text-[#5B6A65]">{hint}</span>
                      </span>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${selected ? "border-[#1C6B53] bg-[#1C6B53] text-white" : "border-[#C9D5CF] bg-white text-transparent"}`}>
                        <CheckIcon size={13} />
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4">
                <Notice>We&apos;ll tailor your workspace to these goals. You can change them later.</Notice>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="m-0 text-[22px] font-bold">Confirm your association</h2>
              <p className="mb-5 mt-1.5 text-sm text-[#5B6A65]">Tell us how you&apos;re connected to {data.company.trim() || "this organization"}.</p>
              <div id="orgRoleLabel" className="mb-3 text-[15px] font-bold">
                Your role <span className="text-[#A12C2C]">*</span>
              </div>
              <div role="radiogroup" aria-labelledby="orgRoleLabel" className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ROLES.map(([role, hint]) => {
                  const selected = data.role === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => { setTried(false); change({ role }); }}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border-[1.5px] p-3.5 text-left transition-colors ${
                        selected ? "border-[#1C6B53] bg-[#F3FAF6]" : showErrors3 && !data.role ? "border-[#D64545] bg-white" : "border-[#E3E9E6] bg-white hover:border-[#1C6B53]/50"
                      }`}
                    >
                      <RadioDot selected={selected} className="mt-0.5" />
                      <span>
                        <span className="block text-[14.5px] font-bold">{role}</span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug text-[#5B6A65]">{hint}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {data.role === "Employee" && (
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-[#F1E2B8] bg-[#FFF8E8] px-3.5 py-3 text-sm text-[#5C4300]">
                  <InfoIcon />
                  <span className="min-w-[200px] flex-1">Employees don&apos;t register organizations. Ask to join it instead, and its owner will set your role.</span>
                  {onOpenJoin && (
                    <button type="button" className={`${BTN_SECONDARY} min-h-9`} onClick={onOpenJoin}>Go to Join organization</button>
                  )}
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="orgWorkEmail" className={LABEL}>Official work email <span className="font-normal text-[#5B6A65]">(optional)</span></label>
                  <input id="orgWorkEmail" type="email" value={data.workemail ?? ""} onChange={(e) => change({ workemail: e.target.value })} placeholder="you@yourorganization.com"
                    className={`${FIELD} ${showErrors3 && emailBad ? "border-[#D64545]" : ""}`} />
                </div>
                <div>
                  <label htmlFor="orgWebsite" className={LABEL}>Company website <span className="font-normal text-[#5B6A65]">(optional)</span></label>
                  <input id="orgWebsite" value={data.website ?? ""} onChange={(e) => change({ website: e.target.value })} placeholder="https://" className={FIELD} />
                </div>
              </div>

              <label className={`mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border bg-[#F7FAF8] p-3.5 ${showErrors3 && !data.authorized ? "border-[#D64545]" : "border-[#EBF0ED]"}`}>
                <input type="checkbox" checked={data.authorized} onChange={(e) => change({ authorized: e.target.checked })} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#1C6B53]" />
                <span className="text-sm leading-relaxed text-[#2C3A35]">I confirm I am authorized to register this organization.</span>
              </label>
              <div className="mt-3.5">
                <Notice>You can build your company profile right away. Official recruitment and sensitive administration open once a Vistas admin verifies your organization.</Notice>
              </div>
            </>
          )}

          {step === 4 && <Finished name={data.company} savedId={savedId} />}

          {error && step < 4 && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}

          {step < 4 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F0] pt-4">
              {step > 1 ? (
                <button type="button" className={BTN_SECONDARY} onClick={back}>Back</button>
              ) : (
                <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-[#5B6A65] hover:text-[#13201C]" onClick={onCancel}>Cancel</button>
              )}
              <div className="ml-auto flex items-center gap-3">
                <span className="text-[13px] text-[#5B6A65]">Step {step} of 3</span>
                {step === 2 && (
                  <button type="button" className="cursor-pointer border-0 bg-transparent px-1 py-2 text-sm font-semibold text-[#5B6A65] hover:text-[#13201C]" onClick={next}>Skip</button>
                )}
                <button type="button" className={BTN_PRIMARY} onClick={next}>
                  {step === 3 ? "Create organization" : "Continue"} <ArrowIcon />
                </button>
              </div>
            </div>
          )}
        </section>

        <Preview data={data} typeLabel={typeLabel} pending={step >= 3} />
      </div>
    </OrgPage>
  );
}

function RadioDot({ selected, className = "" }: { selected: boolean; className?: string }) {
  return (
    <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#1C6B53]" : "border-[#C9D5CF]"} ${className}`}>
      <span className={`h-2 w-2 rounded-full ${selected ? "bg-[#1C6B53]" : "bg-transparent"}`} />
    </span>
  );
}

function Preview({ data, typeLabel, pending }: { data: OrganizationData; typeLabel: string; pending: boolean }) {
  const name = data.company.trim();
  const rows: [string, string][] = [
    ["Industry", data.industry.trim()],
    ["Team size", data.size],
    ["Your role", data.role],
  ];
  return (
    <aside className="w-full min-w-0 flex-[1_1_300px] lg:max-w-[360px]">
      <div className="mb-2.5 text-xs font-bold uppercase tracking-[1px] text-[#5B6A65]">Live preview</div>
      <div className={`${CARD} overflow-hidden`}>
        <div className="h-20 bg-[#E4F3EC] bg-[radial-gradient(rgba(19,32,28,0.08)_1px,transparent_1px)] bg-[length:12px_12px]" />
        <div className="px-5 pb-5">
          <div className="-mt-8 inline-flex rounded-[18px] border-4 border-white bg-white">
            {name ? <OrgLogo name={name} size={56} /> : (
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8ECEA] text-lg font-bold text-[#93A39D]">?</span>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <div className={`text-xl font-bold ${name ? "text-[#13201C]" : "text-[#93A39D]"}`}>{name || "Your organization"}</div>
            {pending && <span className="rounded-full bg-[#FFF4DE] px-2.5 py-0.5 text-[11.5px] font-bold text-[#7A5300]">Pending verification</span>}
          </div>
          <div className="mt-1 text-[13.5px] text-[#5B6A65]">{typeLabel} · {data.city.trim() || "Location"}</div>
          <dl className="m-0 mt-4 flex flex-col gap-2 border-t border-[#EEF2F0] pt-3.5 text-[13.5px]">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-[#5B6A65]">{label}</dt>
                <dd className={`m-0 text-right font-semibold ${value ? "text-[#13201C]" : "text-[#93A39D]"}`}>{value || "Not set"}</dd>
              </div>
            ))}
          </dl>
          {(data.orggoals ?? []).length > 0 && (
            <>
              <div className="mt-4 text-xs font-bold uppercase tracking-[0.6px] text-[#5B6A65]">Goals</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(data.orggoals ?? []).map((goal) => (
                  <span key={goal} className="rounded-full bg-[#E4F3EC] px-2.5 py-1 text-xs font-semibold text-[#1C6B53]">{goal}</span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#5B6A65]">How your organization appears in the directory and in your workspace.</p>
    </aside>
  );
}

function Finished({ name, savedId }: { name: string; savedId: string | null }) {
  const steps: { state: "done" | "now" | "later"; title: string; body: string }[] = [
    { state: "done", title: "Registered", body: "You submitted the company details." },
    { state: "now", title: "Vistas admin review", body: "We check the organization and confirm who receives Owner access." },
    { state: "later", title: "Owner dashboard unlocks", body: "People, Assigned learning, Vacancies, Reports and credits." },
  ];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3.5">
        <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[#1C6B53] text-white"><CheckIcon size={24} /></span>
        <div className="min-w-[220px] flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="m-0 text-[22px] font-bold">Registration received</h2>
            <span className="rounded-full bg-[#FFF1D2] px-2.5 py-1 text-xs font-bold text-[#7A5300]">Pending verification</span>
          </div>
          <p className="mb-0 mt-1 text-sm leading-relaxed text-[#5B6A65]">{name.trim()} registered. Verification is pending.</p>
        </div>
      </div>
      <ol className="m-0 mt-6 list-none p-0">
        {steps.map((item, index) => (
          <li key={item.title} className="relative flex gap-3.5 pb-4">
            {index < steps.length - 1 && <span className="absolute bottom-0 left-[13px] top-[30px] w-0.5 bg-[#E3E9E6]" />}
            <span className={`relative z-[1] flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
              item.state === "done" ? "bg-[#1C6B53] text-white" : item.state === "now" ? "bg-[#FFF1D2] text-[#7A5300]" : "bg-[#EEF2F0] text-[#7D8A84]"
            }`}>
              {item.state === "done" ? <CheckIcon size={14} /> : <ClockIcon size={14} />}
            </span>
            <div>
              <div className="text-[14.5px] font-semibold">{item.title}</div>
              <div className="mt-0.5 text-[13px] leading-relaxed text-[#5B6A65]">{item.body}</div>
            </div>
          </li>
        ))}
      </ol>
      {savedId && (
        <div className="mt-2 flex flex-wrap gap-3 border-t border-[#EEF2F0] pt-4">
          <Link href={workspaceUrl(savedId)} className={BTN_PRIMARY}>Open {name.trim()} <ArrowIcon /></Link>
        </div>
      )}
    </div>
  );
}
