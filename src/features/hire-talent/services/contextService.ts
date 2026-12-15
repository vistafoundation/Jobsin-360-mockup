/**
 * Hiring contexts, authorization and the company work-email challenge
 * (HLD §2, §6; LLD §4, §5.1, §5.4). Mock implementation: every check below
 * stands in for a server-side check and must not be trusted as real security.
 */

import { HireError } from "./errors";
import {
  digest,
  emailDomain,
  maskEmail,
  memberships,
  normalizeCompany,
  resolveCompanyDomain,
  verifiedContacts,
  type Membership,
  type ProfessionalFacts,
} from "./ownerAdapters";
import { htNow, nextId, withScoped } from "./htStore";
import type {
  ActiveSelection,
  CompanyAuthorization,
  HireTalentState,
  HiringContext,
  RepresentationMode,
} from "../types";

export const PERSONAL_CONTEXT_ID = "personal";

export interface ContextOption {
  contextId: string;
  mode: RepresentationMode;
  label: string;
  detail: string;
  available: boolean;
  reason?: string;
}

export interface AuthorizedScope {
  contextId: string;
  mode: RepresentationMode;
  payerId: string;
  payerLabel: string;
  label: string;
  membership: Membership | null;
  authorization: CompanyAuthorization | null;
}

// ───────────── company authorization liveness ─────────────

/** The one ACTIVE authorization that still matches current employment and domain evidence. */
export function liveAuthorization(state: HireTalentState, facts: ProfessionalFacts): CompanyAuthorization | null {
  const company = normalizeCompany(facts.company);
  if (!company) return null;
  return (
    Object.values(state.authorizations).find(
      (a) =>
        a.status === "ACTIVE" &&
        a.normalizedCompany === company &&
        a.employment.profileVersion === facts.version &&
        a.domainEvidenceVersion === state.demo.domainEvidenceVersion &&
        (resolveCompanyDomain(a.company)?.domains ?? []).includes(a.domain)
    ) ?? null
  );
}

export function listContextOptions(accountKey: string, state: HireTalentState, facts: ProfessionalFacts): ContextOption[] {
  const auth = liveAuthorization(state, facts);
  const options: ContextOption[] = [
    {
      contextId: PERSONAL_CONTEXT_ID,
      mode: "PERSONAL",
      label: "Personal hiring",
      detail: "For your own project or requirement · personal credits",
      available: true,
    },
    {
      contextId: PERSONAL_CONTEXT_ID,
      mode: "COMPANY_SELF_SERVICE",
      label: auth ? `Hiring for ${auth.company}` : "Hiring for my company",
      detail: auth
        ? `Work email verified (${auth.workEmailMasked}) · personal credits`
        : "Needs a verified work email · personal credits",
      available: Boolean(auth),
      reason: auth ? undefined : "Verify your company work email to use this mode.",
    },
  ];
  for (const m of memberships(accountKey)) {
    options.push({
      contextId: m.contextId,
      mode: "OFFICIAL",
      label: m.organizationName,
      detail: `Official organization hiring · ${m.role} · organization credits`,
      available: m.canRecruit,
      reason: m.canRecruit
        ? undefined
        : m.authorized
          ? "Your organization role does not include recruitment permission."
          : "This organization is waiting for verification in My Organization.",
    });
  }
  return options;
}

/** Context → role/grant check. Throws CONTEXT_NOT_AUTHORIZED; never falls back to another context. */
export function authorizeSelection(
  accountKey: string,
  state: HireTalentState,
  facts: ProfessionalFacts,
  selection: ActiveSelection | null
): AuthorizedScope {
  if (!selection) throw new HireError("CONTEXT_NOT_AUTHORIZED", "Choose a hiring context first.");
  if (selection.mode === "OFFICIAL") {
    const m = memberships(accountKey).find((x) => x.contextId === selection.contextId);
    if (!m || !m.canRecruit) throw new HireError("CONTEXT_NOT_AUTHORIZED");
    return {
      contextId: m.contextId,
      mode: "OFFICIAL",
      payerId: m.contextId,
      payerLabel: `${m.organizationName} (organization)`,
      label: m.organizationName,
      membership: m,
      authorization: null,
    };
  }
  if (selection.contextId !== PERSONAL_CONTEXT_ID) throw new HireError("CONTEXT_NOT_AUTHORIZED");
  if (selection.mode === "COMPANY_SELF_SERVICE") {
    const auth = liveAuthorization(state, facts);
    if (!auth) {
      throw new HireError(
        "CONTEXT_NOT_AUTHORIZED",
        "Your company work-email authorization is missing or no longer valid. Verify again, or switch to Personal hiring."
      );
    }
    return {
      contextId: PERSONAL_CONTEXT_ID,
      mode: "COMPANY_SELF_SERVICE",
      payerId: PERSONAL_CONTEXT_ID,
      payerLabel: "Personal credits",
      label: `Hiring for ${auth.company}`,
      membership: null,
      authorization: auth,
    };
  }
  return {
    contextId: PERSONAL_CONTEXT_ID,
    mode: "PERSONAL",
    payerId: PERSONAL_CONTEXT_ID,
    payerLabel: "Personal credits",
    label: "Personal hiring",
    membership: null,
    authorization: null,
  };
}

export function selectContext(
  accountKey: string,
  state: HireTalentState,
  facts: ProfessionalFacts,
  selection: ActiveSelection
): HireTalentState {
  const scope = authorizeSelection(accountKey, state, facts, selection);
  const contexts = { ...state.contexts };
  if (!contexts[scope.contextId]) {
    const ctx: HiringContext = {
      id: scope.contextId,
      kind: scope.mode === "OFFICIAL" ? "ORGANIZATION" : "PERSONAL_ACCOUNT",
      label: scope.mode === "OFFICIAL" ? scope.label : "Personal",
      organizationName: scope.membership?.organizationName,
      createdAt: new Date(htNow(state)).toISOString(),
    };
    contexts[scope.contextId] = ctx;
  }
  return { ...state, contexts, active: { contextId: scope.contextId, mode: scope.mode } };
}

export const DUAL_VERIFICATION_NOTICE =
  "This action needs both a verified email and a verified mobile number on your account. You can continue now — verify your second contact soon so candidates can trust your jobs and messages.";

/**
 * RE-05 dual verification (email AND mobile verified in Module 1) is advisory in
 * this build: it never blocks. Returns the notice to show, or null when verified.
 */
export function dualVerificationNotice(accountKey: string, state: HireTalentState): string | null {
  return verifiedContacts(accountKey, state).dual ? null : DUAL_VERIFICATION_NOTICE;
}

// ───────────── company work-email challenge (M1 WorkEmailChallengePort mock) ─────────────

export const OTP_POLICY = {
  length: 6,
  validityMs: 10 * 60_000,
  maxAttempts: 5,
  resendIntervalMs: 60_000,
  maxSendsPerHour: 5,
} as const;

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function assertSendBudget(state: HireTalentState, now: number): number[] {
  const recent = state.otpSends.filter((t) => now - t < 3600_000);
  if (recent.length >= OTP_POLICY.maxSendsPerHour) throw new HireError("OTP_SEND_LIMIT");
  return recent;
}

export function requestWorkEmailChallenge(
  state: HireTalentState,
  facts: ProfessionalFacts,
  input: { company: string; workEmail: string; currentlyEmployed: boolean }
): HireTalentState {
  const now = htNow(state);
  const company = input.company.trim();
  if (!company) throw new HireError("CURRENT_EMPLOYMENT_REQUIRED", "Select the company you are hiring for.");
  // M2: current employment must belong to the actor and match the selected company.
  if (!input.currentlyEmployed || normalizeCompany(facts.company) !== normalizeCompany(company) || !facts.designation.trim()) {
    throw new HireError("CURRENT_EMPLOYMENT_REQUIRED");
  }
  // D-15: authoritative domain evidence for the company.
  const record = resolveCompanyDomain(company);
  if (!record || record.domains.length === 0) throw new HireError("COMPANY_DOMAIN_UNAVAILABLE");
  const email = input.workEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HireError("COMPANY_EMAIL_DOMAIN_MISMATCH", "Enter a valid work email address.");
  const domain = emailDomain(email);
  if (!record.domains.includes(domain)) throw new HireError("COMPANY_EMAIL_DOMAIN_MISMATCH");
  // The resend interval applies to any new code, not only to "Resend".
  if (state.challenge && now - state.challenge.lastSentAt < OTP_POLICY.resendIntervalMs) throw new HireError("OTP_RESEND_TOO_SOON");
  const recent = assertSendBudget(state, now);
  const [id, s1] = nextId(state);
  return {
    ...s1,
    otpSends: [...recent, now],
    challenge: {
      id,
      company: record.name,
      domain,
      emailDigest: digest(email),
      emailMasked: maskEmail(email),
      bindingRef: digest(`${id}|${email}|${facts.version}|${state.demo.domainEvidenceVersion}`),
      employmentVersion: facts.version,
      demoCode: generateCode(),
      issuedAt: now,
      expiresAt: now + OTP_POLICY.validityMs,
      attempts: 0,
      lastSentAt: now,
    },
  };
}

export function resendWorkEmailChallenge(state: HireTalentState, facts: ProfessionalFacts): HireTalentState {
  const now = htNow(state);
  const ch = state.challenge;
  if (!ch) throw new HireError("OTP_EXPIRED", "Start verification again.");
  if (ch.employmentVersion !== facts.version) throw new HireError("COMPANY_AUTHORIZATION_INVALID");
  if (now - ch.lastSentAt < OTP_POLICY.resendIntervalMs) throw new HireError("OTP_RESEND_TOO_SOON");
  const recent = assertSendBudget(state, now);
  // Resend issues a fresh code for the same live binding (M1 timing); attempts reset.
  return {
    ...state,
    otpSends: [...recent, now],
    challenge: { ...ch, demoCode: generateCode(), issuedAt: now, expiresAt: now + OTP_POLICY.validityMs, attempts: 0, lastSentAt: now },
  };
}

/** Returns [nextState, outcome]; a wrong code still persists the attempt counter. */
export function verifyWorkEmailChallenge(
  state: HireTalentState,
  facts: ProfessionalFacts,
  code: string
): { next: HireTalentState; error: HireError | null } {
  const now = htNow(state);
  const ch = state.challenge;
  if (!ch) return { next: state, error: new HireError("OTP_EXPIRED", "Start verification again.") };
  if (now >= ch.expiresAt) return { next: state, error: new HireError("OTP_EXPIRED") };
  if (ch.attempts >= OTP_POLICY.maxAttempts) return { next: state, error: new HireError("OTP_ATTEMPTS_EXCEEDED") };
  if (ch.employmentVersion !== facts.version || resolveCompanyDomain(ch.company)?.domains.includes(ch.domain) !== true) {
    return { next: { ...state, challenge: null }, error: new HireError("COMPANY_AUTHORIZATION_INVALID") };
  }
  if (!/^\d{6}$/.test(code.trim()) || code.trim() !== ch.demoCode) {
    const attempts = ch.attempts + 1;
    const error =
      attempts >= OTP_POLICY.maxAttempts
        ? new HireError("OTP_ATTEMPTS_EXCEEDED")
        : new HireError("OTP_INVALID", `That code is incorrect. ${OTP_POLICY.maxAttempts - attempts} attempt(s) left.`);
    return { next: { ...state, challenge: { ...ch, attempts } }, error };
  }
  // One active authorization per user + normalized company: supersede older ones.
  const normalized = normalizeCompany(ch.company);
  const authorizations = { ...state.authorizations };
  for (const [key, a] of Object.entries(authorizations)) {
    if (a.status === "ACTIVE" && a.normalizedCompany === normalized) {
      authorizations[key] = { ...a, status: "REVOKED", revokedReason: "SUPERSEDED" };
    }
  }
  const [id, s1] = nextId(state);
  authorizations[id] = {
    id,
    company: ch.company,
    normalizedCompany: normalized,
    domain: ch.domain,
    workEmailMasked: ch.emailMasked,
    workEmailDigest: ch.emailDigest,
    employment: { company: facts.company, designation: facts.designation, profileVersion: facts.version },
    domainEvidenceVersion: state.demo.domainEvidenceVersion,
    status: "ACTIVE",
    verifiedAt: new Date(now).toISOString(),
  };
  return { next: { ...s1, authorizations, challenge: null }, error: null };
}

export function revokeAuthorization(state: HireTalentState, authorizationId: string, reason: string): HireTalentState {
  const a = state.authorizations[authorizationId];
  if (!a || a.status !== "ACTIVE") return state;
  return { ...state, authorizations: { ...state.authorizations, [authorizationId]: { ...a, status: "REVOKED", revokedReason: reason } } };
}

// ───────────── maintenance (owner events + scheduler stand-ins) ─────────────

/**
 * Runs what the backend would do on owner events and the 5-minute scheduler:
 * revoke stale company authorizations and pause their vacancies
 * (AUTHORIZATION_REVOKED), expire vacancies and invitations.
 * Returns the same object when nothing changed.
 */
export function runMaintenance(state: HireTalentState, facts: ProfessionalFacts): HireTalentState {
  const now = htNow(state);
  const iso = new Date(now).toISOString();
  let next = state;
  const live = liveAuthorization(state, facts);
  for (const a of Object.values(state.authorizations)) {
    if (a.status === "ACTIVE" && a.id !== live?.id) {
      next = revokeAuthorization(next, a.id, a.domainEvidenceVersion !== state.demo.domainEvidenceVersion ? "DOMAIN_EVIDENCE_CHANGED" : "EMPLOYMENT_CHANGED");
    }
  }
  for (const [ctxId, data] of Object.entries(next.scoped)) {
    let changed = false;
    const vacancies = { ...data.vacancies };
    for (const v of Object.values(vacancies)) {
      const authRevoked =
        v.representationMode === "COMPANY_SELF_SERVICE" &&
        v.authorizationId &&
        next.authorizations[v.authorizationId]?.status !== "ACTIVE";
      if (v.status === "PUBLISHED" && authRevoked) {
        vacancies[v.id] = {
          ...v,
          status: "PAUSED",
          pauseReason: "AUTHORIZATION_REVOKED",
          version: v.version + 1,
          updatedAt: iso,
          events: [...v.events, { seq: v.events.length + 1, type: "PAUSE", from: v.status, to: "PAUSED", actor: "SYSTEM", note: "Company authorization revoked", at: iso }],
        };
        changed = true;
      } else if (
        (v.status === "PUBLISHED" || v.status === "PAUSED" || v.status === "RESTRICTED") &&
        v.expiresAt &&
        new Date(v.expiresAt).getTime() <= now
      ) {
        vacancies[v.id] = {
          ...v,
          status: "EXPIRED",
          pauseReason: null,
          restriction: null,
          version: v.version + 1,
          updatedAt: iso,
          events: [...v.events, { seq: v.events.length + 1, type: "EXPIRY", from: v.status, to: "EXPIRED", actor: "SYSTEM", at: iso }],
        };
        changed = true;
      }
    }
    const invitations = { ...data.invitations };
    for (const inv of Object.values(invitations)) {
      if (inv.state === "PENDING" && new Date(inv.expiresAt).getTime() <= now) {
        invitations[inv.id] = { ...inv, state: "EXPIRED" };
        changed = true;
      }
    }
    if (changed) next = withScoped(next, ctxId, (d) => ({ ...d, vacancies, invitations }));
  }
  return next;
}
