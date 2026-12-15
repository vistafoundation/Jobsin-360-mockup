import { useState } from "react";
import { memberRoles, pendingApplicants, reviewRequest, sendInvitation } from "./model";
import s from "./organization.module.css";

export function MemberRequests({ id }: { id: string }) {
  const [roles, setRoles] = useState<Record<string,string>>({});
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const applicants = pendingApplicants(id);
  function rolePicker(key: string) {
    return <label>Workspace role <select value={roles[key] ?? "Recruiter"} onChange={e => setRoles({ ...roles, [key]: e.target.value })}>
      {memberRoles.map(role => <option key={role}>{role}</option>)}</select></label>;
  }
  function run(action: () => void, success: string) {
    try { action(); setMessage(success); } catch (err) { setMessage(err instanceof Error ? err.message : "Please try again."); }
  }
  return <><h2>Join requests</h2>
    {applicants.length === 0 && <p>No pending requests for this organization.</p>}
    {applicants.map(person => <div className={s.row} key={person.key}>
      <div><b>{person.name}</b><small>{person.key.split(":").slice(1).join(":")}</small></div>
      {rolePicker(person.key)}
      <div className={s.buttons}>{(["approved", "declined"] as const).map(status =>
        <button key={status} className={status === "approved" ? s.primary : s.secondary}
          onClick={() => run(() => reviewRequest(id, person.key, roles[person.key] ?? "Recruiter", status), person.name + " · " + status)}>
          {status === "approved" ? "Approve" : "Decline"}</button>)}</div>
    </div>)}
    <h2>Invite a member</h2>
    <form className={s.form} onSubmit={e => { e.preventDefault(); run(() => { sendInvitation(id, contact, roles.invite ?? "Recruiter"); setContact(""); }, "Invitation sent."); }}>
      <label>Email or mobile number<input required value={contact} onChange={e => setContact(e.target.value)} /></label>
      {rolePicker("invite")}<button className={s.primary}>Send invitation</button>
    </form>{message && <p role="status">{message}</p>}</>;
}
