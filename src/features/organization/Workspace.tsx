import { useState } from "react";
import type { DemoAccount } from "@/types/auth";
import { Reports } from "./Reports";
import { MemberRequests } from "./MemberRequests";
import { canReview, type Company } from "./model";
import { workspaceMembers, workspaceTools, type WorkspaceData } from "./workspace-data";
import s from "./organization.module.css";

type Props = {
  org: Company; account: DemoAccount; data: WorkspaceData; tab: string;
  select: (tab: string) => void; verify: () => void;
  update: (change: (data: WorkspaceData) => WorkspaceData, activity: string) => boolean;
};

const stages = ["New", "Shortlisted", "Interview", "Offer", "Hired", "Declined"];

export function Workspace({ org, account, data, tab, select, verify, update }: Props) {
  const owner = org.role === "Founder / Owner" && !org.pending;
  const key = account.authkey!;
  const members = workspaceMembers(org);
  const [selectedMember, setMember] = useState("");
  const member = selectedMember || members[0]?.id || "";
  const [text, setText] = useState("");
  const [recruiter, setRecruiter] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [vacancyId, setVacancyId] = useState("");
  const [branch, setBranch] = useState("Head office");
  const [thread, setThread] = useState("");
  const allowed = workspaceTools(org);
  const page = allowed.includes(tab) ? tab : allowed[0];
  const workCredits = data.allocations[key] ?? 0;
  const available = data.balance - Object.values(data.allocations).reduce((sum, amount) => sum + amount, 0);
  const tasks = data.tasks.filter(task => owner || task.person === key);
  const learning = data.courses.filter(item => owner || item.member === key);
  const vacancies = data.vacancies.filter(vacancy => owner || vacancy.assignee === key);
  const applicants = data.applicants.filter(item => vacancies.some(vacancy => vacancy.id === item.vacancy));
  const threads = data.threads.filter(item => owner || item.member === key);
  const activeThread = threads.find(item => item.id === thread) ?? threads[0];
  const memberName = (id: string) => members.find(item => item.id === id)?.name ?? "Unassigned";
  const recruiters = members.filter(item => item.role === "Recruiter");
  const picker = <label>Team member<select required value={member} onChange={e => setMember(e.target.value)}>
    {members.map(item => <option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}
  </select></label>;
  const links = owner ? ["People", "Vacancies", "Reports"] :
    allowed.filter(item => ["Tasks", "Assigned learning", "Vacancies", "Work inbox"].includes(item));
  return <>
    <div className={s.hero}><small>{org.pending ? "Company registration" : org.role}</small><h1>{org.name}</h1><p>{org.city}</p></div>
    {org.pending ? <section className={s.panel}>
      <span className={s.badge}>Pending verification</span><h2>Registration received</h2>
      <p>Vista admin reviews the company and confirms who receives Owner access.</p>
      {org.role === "Founder / Owner" && <button className={s.primary} onClick={verify}>Preview verified Owner dashboard</button>}
    </section> : <>
      <div className={s.stats}>
        <div><small>{owner ? "Unallocated credits" : "Work credits"}</small><strong>{owner ? available : workCredits}</strong></div>
        <div><small>Open tasks</small><strong>{tasks.filter(task => !task.done).length}</strong></div>
        <div><small>{owner ? "Team members" : "Assigned courses"}</small><strong>{owner ? members.length : learning.length}</strong></div>
      </div>
      <section className={s.panel}>
        {page === "Overview" && <><h2>{owner ? "Organization dashboard" : org.role + " dashboard"}</h2>
          <div className={s.actions}>{links.map(item => <button key={item} onClick={() => select(item)}><strong>{item}</strong></button>)}</div>
          <h3>Recent activity</h3>
          {data.activity.filter(item => owner || item.startsWith(key + "|")).slice(0, 4).map((item, index) =>
            <div className={s.row} key={index}>{item.slice(item.indexOf("|") + 1)}</div>)}
          {(!owner || !data.activity.length) && <p>Open a tool in the sidebar to see your work.</p>}
        </>}
        {page === "People" && <><h2>People</h2>{!members.length && <p>Invite a team member from Member requests to get started.</p>}{members.map(item =>
          <div className={s.row} key={item.id}><b>{item.name}</b><span className={s.badge}>{item.role}</span></div>)}</>}
        {page === "Member requests" && owner && (canReview(org.id) ? <MemberRequests id={org.id} /> :
          <><h2>Member requests</h2><p>This company has no incoming requests. To try sending invitations and reviewing requests, use a directory company in the demo Owner account.</p></>)}
        {page === "Company profile" && owner && <><h2>Company profile</h2>
          <p>{data.published ? "Published in this demo" : "Private draft"}</p>
          <form className={s.form} onSubmit={e => {
            e.preventDefault(); update(current => ({ ...current, description: text.trim() }), "Company profile saved");
          }}><label>About the company<textarea value={text} onChange={e => setText(e.target.value)} required /></label>
            <button className={s.primary}>Save description</button></form>
          <p>{data.description}</p>
          <button className={s.secondary} onClick={() => update(current => ({ ...current, published: !current.published }), "Company visibility changed")}>
            {data.published ? "Unpublish profile" : "Publish profile"}</button></>}
        {page === "Branches" && owner && <><h2>Branches</h2>
          <form className={s.form} onSubmit={e => {
            e.preventDefault(); if (!text.trim()) return;
            update(current => ({ ...current, branches: [...new Set([...current.branches, text.trim()])] }), "Branch added"); setText("");
          }}><label>Branch name<input required value={text} onChange={e => setText(e.target.value)} /></label><button className={s.primary}>Add branch</button></form>
          {data.branches.map(item => <div className={s.row} key={item}>{item}</div>)}</>}
        {page === "Tasks" && <><h2>{owner ? "Team tasks" : "My tasks"}</h2>
          {owner && !members.length && <p>No active members yet. <button className={s.secondary} onClick={() => select("Member requests")}>Open member requests</button></p>}
          {owner && members.length > 0 && <form className={s.form} onSubmit={e => {
            e.preventDefault(); if (!text.trim() || !members.some(person => person.id === member)) return;
            update(current => ({ ...current, tasks: [...current.tasks, { id: crypto.randomUUID(), title: text.trim(), person: member, done: false }] }), "Task assigned");
            setText("");
          }}><label>Task<input required value={text} onChange={e => setText(e.target.value)} /></label>{picker}<button className={s.primary}>Assign task</button></form>}
          {!tasks.length && <p>No tasks assigned yet.</p>}
          {tasks.map(item => <div key={item.id} className={s.row}><div><b>{item.title}</b>{owner && <small>{memberName(item.person)}</small>}</div>
            {item.done || owner ? <span className={s.badge}>{item.done ? "Completed" : "Assigned"}</span> :
              <button className={s.secondary} onClick={() => update(current => ({ ...current, tasks: current.tasks.map(task => task.id === item.id ? { ...task, done: true } : task) }), "Task completed")}>Mark complete</button>}
          </div>)}</>}
        {page === "Assigned learning" && <><h2>Assigned learning</h2>
          {!learning.length && <p>No courses assigned yet.</p>}
          {learning.map(item => <div className={s.row} key={item.id}>
            <b>{item.title}</b><span className={s.badge}>{item.complete ? "Completed" : "Assigned"}</span>
          </div>)}
        </>}
        {page === "Vacancies" && <><h2>{owner ? "Vacancies" : "My vacancies"}</h2>
          <form className={s.form} onSubmit={e => {
            e.preventDefault(); if (!text.trim()) return;
            update(current => ({ ...current, vacancies: [...current.vacancies, { id: crypto.randomUUID(), title: text.trim(), branch, state: "Draft", assignee: owner ? recruiter : key }] }), "Vacancy draft created"); setText("");
          }}><label>Job title<input required value={text} onChange={e => setText(e.target.value)} /></label>
            <label>Branch<select value={branch} onChange={e => setBranch(e.target.value)}>{data.branches.map(item => <option key={item}>{item}</option>)}</select></label>
            {owner && <label>Recruiter<select value={recruiter} onChange={e => setRecruiter(e.target.value)}><option value="">Unassigned</option>
              {recruiters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
            <button className={s.primary}>Create vacancy</button></form>
          {owner && data.branches.length === 1 && <p>Head office is available. <button className={s.secondary} onClick={() => select("Branches")}>Manage branches</button></p>}
          {owner && recruiters.length === 0 && <p>No active recruiters yet. You can save an unassigned vacancy.</p>}
          {vacancies.map(item => <div key={item.id} className={s.row}><div><b>{item.title}</b><small>{item.branch} · {item.state}</small></div>
            {owner && <label>Assigned recruiter <select value={item.assignee} onChange={e => {
              const assignee = e.target.value; update(current => ({ ...current, vacancies: current.vacancies.map(job => job.id === item.id ? { ...job, assignee } : job) }), "Vacancy assignment updated");
            }}><option value="">Unassigned</option>{recruiters.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>}
            {item.state !== "Closed" && <button className={s.secondary} onClick={() => update(current => ({ ...current, vacancies: current.vacancies.map(job => job.id === item.id ?
              { ...job, state: item.state === "Published" ? "Paused" : "Published" } : job) }), "Vacancy status updated")}>{item.state === "Published" ? "Pause" : "Publish demo vacancy"}</button>}
          </div>)}</>}
        {page === "Applicants" && <><h2>Recruitment inbox</h2>
          {owner && vacancies.some(item => item.state === "Published") && <form className={s.form} onSubmit={e => {
            e.preventDefault();
            if (!candidateName.trim() || !vacancies.some(item => item.id === vacancyId && item.state === "Published")) return;
            const candidate = { id: crypto.randomUUID(), name: candidateName.trim(), vacancy: vacancyId, stage: "New", openedBy: [] };
            if (update(current => ({ ...current, applicants: [...current.applicants, candidate] }), "Sample application received")) setCandidateName("");
          }}><label>Sample applicant name<input required value={candidateName} onChange={e => setCandidateName(e.target.value)} /></label>
            <label>Published vacancy<select required value={vacancyId} onChange={e => setVacancyId(e.target.value)}><option value="">Choose vacancy</option>
              {vacancies.filter(item => item.state === "Published").map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
            <button className={s.primary}>Add sample application</button></form>}
          {!applicants.length && <p>No applicants in your vacancies.</p>}
          {applicants.map(item => <div key={item.id} className={s.row}><div><b>{item.openedBy.includes(key) || owner ? item.name : "Candidate preview"}</b><small>{vacancies.find(job => job.id === item.vacancy)?.title}</small></div>
            <label>Stage <select value={item.stage} onChange={e => { const stage = e.target.value; update(current => ({
              ...current, applicants: current.applicants.map(candidate => candidate.id === item.id ? { ...candidate, stage } : candidate),
            }), "Applicant stage updated"); }}>{stages.map(stage => <option key={stage}>{stage}</option>)}</select></label>
            {!owner && !item.openedBy.includes(key) && <button className={s.secondary} onClick={() => update(current => {
              const candidate = current.applicants.find(entry => entry.id === item.id);
              if (!candidate || candidate.openedBy.includes(key)) return current;
              if (!current.vacancies.some(job => job.id === candidate.vacancy && job.assignee === key)) throw Error("This vacancy is no longer assigned to you.");
              if ((current.allocations[key] ?? 0) < 5) throw Error("You need 5 work credits to review this applicant.");
              return { ...current, balance: current.balance - 5, allocations: { ...current.allocations, [key]: current.allocations[key] - 5 },
                applicants: current.applicants.map(entry => entry.id === item.id ? { ...entry, openedBy: [...entry.openedBy, key] } : entry),
                threads: current.threads.some(thread => thread.id === candidate.id) ? current.threads :
                  [...current.threads, { id: candidate.id, name: candidate.name, member: key, messages: [] }],
              };
            }, "Applicant reviewed · 5 credits used")}>Review · 5 credits</button>}
          </div>)}</>}
        {page === "Work inbox" && <><h2>Work inbox</h2>
          {!activeThread ? <p>No work conversations for {org.name} yet.</p> : <>
            <label>Conversation <select value={activeThread.id} onChange={e => setThread(e.target.value)}>{threads.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            {activeThread.messages.map((message, index) => <p key={index} className={s.row}>{message}</p>)}
            <form className={s.form} onSubmit={e => { e.preventDefault(); if (!text.trim()) return;
              update(current => ({ ...current, threads: current.threads.map(entry => entry.id === activeThread.id ? { ...entry, messages: [...entry.messages, text.trim()] } : entry) }), "Work message sent"); setText("");
            }}><label>Reply<input required value={text} onChange={e => setText(e.target.value)} /></label><button className={s.primary}>Send reply</button></form>
          </>}</>}
        {page === "Team & credits" && owner && <><h2>Team credits</h2>
          <button className={s.secondary} onClick={() => update(current => ({ ...current, balance: current.balance + 100 }), "100 demo credits purchased")}>Purchase 100 demo credits</button>
          {!members.length && <p>Invite a team member before allocating credits.</p>}
          {members.length > 0 && <form className={s.form} onSubmit={e => {
            e.preventDefault(); const amount = Number(text);
            update(current => {
              const remaining = current.balance - Object.values(current.allocations).reduce((sum, credits) => sum + credits, 0);
              if (!members.some(item => item.id === member)) throw Error("Choose a current team member.");
              if (!Number.isSafeInteger(amount) || amount < 1 || amount > remaining) throw Error("Enter an amount within the available balance.");
              return { ...current, allocations: { ...current.allocations, [member]: (current.allocations[member] ?? 0) + amount } };
            }, "Credits allocated"); setText("");
          }}>{picker}<label>Credits<input required type="number" min={1} max={available} value={text} onChange={e => setText(e.target.value)} /></label><button className={s.primary}>Allocate credits</button></form>}
          {members.map(item => <div key={item.id} className={s.row}><b>{item.name}</b><span>{data.allocations[item.id] ?? 0} credits</span></div>)}</>}
        {page === "Credits" && <><h2>My work credits</h2><p>{workCredits} credits available at {org.name}.</p>
          {(data.creditHistory ?? []).filter(item => item.member === key).map(item => <div className={s.row} key={item.id}>
            <b>{item.kind} · {item.amount} credits</b><time dateTime={item.timestamp}>{new Date(item.timestamp).toLocaleString()}</time>
          </div>)}</>}
        {page === "Reports" && owner && <Reports data={data} members={members} company={org.name} />}
      </section>
    </>}
  </>;
}