/**
 * Read-only adapters to the owners Hire Talent depends on (HLD §3 / LLD §3.1).
 * Each function stands in for a backend port and only READS existing
 * modules through their public exports — no other module is modified.
 *
 *   IdentityFactsPort.verifiedContacts      → @/lib/demo-auth (signed-in account)
 *   ProfileProjectionPort / ReadinessPort   → Find a Job professional profile store (read-only)
 *   assertMembership / assertGrant          → My Organization memberships (registered, joined, approved), read-only
 *   CompanyDomainPort.resolve               → mock company-domain registry below (D-15 stand-in)
 */

import { getAccountByKey } from "@/lib/demo-auth";
import { getProfileSnapshot } from "@/features/find-a-job";
import { companies, readRecords, workspaceIdentity } from "@/features/organization/model";
import { orgContextId } from "./htStore";
import type { DemoAccount } from "@/types/auth";
import type { HireTalentState, ProfessionalDraft, ReadinessItem } from "../types";

// ───────────── identity ─────────────

export function readAccount(accountKey: string): DemoAccount | null {
  try {
    return getAccountByKey(accountKey);
  } catch {
    return null;
  }
}

export interface VerifiedContacts {
  email: string | null;
  mobile: string | null;
  /** True only when the second contact is a SIMULATED Module 1 verification. */
  simulatedSecondary: boolean;
  dual: boolean;
}

/** IdentityFactsPort.verifiedContacts — sign-in identifier is verified; the other only if M1 has it. */
export function verifiedContacts(accountKey: string, state: HireTalentState): VerifiedContacts {
  const account = readAccount(accountKey);
  let email: string | null = null;
  let mobile: string | null = null;
  if (accountKey.startsWith("mobile:")) mobile = accountKey.slice(7);
  if (accountKey.startsWith("email:")) email = accountKey.slice(6);
  if (account?.email && account.mobile) {
    email = email ?? account.email;
    mobile = mobile ?? `${account.country || "+91"} ${account.mobile}`;
  }
  let simulatedSecondary = false;
  if ((!email || !mobile) && state.demo.secondaryContactVerified) {
    simulatedSecondary = true;
    if (!email) email = "demo-secondary@example.com";
    if (!mobile) mobile = "+91 90000 00000";
  }
  return { email, mobile, simulatedSecondary, dual: Boolean(email && mobile) };
}

// ───────────── profile (canonical professional facts) ─────────────

export interface ProfessionalFacts {
  fullName: string;
  location: string;
  designation: string;
  company: string;
  isAdultConfirmed: boolean;
  /** Where each value currently comes from (for the "from your profile" hints). */
  source: Partial<Record<keyof Omit<ProfessionalFacts, "source" | "version">, "profile" | "account" | "hire-talent">>;
  /** Changes whenever employment facts change (binds company authorization). */
  version: string;
}

/** Canonical facts as owned by the profile (Find a Job professional profile = M2 stand-in) and account. */
export function canonicalFacts(accountKey: string): Omit<ProfessionalFacts, "version"> {
  const record = getProfileSnapshot(accountKey);
  const account = readAccount(accountKey);
  const d = record?.details;
  const source: ProfessionalFacts["source"] = {};
  const pick = (key: keyof ProfessionalFacts["source"], fromProfile?: string, fromAccount?: string) => {
    if (fromProfile && fromProfile.trim()) {
      source[key] = "profile";
      return fromProfile.trim();
    }
    if (fromAccount && fromAccount.trim()) {
      source[key] = "account";
      return fromAccount.trim();
    }
    return "";
  };
  const isAdult = Boolean(d?.isAdultConfirmed);
  if (isAdult) source.isAdultConfirmed = "profile";
  return {
    fullName: pick("fullName", d?.fullName, account?.name),
    location: pick("location", d?.location, account?.location || account?.city),
    designation: pick("designation", d?.designation, account?.headline),
    company: pick("company", d?.currentCompany, undefined),
    isAdultConfirmed: isAdult,
    source,
  };
}

/**
 * Effective facts: confirmed Hire Talent shared edits (held locally because
 * the M2 ProfileWritePort is not available to this feature) take precedence
 * over canonical values; the age decision is never downgraded.
 */
export function effectiveFacts(accountKey: string, state: HireTalentState): ProfessionalFacts {
  const canon = canonicalFacts(accountKey);
  const draft: ProfessionalDraft | null = state.profile.professionalConfirmed;
  const source = { ...canon.source };
  const take = (key: "fullName" | "location" | "designation" | "company") => {
    const local = draft?.[key]?.trim();
    if (local && local !== canon[key]) {
      source[key] = "hire-talent";
      return local;
    }
    return canon[key];
  };
  const facts = {
    fullName: take("fullName"),
    location: take("location"),
    designation: take("designation"),
    company: take("company"),
    isAdultConfirmed: canon.isAdultConfirmed || Boolean(draft?.isAdultConfirmed),
  };
  if (!canon.isAdultConfirmed && draft?.isAdultConfirmed) source.isAdultConfirmed = "hire-talent";
  return {
    ...facts,
    source,
    version: `${normalizeCompany(facts.company)}|${facts.designation.trim().toLowerCase()}`,
  };
}

/** RE-01 readiness for interest / invitations / vacancy submission. */
export function missingReadiness(facts: ProfessionalFacts, level: "browse" | "engage"): ReadinessItem[] {
  const missing: ReadinessItem[] = [];
  if (!facts.isAdultConfirmed) missing.push("age");
  if (level === "browse") return missing;
  if (facts.fullName.trim().length < 2) missing.push("fullName");
  if (facts.location.trim().length < 2) missing.push("location");
  if (facts.designation.trim().length < 2) missing.push("designation");
  return missing;
}

export const READINESS_LABELS: Record<ReadinessItem, string> = {
  fullName: "Full name",
  location: "PIN code or location",
  designation: "Current designation / role",
  age: "Confirmation that you are 18 or older",
};

// ───────────── My Organization (membership / grants) ─────────────

export interface Membership {
  index: number;
  contextId: string;
  /** My Organization workspace id (the same for every member of the organization). */
  workspaceId: string;
  organizationName: string;
  role: string;
  city: string;
  authorized: boolean;
  canRecruit: boolean;
  isAdmin: boolean;
}

const RECRUIT_ROLE = /founder|owner|admin|hr|recruit|director|manager|talent/i;
const ADMIN_ROLE = /founder|owner|admin/i;

/**
 * assertMembership / assertGrant stand-in: live read of My Organization — organizations the
 * account registered (authorized once verified), joined by invitation, or was approved into.
 */
export function memberships(accountKey: string): Membership[] {
  const account = readAccount(accountKey);
  if (!account || typeof window === "undefined") return [];
  let list: ReturnType<typeof companies> = [];
  try {
    list = companies({ ...account, authkey: account.authkey ?? accountKey }, readRecords(accountKey));
  } catch {
    return [];
  }
  return list
    .filter((org) => Boolean(org.name))
    .map((org, index) => {
      const workspaceId = workspaceIdentity(org.id, accountKey);
      const role = org.role || "Member";
      const authorized = !org.pending;
      return {
        index,
        contextId: orgContextId(workspaceId),
        workspaceId,
        organizationName: org.name,
        role,
        city: org.city || "",
        authorized,
        canRecruit: authorized && RECRUIT_ROLE.test(role),
        isAdmin: authorized && ADMIN_ROLE.test(role),
      };
    });
}

// ───────────── company domains (CompanyDomainPort / D-15 mock) ─────────────

export function normalizeCompany(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/\b(private|pvt|limited|ltd|llp|inc|co)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

interface CompanyDomainRecord {
  name: string;
  domains: string[];
}

/** Staff-curated company → domain evidence (mock). */
export const COMPANY_DOMAIN_REGISTRY: CompanyDomainRecord[] = [
  { name: "Vista’s Learning", domains: ["vistaslearning.in"] },
  { name: "Coastal Traders Pvt Ltd", domains: ["coastaltraders.in"] },
  { name: "Infosys", domains: ["infosys.com"] },
  { name: "Tata Consultancy Services", domains: ["tcs.com"] },
  { name: "Wipro", domains: ["wipro.com"] },
  { name: "Zoho Corporation", domains: ["zohocorp.com", "zoho.com"] },
  { name: "Bright Minds Academy", domains: [] },
];

export function resolveCompanyDomain(company: string): CompanyDomainRecord | null {
  const key = normalizeCompany(company);
  if (!key) return null;
  return COMPANY_DOMAIN_REGISTRY.find((c) => normalizeCompany(c.name) === key) ?? null;
}

export function emailDomain(email: string): string {
  return email.trim().toLowerCase().split("@")[1] ?? "";
}

export function maskEmail(email: string): string {
  const [user, domain] = email.trim().toLowerCase().split("@");
  if (!user || !domain) return email;
  return `${user.slice(0, 2)}${"•".repeat(Math.max(2, user.length - 2))}@${domain}`;
}

/** Non-cryptographic digest — the mock never stores the raw work-email address. */
export function digest(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
