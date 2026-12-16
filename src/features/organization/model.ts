import { getAccountByKey, getActiveSessionAccount } from "@/lib/demo-auth";
import { sendNotice, workspaceUrl } from "./notifications";
import type { DemoAccount } from "@/types/auth";

export type Company = { id: string; name: string; city: string; role: string; pending: boolean };
export type Task = { id: string; title: string; person: string; done: boolean };
export type Work = { tasks: Task[]; allocations: Record<string, number>; people: string[] };
export type Records = {
  decisions: Record<string, "accepted" | "declined">;
  requests: string[];
  demoVerified?: string[];
  approvals?: Record<string, { status: "approved" | "declined"; role: string }>;
  offeredRoles?: Record<string, string>;
  work: Record<string, Work>;
};
const recordPrefix = "jobsin:organization:v1:";
const catalogKey = "jobsin:verified-companies:v1";
const deletedPrefix = "jobsin:deleted-organization:v1:";

export function isOrganizationDeleted(workspaceId: string) {
  return localStorage.getItem(deletedPrefix + workspaceId) !== null;
}
type Listing = { id: string; name: string; city: string; role: string; owner?: string; sample?: true };
export function workspaceIdentity(id: string, owner: string) {
  if (!id.startsWith("registered-")) return id;
  const encoded = Array.from(new TextEncoder().encode(owner + ":" + id), byte =>
    byte.toString(16).padStart(2, "0")).join("");
  return "company-" + encoded;
}
const sampleCompanies: Listing[] = [
  { id: "practice-northstar", name: "Northstar School", city: "Bengaluru", role: "Recruiter", sample: true },
  { id: "practice-meridian", name: "Meridian Institute", city: "Pune", role: "Manager", sample: true },
  { id: "practice-atlas", name: "Atlas Studio", city: "Mumbai", role: "Employee", sample: true },
];
export function organizationDirectory(): Listing[] {
  const registered: Listing[] = JSON.parse(localStorage.getItem(catalogKey) ?? "[]");
  return [...registered.filter(org => !isOrganizationDeleted(org.id)), ...sampleCompanies];
}
export function registerDemoListing(org: Company, owner: string) {
  const id = workspaceIdentity(org.id, owner);
  if (isOrganizationDeleted(id)) return false;
  const custom = organizationDirectory().filter(entry => entry.owner && entry.id !== id);
  if (organizationDirectory().some(entry => entry.id === id && entry.name === org.name && entry.city === org.city)) return false;
  localStorage.setItem(catalogKey, JSON.stringify([...custom, { id, name: org.name, city: org.city, role: "Employee", owner }]));
  return true;
}

export const memberRoles = ["Recruiter", "Employee", "Manager"] as const;
export function invitations(records: Records) {
  return organizationDirectory().filter(org => org.sample || records.offeredRoles?.[org.id])
    .map(org => ({ ...org, role: records.offeredRoles?.[org.id] ?? org.role }));
}
export function companies(account: DemoAccount, records: Records): Company[] {
  const registered = (account.orgs ?? []).map((org, index) => ({
    id: "registered-" + index, name: org.company, city: org.city, role: org.role,
    pending: !records.demoVerified?.includes("registered-" + index),
  }));
  const offers = invitations(records);
  const joined = organizationDirectory().flatMap(org => {
    if (org.owner === account.authkey) return [];
    const decision = records.approvals?.[org.id];
    const accepted = offers.find(offer => offer.id === org.id && records.decisions[org.id] === "accepted");
    const role = decision?.status === "approved" ? decision.role : accepted?.role;
    return role ? [{ ...org, pending: false, role }] : [];
  });
  return [
    ...registered.filter(org => !isOrganizationDeleted(workspaceIdentity(org.id, account.authkey ?? ""))),
    ...joined,
  ];
}
export function readRecords(key: string): Records {
  const raw = localStorage.getItem("jobsin:organization:v1:" + key);
  return raw ? JSON.parse(raw) : { decisions: {}, requests: [], work: {} };
}
export function writeRecords(key: string, value: Records) {
  localStorage.setItem("jobsin:organization:v1:" + key, JSON.stringify(value));
}
export function canReview(id: string) {
  const key = getActiveSessionAccount()?.authkey;
  if (!key) return false;
  const listing = organizationDirectory().find(org => org.id === workspaceIdentity(id, key));
  return Boolean(listing && listing.owner === key);
}
export function pendingApplicants(id: string) {
  if (!canReview(id)) return [];
  id = workspaceIdentity(id, getActiveSessionAccount()!.authkey!);
  return Object.keys(localStorage).filter(key => key.startsWith(recordPrefix)).flatMap(key => {
    const accountKey = key.slice(recordPrefix.length);
    const records = readRecords(accountKey);
    if (!records.requests.includes(id) || records.approvals?.[id] || records.decisions[id] === "accepted") return [];
    return [{ key: accountKey, name: getAccountByKey(accountKey)?.name || accountKey.split(":").slice(1).join(":") }];
  });
}
export function reviewRequest(id: string, key: string, role: string, status: "declined" | "approved") {
  if (!canReview(id) || !memberRoles.some(item => item === role)) throw Error("Owner access and a valid role are required.");
  id = workspaceIdentity(id, getActiveSessionAccount()!.authkey!);
  const records = readRecords(key);
  if (!records.requests.includes(id) || records.decisions[id] === "accepted" || records.approvals?.[id]) throw Error("This request is no longer pending.");
  writeRecords(key, { ...records, approvals: { ...records.approvals, [id]: { role, status } } });
  const company = organizationDirectory().find(entry => entry.id === id);
  if (company) sendNotice(key, company.name, status === "approved" ? "Join request approved · " + role : "Join request declined",
    status === "approved" ? workspaceUrl(id) : "/?space=individual&panel=Join%20organization");
}
export function sendInvitation(id: string, contact: string, role: string) {
  if (!canReview(id) || !memberRoles.some(item => item === role)) throw Error("Owner access and a valid role are required.");
  id = workspaceIdentity(id, getActiveSessionAccount()!.authkey!);
  const value = contact.trim().toLowerCase();
  const mobile = value.replace(/[\s()-]/g, "");
  const key = value.includes("@") ? "email:" + value
    : "mobile:" + (mobile.startsWith("+") ? mobile : "+91" + mobile);
  const target = getAccountByKey(key);
  if (!target || key === getActiveSessionAccount()?.authkey) throw Error("Enter another registered account’s email or mobile number.");
  const records = readRecords(key);
  if (companies(target, records).some(org => org.id === id)) throw Error("This person is already a member.");
  if (invitations(records).some(org => org.id === id) && !records.decisions[id]) throw Error("An invitation is already pending.");
  const decisions = { ...records.decisions }; delete decisions[id];
  writeRecords(key, { ...records, decisions, offeredRoles: { ...records.offeredRoles, [id]: role } });
  const company = organizationDirectory().find(entry => entry.id === id);
  if (company) sendNotice(key, company.name, "Invitation received · " + role, "/?space=individual&panel=Invitations");
}

export function requestMembership(id: string) {
  const account = getActiveSessionAccount();
  const key = account?.authkey;
  const company = organizationDirectory().find(entry => entry.id === id);
  if (!account || !key || !company || (!company.owner && !company.sample) || company.owner === key) throw Error("Choose another verified company.");
  const records = readRecords(key);
  if (records.requests.includes(id) || companies(account, records).some(org => org.id === id)) return;
  writeRecords(key, { ...records, requests: [...records.requests, id] });
  if (company.owner) sendNotice(company.owner, company.name, "Join request from " + (account.name || "a JOBSIN-360 member"), workspaceUrl(id, "Member requests"));
}

export function respondToInvitation(id: string, decision: "accepted" | "declined") {
  const account = getActiveSessionAccount();
  if (!account?.authkey) throw Error("Please sign in again.");
  const records = readRecords(account.authkey);
  const invitation = invitations(records).find(entry => entry.id === id);
  if (!invitation || records.decisions[id] || companies(account, records).some(org => org.id === id)) return;
  writeRecords(account.authkey, {
    ...records, decisions: { ...records.decisions, [id]: decision },
    requests: decision === "accepted" ? records.requests.filter(item => item !== id) : records.requests,
  });
  if (invitation.owner) sendNotice(invitation.owner, invitation.name,
    (account.name || "A JOBSIN-360 member") + " " + decision + " the invitation", workspaceUrl(id, "People"));
}

export function previewSampleApproval(id: string) {
  const key = getActiveSessionAccount()?.authkey;
  const company = sampleCompanies.find(entry => entry.id === id);
  if (!key || !company) throw Error("This action is available for sample companies only.");
  const records = readRecords(key);
  if (!records.requests.includes(id) || records.approvals?.[id]) return;
  writeRecords(key, { ...records, approvals: { ...records.approvals, [id]: { status: "approved", role: company.role } } });
  sendNotice(key, company.name, "Sample join request approved · " + company.role, workspaceUrl(id));
}

export function organizationExitAction(org: Company): "leave" | "delete" | null {
  if (org.id.startsWith("registered-")) return org.role === "Founder / Owner" ? "delete" : null;
  return org.pending ? null : "leave";
}

export function exitOrganization(id: string, action: "leave" | "delete") {
  const account = getActiveSessionAccount();
  const key = account?.authkey;
  if (!account || !key) throw Error("Please sign in again.");
  const records = readRecords(key);
  const org = companies(account, records).find(item => item.id === id);
  if (!org || organizationExitAction(org) !== action) throw Error("This action is no longer available.");
  if (action === "delete") {
    // Keep registration slots stable so existing workspace IDs and history still refer to the same companies.
    const workspaceId = workspaceIdentity(org.id, key);
    localStorage.setItem(deletedPrefix + workspaceId, new Date().toISOString());
    return;
  }

  const decisions = { ...records.decisions };
  const approvals = { ...records.approvals };
  const offeredRoles = { ...records.offeredRoles };
  delete approvals[id];
  delete offeredRoles[id];
  if (sampleCompanies.some(company => company.id === id)) decisions[id] = "declined";
  else delete decisions[id];
  writeRecords(key, {
    ...records, decisions, approvals, offeredRoles, requests: records.requests.filter(request => request !== id),
  });
}
