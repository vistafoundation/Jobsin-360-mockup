/**
 * Talent discovery, preview, paid review, direct contact, shortlists and
 * invitations (HLD §8, LLD §5.3, §5.6, §5.7). Every read re-checks the
 * (mock) M12 privacy decision — entitlements are accounting records only.
 */

import { TALENT_BY_ID, TALENT_POOL, type TalentCandidate } from "../data/mockCandidates";
import { HireError } from "./errors";
import { htNow, nextId, payerAccount, scopedData, withScoped } from "./htStore";
import { normalizeCompany } from "./ownerAdapters";
import type { AuthorizedScope } from "./contextService";
import { charge, hasEntitlement, quoteFixed, viewPrice, type ChargeResult } from "./creditService";
import type { CandidatePolicy, ContextData, HireTalentState, SentInvitation, Shortlist, TalentFilters } from "../types";
import { cityLabel, professionLabel } from "@/features/find-a-job/jobs/data/taxonomy";

export const PAGE_SIZE = 20;
export const SAVED_SHORTLIST_ID = "saved";
export const INVITATION_DAYS = 7;

export function candidatePolicy(state: HireTalentState, c: TalentCandidate): CandidatePolicy {
  return { ...c.policy, ...state.demo.candidatePolicy[c.id] };
}

export type Access = { ok: true } | { ok: false; reason: string };

/**
 * PrivacyDecisionPort stand-in. `engaged` = the candidate applied to this
 * context or accepted its invitation (recipient-scoped disclosure), which
 * does not require unsolicited discoverability.
 */
export function accessDecision(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  c: TalentCandidate,
  engaged = false
): Access {
  // Demo only: one account plays both sides, so your own Find a Job application to your own job is reviewable.
  const ownDemoApplication = engaged && c.id.startsWith("fj:");
  if (c.accountKey === accountKey && !ownDemoApplication) return { ok: false, reason: "You cannot review your own candidate profile from a hiring context." };
  const p = candidatePolicy(state, c);
  if (p.deleted) return { ok: false, reason: "This profile is no longer available." };
  if (p.restricted) return { ok: false, reason: "This profile is not available right now." };
  const kind = scope.mode === "OFFICIAL" ? "ORGANIZATION" : "PERSONAL_ACCOUNT";
  if (p.blockedContextKinds.includes(kind)) return { ok: false, reason: "This profile is not available to you." };
  const hirerCompany =
    scope.mode === "OFFICIAL" ? scope.membership?.organizationName : scope.mode === "COMPANY_SELF_SERVICE" ? scope.authorization?.company : "";
  if (hirerCompany && p.excludedCompanies.includes(normalizeCompany(hirerCompany))) {
    return { ok: false, reason: "This profile is not available to you." };
  }
  if (!engaged && !p.discoverable) return { ok: false, reason: "This candidate is not discoverable." };
  return { ok: true };
}

/** Candidates who applied to this context's vacancies or accepted its invitations. */
export function engagedIds(data: ContextData): Set<string> {
  const ids = new Set<string>();
  Object.values(data.applications).forEach((a) => ids.add(a.candidateId));
  Object.values(data.invitations).forEach((i) => {
    if (i.state === "ACCEPTED") ids.add(i.candidateId);
  });
  return ids;
}

export function getCandidateForScope(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  candidateId: string
): TalentCandidate {
  const c = TALENT_BY_ID.get(candidateId);
  if (!c) throw new HireError("NOT_FOUND");
  const engaged = engagedIds(scopedData(state, scope.contextId)).has(candidateId);
  const decision = accessDecision(accountKey, state, scope, c, engaged);
  if (!decision.ok) throw new HireError("PRIVACY_DENIED", decision.reason);
  return c;
}

// ───────────── search ─────────────

const norm = (s: string) => s.trim().toLowerCase();

function workModeMatches(pref: string, wanted: string) {
  if (!wanted) return true;
  if (!pref) return false;
  return pref.toLowerCase().startsWith("flexible") || pref.toLowerCase() === wanted.toLowerCase();
}

export function matchesFilters(c: TalentCandidate, f: TalentFilters): boolean {
  if (f.profession && c.professionCode !== f.profession) return false;
  if (f.city && c.cityCode !== f.city) return false;
  if (f.minExperience != null && c.years < f.minExperience) return false;
  if (f.skills.length && !f.skills.some((s) => c.details.skills.some((k) => norm(k) === norm(s)))) return false;
  if (!workModeMatches(c.preferences.workMode, f.workMode)) return false;
  if (f.availability) {
    const a = norm(c.preferences.availability);
    const want = norm(f.availability);
    const immediate = a.startsWith("immediate");
    if (want.startsWith("immediate") && !immediate) return false;
  }
  const q = norm(f.keyword);
  if (q) {
    const hay = [
      c.details.fullName,
      c.details.designation,
      professionLabel(c.professionCode),
      cityLabel(c.cityCode),
      c.details.qualification,
      c.details.summary,
      ...c.details.skills,
    ]
      .join(" ")
      .toLowerCase();
    if (!q.split(/\s+/).every((word) => hay.includes(word))) return false;
  }
  return true;
}

export type TalentSort = "ACTIVE" | "EXPERIENCE" | "NAME";

/** searchTalent: eligible + matching, deterministic sort (no AI ranking). No total count is returned. */
export function searchTalent(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  filters: TalentFilters,
  sort: TalentSort,
  limit: number,
  videoOnly = false
): { items: TalentCandidate[]; hasMore: boolean } {
  const dismissed = scopedData(state, scope.contextId).dismissedVideoResumes;
  const eligible = TALENT_POOL.filter((c) =>
    (!videoOnly || (c.videoResume && !dismissed[c.id])) &&
    accessDecision(accountKey, state, scope, c).ok &&
    matchesFilters(c, filters)
  );
  eligible.sort((a, b) => {
    if (sort === "EXPERIENCE") return b.years - a.years || a.details.fullName.localeCompare(b.details.fullName);
    if (sort === "NAME") return a.details.fullName.localeCompare(b.details.fullName);
    return a.lastActiveDays - b.lastActiveDays || a.details.fullName.localeCompare(b.details.fullName);
  });
  return { items: eligible.slice(0, limit), hasMore: eligible.length > limit };
}

/**
 * Charged as soon as a video resume starts playing — no completion needed.
 * The first play of a candidate costs `videoResumeView`; every later play
 * (rewatch) costs `videoResumeRewatch`. A paid play adds the candidate to
 * Recently viewed. `playback.id` makes a retried call idempotent.
 */
export function startVideoResume(
  state: HireTalentState,
  accountKey: string,
  scope: AuthorizedScope,
  candidate: TalentCandidate,
  playback: { id: string; priceRevision: number }
): ChargeResult {
  const verify = (current: HireTalentState) => {
    const latest = TALENT_BY_ID.get(candidate.id);
    if (!latest?.videoResume || latest.videoResume.src !== candidate.videoResume?.src) throw new HireError("NOT_FOUND");
    const decision = accessDecision(accountKey, current, scope, latest);
    if (!decision.ok) throw new HireError("PRIVACY_DENIED", decision.reason);
  };
  verify(state);
  const key = `video:${candidate.id}:${playback.id}`;
  // 2 credits opens a 30-day window; rewatches inside it cost 1.
  const price = viewPrice(state, scope.payerId, candidate.id, key);
  const rewatch = price.discounted;
  const quote = { ...quoteFixed(state, rewatch ? "VIDEO_RESUME_REWATCH" : "VIDEO_RESUME_VIEW", key), units: price.units };
  const result = charge(state, scope.payerId, { ...quote, kind: rewatch ? "REOPEN" : "STANDARD", priceRevision: playback.priceRevision }, candidate.details.fullName, verify);
  return result.operation.state === "COMPLETED" && !result.replayed
    ? { ...result, state: recordView(result.state, scope, candidate.id) }
    : result;
}

/** Opening a candidate's full profile again (Recently viewed, Saved talent). Priced by viewPrice (1 in window, else 2). */
export function openProfileAgain(state: HireTalentState, accountKey: string, scope: AuthorizedScope, candidateId: string, openId: string): ChargeResult {
  const c = getCandidateForScope(accountKey, state, scope, candidateId);
  const key = `reopen:${candidateId}:${openId}`;
  // Same rule as videos: 1 credit inside the 30-day window, otherwise 2 (and a new window starts).
  const price = viewPrice(state, scope.payerId, candidateId, key);
  const quote = { ...quoteFixed(state, "PROFILE_REOPEN", key), units: price.units, kind: price.discounted ? ("REOPEN" as const) : ("STANDARD" as const), candidateId };
  const result = charge(state, scope.payerId, quote, c.details.fullName, (s) => void getCandidateForScope(accountKey, s, scope, candidateId));
  return result.operation.state === "COMPLETED" && !result.replayed
    ? { ...result, state: recordView(result.state, scope, candidateId) }
    : result;
}

/** Applicants shared their profile with this context by applying, so it opens without a charge. */
export function isApplicantOf(data: ContextData, candidateId: string): boolean {
  return Object.values(data.applications).some((a) => a.candidateId === candidateId);
}

// ───────────── recent + shortlists (free) ─────────────

export function recordView(state: HireTalentState, scope: AuthorizedScope, candidateId: string): HireTalentState {
  const iso = new Date(htNow(state)).toISOString();
  return withScoped(state, scope.contextId, (d) => {
    const prev = d.recentTalent[candidateId];
    return {
      ...d,
      recentTalent: {
        ...d.recentTalent,
        [candidateId]: { firstViewedAt: prev?.firstViewedAt ?? iso, lastViewedAt: iso, count: (prev?.count ?? 0) + 1 },
      },
    };
  });
}

export function clearRecent(state: HireTalentState, scope: AuthorizedScope): HireTalentState {
  return withScoped(state, scope.contextId, (d) => ({ ...d, recentTalent: {} }));
}

export function shortlistsOf(data: ContextData, nowIso: string): Shortlist[] {
  const lists = { ...data.shortlists };
  if (!lists[SAVED_SHORTLIST_ID]) {
    lists[SAVED_SHORTLIST_ID] = { id: SAVED_SHORTLIST_ID, name: "Saved talent", system: true, members: [], createdAt: nowIso };
  }
  return Object.values(lists).sort((a, b) => Number(b.system) - Number(a.system) || a.createdAt.localeCompare(b.createdAt));
}

export function createShortlist(state: HireTalentState, scope: AuthorizedScope, name: string): [string, HireTalentState] {
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 2 || clean.length > 40) throw new HireError("STATE_CONFLICT", "Bucket name must be 2–40 characters.");
  const data = scopedData(state, scope.contextId);
  if (Object.values(data.shortlists).some((s) => s.name.toLowerCase() === clean.toLowerCase()) || clean.toLowerCase() === "saved talent") {
    throw new HireError("STATE_CONFLICT", "A bucket with this name already exists.");
  }
  const [id, s1] = nextId(state);
  const iso = new Date(htNow(state)).toISOString();
  return [
    id,
    withScoped(s1, scope.contextId, (d) => ({
      ...d,
      shortlists: { ...d.shortlists, [id]: { id, name: clean, system: false, members: [], createdAt: iso } },
    })),
  ];
}

export function deleteShortlist(state: HireTalentState, scope: AuthorizedScope, id: string): HireTalentState {
  if (id === SAVED_SHORTLIST_ID) throw new HireError("STATE_CONFLICT", "The Saved talent list cannot be deleted.");
  return withScoped(state, scope.contextId, (d) => {
    const lists = { ...d.shortlists };
    delete lists[id];
    return { ...d, shortlists: lists };
  });
}

export function toggleShortlistMember(
  state: HireTalentState,
  scope: AuthorizedScope,
  shortlistId: string,
  candidateId: string,
  add: boolean
): HireTalentState {
  const iso = new Date(htNow(state)).toISOString();
  return withScoped(state, scope.contextId, (d) => {
    const list =
      d.shortlists[shortlistId] ??
      (shortlistId === SAVED_SHORTLIST_ID
        ? { id: SAVED_SHORTLIST_ID, name: "Saved talent", system: true, members: [], createdAt: iso }
        : null);
    if (!list) throw new HireError("NOT_FOUND");
    const has = list.members.some((m) => m.candidateId === candidateId);
    if (add === has) return d;
    const members = add ? [{ candidateId, addedAt: iso }, ...list.members] : list.members.filter((m) => m.candidateId !== candidateId);
    return { ...d, shortlists: { ...d.shortlists, [list.id]: { ...list, members } } };
  });
}

// ───────────── direct contact ─────────────

export function directContactKey(candidateId: string) {
  return `dc:${candidateId}`;
}

export function assertContactable(state: HireTalentState, c: TalentCandidate) {
  const p = candidatePolicy(state, c);
  if (!p.contactConsent || !p.verifiedChannel) throw new HireError("CONSENT_REQUIRED");
}

/** Contact projection — only while entitlement exists AND live consent + channel still hold. */
export function revealContact(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  c: TalentCandidate
): { email: string; phone: string } | { blocked: string } | null {
  if (!hasEntitlement(state, scope.payerId, "DIRECT_CONTACT", directContactKey(c.id))) return null;
  const engaged = engagedIds(scopedData(state, scope.contextId)).has(c.id);
  const decision = accessDecision(accountKey, state, scope, c, engaged);
  if (!decision.ok) return { blocked: decision.reason };
  const p = candidatePolicy(state, c);
  if (!p.contactConsent) return { blocked: "The candidate has withdrawn consent for direct contact. Contact details are hidden; you will not be charged again." };
  if (!p.verifiedChannel) return { blocked: "The candidate has no verified contact channel available right now." };
  return c.contact;
}

export function purchaseDirectContact(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  candidateId: string,
  priceRevision: number
): ChargeResult {
  const c = getCandidateForScope(accountKey, state, scope, candidateId);
  assertContactable(state, c);
  const quote = { ...quoteFixed(state, "DIRECT_CONTACT", directContactKey(candidateId)), priceRevision };
  return charge(state, scope.payerId, quote, c.details.fullName, (s) => {
    getCandidateForScope(accountKey, s, scope, candidateId);
    assertContactable(s, c);
  });
}

// ───────────── interests sent from a profile ─────────────

/** Stored with the old invitation records; this target marks an interest that is not tied to a job. */
export const TALENT_INTEREST_TARGET = "interest";

/** The pending or accepted interest this context sent to the candidate, if any. */
export function activeTalentInterest(data: ContextData, candidateId: string): SentInvitation | undefined {
  return Object.values(data.invitations)
    .filter((i) => i.candidateId === candidateId && (i.state === "PENDING" || i.state === "ACCEPTED"))
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
}

/**
 * Sends interest with a personal message to a candidate found in Discover talent,
 * Saved talent or Recently viewed. One open interest per candidate; it expires
 * after INVITATION_DAYS if not answered.
 */
export function sendTalentInterest(
  accountKey: string,
  state: HireTalentState,
  scope: AuthorizedScope,
  input: { candidateId: string; message: string; priceRevision: number }
): { state: HireTalentState; invitation: SentInvitation; result: ChargeResult } {
  const data = scopedData(state, scope.contextId);
  const c = getCandidateForScope(accountKey, state, scope, input.candidateId);
  const message = input.message.trim();
  if (!message) throw new HireError("STATE_CONFLICT", "Write a short message to the candidate.");
  if (message.length > 500) throw new HireError("STATE_CONFLICT", "Message must be 500 characters or fewer.");
  if (Object.values(data.invitations).some((i) => i.candidateId === c.id && i.state === "PENDING")) throw new HireError("INVITATION_DUPLICATE");
  const sequence = Object.values(data.invitations).filter((i) => i.candidateId === c.id).length + 1;
  const quote = { ...quoteFixed(state, "INVITATION_SEND", `interest:${c.id}:${sequence}`), priceRevision: input.priceRevision };
  const result = charge(state, scope.payerId, quote, c.details.fullName, (s) => {
    getCandidateForScope(accountKey, s, scope, c.id);
  });
  const previous = Object.values(data.invitations).filter((i) => i.candidateId === c.id);
  if (result.operation.state !== "COMPLETED") return { state: result.state, invitation: previous[previous.length - 1], result };
  const now = htNow(result.state);
  const [id, s1] = nextId(result.state);
  const invitation: SentInvitation = {
    id,
    opportunityId: TALENT_INTEREST_TARGET,
    opportunityTitle: "Interest",
    candidateId: c.id,
    message,
    state: "PENDING",
    sequence,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + INVITATION_DAYS * 86_400_000).toISOString(),
    respondedAt: null,
    operationId: result.operation.id,
  };
  const next = withScoped(s1, scope.contextId, (d) => ({ ...d, invitations: { ...d.invitations, [id]: invitation } }));
  return { state: next, invitation, result };
}
