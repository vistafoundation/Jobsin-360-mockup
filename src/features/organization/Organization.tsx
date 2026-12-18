"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

import { getActiveSessionAccount, saveAccountRecord } from "@/lib/demo-auth";
import type { DemoAccount } from "@/types/auth";
import { companies, organizationDirectory, registerDemoListing, invitations, requestMembership, previewSampleApproval, respondToInvitation, workspaceIdentity, readRecords, writeRecords, type Records,
  pendingInvitations, expiredInvitations, inviteDetails, requestMembershipByCode, withdrawRequest } from "./model";
import { loadWorkspace, notifyWorkspace, watchWorkspace, writeWorkspace } from "./workspace-data";
import { deliverWorkspaceNotices, recordChanges } from "./workspace-events";
import { Workspace } from "./Workspace";
import { Registration } from "./Registration";
import { CreateOrganization, PANELS } from "./CreateOrganization";
import { JoinOrganization, type JoinListing } from "./JoinOrganization";
import { Invitations, type HistoryItem } from "./Invitations";
import s from "./organization.module.css";

export default function Organization({ id, panel, tab, onBack, onChanged, onSelect, onOpenPanel }: {
  id?: string; panel: string; tab: string; onBack: () => void; onChanged: () => void; onSelect: (tab: string) => void;
  /** Opens another organization page (Create organization, Register, Join, Invitations). */
  onOpenPanel?: (panel: string) => void;
}) {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [records, setRecords] = useState<Records | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    function refresh() {
      const a = getActiveSessionAccount();
      setAccount(a); setReady(true);
      try { setRecords(a?.authkey ? readRecords(a.authkey) : null); }
      catch { setRecords(null); setError("Workspace data could not be opened in this browser."); }
    }
    const unsubscribe = watchWorkspace(refresh);
    refresh(); window.addEventListener("focus", refresh);
    return () => { unsubscribe(); window.removeEventListener("focus", refresh); };
  }, []);
  function change(fn: (current: Records) => Records) {
    try {
      if (!account?.authkey || getActiveSessionAccount()?.authkey !== account.authkey) throw Error("Please sign in again.");
      const next = fn(readRecords(account.authkey)); writeRecords(account.authkey, next); notifyWorkspace(); setRecords(next); onChanged(); setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Your change could not be saved."); }
  }
  function memberAction(action: () => void) {
    try {
      action();
      notifyWorkspace();
      onChanged();
      setError("");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      return false;
    }
  }
  const list = account && records ? companies(account, records) : [];
  const org = list.find(c => c.id === id || workspaceIdentity(c.id, account?.authkey ?? "") === id);
  const ownerId = org?.id;
  const ownerName = org?.name;
  const ownerCity = org?.city;
  const ownerKey = org && !org.pending && org.role === "Founder / Owner" ? account?.authkey : undefined;
  useEffect(() => {
    if (ownerKey && ownerId?.startsWith("registered-") && ownerName && ownerCity) {
      if (registerDemoListing({ id: ownerId, name: ownerName, city: ownerCity, role: "Founder / Owner", pending: false }, ownerKey)) notifyWorkspace();
    }
  }, [ownerId, ownerName, ownerCity, ownerKey]);
  const open = (target: string) => { setError(""); (onOpenPanel ?? (() => undefined))(target); };
  const pages: string[] = Object.values(PANELS);
  if (!id && pages.includes(panel) && ready && account && records) {
    const directory = organizationDirectory();
    const memberIds = new Set(list.map(org => org.id));
    const received = pendingInvitations(account, records).map(org => ({
      id: org.id, name: org.name, city: org.city, role: org.role, sample: org.sample, meta: inviteDetails(records, org.id),
    }));
    const isOpenRequest = (requestId: string) => records.requests.includes(requestId) && !records.approvals?.[requestId] && !memberIds.has(requestId);
    const sent = directory.filter(org => isOpenRequest(org.id)).map(org => ({ id: org.id, name: org.name, city: org.city }));
    const history: HistoryItem[] = [
      ...invitations(records).filter(org => records.decisions[org.id]).map(org => ({
        id: org.id, name: org.name, detail: org.role,
        status: records.decisions[org.id] === "accepted" ? "Accepted" as const : "Declined" as const,
        date: inviteDetails(records, org.id)?.sentAt,
      })),
      ...expiredInvitations(account, records).map(org => ({
        id: org.id, name: org.name, detail: org.role, status: "Expired" as const, date: inviteDetails(records, org.id)?.expiresAt,
      })),
      ...Object.entries(records.approvals ?? {}).flatMap(([orgId, decision]) => {
        const org = directory.find(entry => entry.id === orgId);
        return org ? [{
          id: org.id, name: org.name, detail: decision.status === "approved" ? "Join request · " + decision.role : "Join request",
          status: decision.status === "approved" ? "Approved" as const : "Declined" as const,
        }] : [];
      }),
    ];
    const listings: JoinListing[] = directory.filter(org => org.owner !== account.authkey).map(org => {
      const member = list.find(entry => entry.id === org.id);
      const declined = records.approvals?.[org.id]?.status === "declined";
      const status: JoinListing["status"] = member ? "member" : declined ? "declined" : records.requests.includes(org.id) ? "pending" : "none";
      return { id: org.id, name: org.name, city: org.city, sample: org.sample, memberRole: member?.role, status };
    });
    const errorBar = error ? <p role="alert" className="m-0 bg-[#FDECEC] px-5 py-3 text-sm font-medium text-[#8E2424]">{error}</p> : null;

    if (panel === PANELS.create) return <>{errorBar}<CreateOrganization onOpen={open}
      invites={received.map(invite => ({ id: invite.id, name: invite.name, expiresAt: invite.meta?.expiresAt }))} /></>;

    if (panel === PANELS.register) return <>{errorBar}<Registration onCancel={() => open(PANELS.create)} onOpenJoin={() => open(PANELS.join)} onSave={newOrg => {
      const fresh = getActiveSessionAccount();
      if (!fresh?.authkey || fresh.authkey !== account.authkey) { setError("Please sign in again."); return null; }
      const next = { ...fresh, orgs: [...(fresh.orgs ?? []), newOrg] };
      saveAccountRecord(next); setAccount(next); onChanged();
      return "registered-" + (next.orgs.length - 1);
    }} /></>;

    if (panel === PANELS.join) return <>{errorBar}<JoinOrganization listings={listings}
      onRequest={orgId => memberAction(() => requestMembership(orgId))}
      onRequestByCode={code => { const company = requestMembershipByCode(code); notifyWorkspace(); onChanged(); setError(""); return company.name; }}
      onWithdraw={orgId => memberAction(() => withdrawRequest(orgId))}
      onPreviewApproval={orgId => memberAction(() => previewSampleApproval(orgId))}
      onOpenCreate={() => open(PANELS.create)} onOpenRegister={() => open(PANELS.register)} /></>;

    return <>{errorBar}<Invitations received={received} sent={sent} history={history}
      memberOf={list.map(org => ({ id: org.id, name: org.name, role: org.pending ? "Pending verification" : org.role }))}
      onAccept={inviteId => memberAction(() => respondToInvitation(inviteId, "accepted"))}
      onDecline={inviteId => memberAction(() => respondToInvitation(inviteId, "declined"))}
      onWithdraw={orgId => memberAction(() => withdrawRequest(orgId))}
      onOpenCreate={() => open(PANELS.create)} onOpenJoin={() => open(PANELS.join)} onOpenRegister={() => open(PANELS.register)} /></>;
  }
  return <main className={s.page}><div className={s.content}>
    {!id && <button className={s.secondary} onClick={onBack}>← Back to my dashboard</button>}
    {error && <p role="alert" className={s.message}>{error}</p>}
    {!ready ? <p role="status">Opening workspace…</p> : !account ? <section className={s.panel}><h1>My organization</h1><p>Sign in to see the organizations you own or have joined.</p><Link href="/" className={s.primary}>Sign in</Link></section> : !records ? null : id ? org ? <Workspace tab={tab} key={org.id + ":" + tab} org={org} account={account} select={onSelect}
      data={loadWorkspace(org, account, records)}
      verify={() => change(current => {
        if (!org.pending || org.role !== "Founder / Owner") throw Error("This registration requires a Vista admin decision.");
        registerDemoListing(org, account.authkey!);
        return { ...current, demoVerified: [...new Set([...(current.demoVerified ?? []), org.id])] };
      })}
      update={(fn, activity) => {
        try {
          const active = getActiveSessionAccount();
          if (!active?.authkey || active.authkey !== account.authkey) throw Error("Sign in again to save.");
          const latest = readRecords(active.authkey);
          const company = companies(active, latest).find(entry => entry.id === org.id && !entry.pending);
          if (!company) throw Error("Workspace access is required.");
          const data = loadWorkspace(company, active, latest);
          const next = fn(data);
          if (data === next) return true;
          const credits = recordChanges(data, next, active.authkey);
          writeWorkspace(company, active, {
            ...next, creditHistory: [...credits, ...(next.creditHistory ?? [])],
            activity: [active.authkey + "|" + activity, ...next.activity],
          });
          const companyId = workspaceIdentity(company.id, active.authkey);
          const owner = organizationDirectory().find(entry => entry.id === companyId)?.owner;
          deliverWorkspaceNotices(data, next, company, companyId, owner, active.authkey, credits);
          setError("");
          return true;
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not save the change.");
          return false;
        }
      }} /> :
      <section className={s.panel}><h2>Workspace unavailable</h2><Link href="/organization">Return to My organization</Link></section> :
      null}
    </div></main>;
}