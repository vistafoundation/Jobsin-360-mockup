"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

import { getActiveSessionAccount, saveAccountRecord } from "@/lib/demo-auth";
import type { DemoAccount } from "@/types/auth";
import { companies, organizationDirectory, registerDemoListing, invitations, requestMembership, previewSampleApproval, respondToInvitation, workspaceIdentity, readRecords, writeRecords, type Records } from "./model";
import { loadWorkspace, notifyWorkspace, watchWorkspace, writeWorkspace } from "./workspace-data";
import { deliverWorkspaceNotices, recordChanges } from "./workspace-events";
import { Workspace } from "./Workspace";
import { Registration } from "./Registration";
import s from "./organization.module.css";

export default function Organization({ id, panel, tab, onBack, onChanged, onSelect }: {
  id?: string; panel: string; tab: string; onBack: () => void; onChanged: () => void; onSelect: (tab: string) => void;
}) {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [records, setRecords] = useState<Records | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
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
  const invites = account && records ? invitations(records).filter(o => !records.decisions[o.id] && !list.some(company => company.id === o.id)) : [];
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
      <>
        {notice && <p role="status" className={s.message}>{notice}</p>}
        {panel && <section className={s.panel}>
          {panel === "Invitations" && <><h2>Invitations</h2>{invites.length === 0 && <p>No pending invitations. Your sent requests are under Join organization.</p>}{invites.map(o => <div key={o.id} className={s.row}><div><b>{o.name}</b><small>{o.role} · {o.city}{o.sample ? " · Sample invitation" : ""}</small></div><div className={s.buttons}>{(["accepted","declined"] as const).map(d => <button key={d} className={d === "accepted" ? s.primary : s.secondary}
          onClick={() => memberAction(() => respondToInvitation(o.id, d))}>{d === "accepted" ? "Accept" : "Decline"}</button>)}</div></div>)}
          {list.filter(company => records.decisions[company.id] === "accepted").map(company =>
            <div className={s.row} key={company.id}><div><b>{company.name}</b><small>Accepted · {company.role}</small></div>
              <Link className={s.primary} href={"/organization/" + encodeURIComponent(company.id)}>Open workspace</Link></div>)}
          </>}
          {panel === "Join organization" && <><h2>Join organization</h2>
            {organizationDirectory().filter(entry => entry.owner !== account.authkey).map(company => {
              const member = list.find(entry => entry.id === company.id);
              const declined = records.approvals?.[company.id]?.status === "declined";
              const pending = records.requests.includes(company.id) && !declined;
              return <div className={s.row} key={company.id}>
                <div><b>{company.name}</b><small>{company.city}{company.sample ? " · Sample organization" : ""}</small></div>
                <div className={s.buttons}>
                  {member ? <Link className={s.secondary} href={"/organization/" + encodeURIComponent(company.id)}>Open workspace · {member.role}</Link> :
                    <button className={s.secondary} disabled={pending || declined}
                      onClick={() => memberAction(() => requestMembership(company.id))}>{declined ? "Request declined" : pending ? "Request pending" : "Request to join"}</button>}
                  {company.sample && pending && !member && <button className={s.secondary}
                    onClick={() => memberAction(() => previewSampleApproval(company.id))}>Preview sample approval</button>}
                </div>
              </div>;
            })}
          </>}
          {panel === "Register organization" && !notice && <Registration onCancel={onBack} onSave={newOrg => {
            const fresh = getActiveSessionAccount();
            if (!fresh?.authkey || fresh.authkey !== account.authkey) return setError("Please sign in again.");
            const next = { ...fresh, orgs: [...(fresh.orgs ?? []), newOrg] };
            saveAccountRecord(next); setAccount(next); onChanged(); setNotice(newOrg.company + " registered. Verification is pending.");
          }} />}
        </section>}
      </>}
    </div></main>;
}