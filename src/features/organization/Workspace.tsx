import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DemoAccount } from "@/types/auth";
import { Reports } from "./Reports";
import { MemberRequests } from "./MemberRequests";
import { JoinCodeCard } from "./JoinCodeCard";
import { HireTalentPage } from "@/features/hire-talent";
import { InboxView } from "@/features/inbox";
import { canReview, workspaceIdentity, type Company } from "./model";
import { courseStatus, workspaceMembers, workspaceTools, type Course, type WorkspaceData } from "./workspace-data";
import { COURSE_CATALOG } from "@/lib/courses-data";
import s from "./organization.module.css";

type Props = {
  org: Company; account: DemoAccount; data: WorkspaceData; tab: string;
  select: (tab: string) => void; verify: () => void;
  update: (change: (data: WorkspaceData) => WorkspaceData, activity: string) => boolean;
};

export function Workspace({ org, account, data, tab, select, verify, update }: Props) {
  const owner = org.role === "Founder / Owner" && !org.pending;
  const key = account.authkey!;
  const members = workspaceMembers(org);
  const [selectedMember, setMember] = useState("");
  const member = selectedMember || members[0]?.id || "";
  const router = useRouter();
  const [text, setText] = useState("");
  const [thread, setThread] = useState("");
  const [courseChoice, setCourseChoice] = useState(String(COURSE_CATALOG[0]?.id ?? ""));
  const [learner, setLearner] = useState("all");
  const [dueDate, setDueDate] = useState("");
  const [learningFilter, setLearningFilter] = useState("");
  const [learningNote, setLearningNote] = useState("");
  const allowed = workspaceTools(org);
  const page = allowed.includes(tab) ? tab : allowed[0];
  const workCredits = data.allocations[key] ?? 0;
  const available = data.balance - Object.values(data.allocations).reduce((sum, amount) => sum + amount, 0);
  const tasks = data.tasks.filter(task => owner || task.person === key);
  const learning = data.courses.filter(item => owner || item.member === key);
  const threads = data.threads.filter(item => owner || item.member === key);
  const activeThread = threads.find(item => item.id === thread) ?? threads[0];
  const memberName = (id: string) => members.find(item => item.id === id)?.name ?? "Unassigned";
  const picker = <label>Team member<select required value={member} onChange={e => setMember(e.target.value)}>
    {members.map(item => <option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}
  </select></label>;
  const links = owner ? ["People", "Assigned learning", "Vacancies", "Reports"] :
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
        {page === "People" && <><h2>People</h2>{owner && canReview(org.id) && <JoinCodeCard id={org.id} />}{!members.length && <p>Invite a team member from Member requests to get started.</p>}{members.map(item =>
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
        {page === "Assigned learning" && owner && <><h2>Assign learning</h2>
          <p>Assign courses to your employees and follow their progress. Courses below are sample courses until the Vistas content library is connected.</p>
          {!members.length && <p>No employees yet. <button className={s.secondary} onClick={() => select("Member requests")}>Open member requests</button></p>}
          {members.length > 0 && <form className={s.form} onSubmit={e => {
            e.preventDefault();
            const course = COURSE_CATALOG.find(item => String(item.id) === courseChoice);
            const targets = learner === "all" ? members.map(person => person.id) : members.some(person => person.id === learner) ? [learner] : [];
            if (!course || !targets.length) return;
            let added = 0;
            const saved = update(current => {
              const now = new Date().toISOString();
              const fresh: Course[] = targets
                .filter(person => !current.courses.some(item => item.member === person && item.courseId === course.id))
                .map(person => ({
                  id: crypto.randomUUID(), title: course.title, member: person, complete: false,
                  courseId: course.id, category: course.category, status: "Assigned", assignedAt: now,
                  ...(dueDate ? { dueDate } : {}),
                }));
              added = fresh.length;
              return fresh.length ? { ...current, courses: [...current.courses, ...fresh] } : current;
            }, `Course assigned · ${course.title}`);
            if (!saved) return;
            const skipped = targets.length - added;
            setLearningNote(added
              ? `${course.title} assigned to ${added} employee${added === 1 ? "" : "s"}.${skipped ? ` ${skipped} already had it.` : ""}`
              : `Everyone selected already has ${course.title}.`);
          }}>
            <label>Course<select required value={courseChoice} onChange={e => setCourseChoice(e.target.value)}>
              {COURSE_CATALOG.map(item => <option key={item.id} value={item.id}>{item.title} · {item.subtitle}</option>)}
            </select></label>
            <label>Employee<select required value={learner} onChange={e => setLearner(e.target.value)}>
              <option value="all">All employees ({members.length})</option>
              {members.map(item => <option key={item.id} value={item.id}>{item.name} · {item.role}</option>)}
            </select></label>
            <label>Due date (optional)<input type="date" value={dueDate} min={new Date().toISOString().slice(0, 10)} onChange={e => setDueDate(e.target.value)} /></label>
            <button className={s.primary}>Assign course</button>
          </form>}
          {learningNote && <p role="status">{learningNote}</p>}
          {learning.length > 0 && <>
            <div className={s.stats}>
              {(["Assigned", "In progress", "Completed"] as const).map(state =>
                <div key={state}><small>{state}</small><strong>{learning.filter(item => courseStatus(item) === state).length}</strong></div>)}
            </div>
            <h3>Employee progress</h3>
            <div className={s.form}><label>Show<select value={learningFilter} onChange={e => setLearningFilter(e.target.value)}>
              <option value="">All employees</option>
              {members.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label></div>
          </>}
          {!learning.length && members.length > 0 && <p>No courses assigned yet.</p>}
          {learning.filter(item => !learningFilter || item.member === learningFilter).map(item => {
            const state = courseStatus(item);
            return <div className={s.row} key={item.id}>
              <div><b>{item.title}</b><small>{memberName(item.member)}{item.category ? " · " + item.category : ""}
                {item.dueDate ? " · Due " + new Date(item.dueDate + "T00:00").toLocaleDateString() : ""}
                {item.completedAt ? " · Completed " + new Date(item.completedAt).toLocaleDateString() : item.startedAt ? " · Started " + new Date(item.startedAt).toLocaleDateString() : ""}</small></div>
              <div className={s.buttons}><span className={s.badge}>{state}</span>
                {state !== "Completed" && <button className={s.secondary} onClick={() =>
                  update(current => ({ ...current, courses: current.courses.filter(course => course.id !== item.id) }), "Course unassigned · " + item.title)}>Remove</button>}
              </div>
            </div>;
          })}
        </>}
        {page === "Assigned learning" && !owner && <><h2>Assigned learning</h2>
          {!learning.length && <p>No courses assigned yet. Courses your organization assigns to you appear here.</p>}
          {learning.map(item => {
            const state = courseStatus(item);
            return <div className={s.row} key={item.id}>
              <div><b>{item.title}</b><small>{item.category ?? "Course"}
                {item.dueDate ? " · Due " + new Date(item.dueDate + "T00:00").toLocaleDateString() : ""}</small></div>
              <div className={s.buttons}><span className={s.badge}>{state}</span>
                {state === "Assigned" && <button className={s.primary} onClick={() =>
                  update(current => ({ ...current, courses: current.courses.map(course => course.id === item.id ? { ...course, status: "In progress", startedAt: new Date().toISOString() } : course) }), "Course started · " + item.title)}>Start course</button>}
                {state === "In progress" && <button className={s.primary} onClick={() =>
                  update(current => ({ ...current, courses: current.courses.map(course => course.id === item.id ? { ...course, status: "Completed", complete: true, completedAt: new Date().toISOString() } : course) }), "Course completed · " + item.title)}>Mark complete</button>}
              </div>
            </div>;
          })}
        </>}
        {(page === "Vacancies" || page === "Applicants") && <>
          <h2>{page === "Vacancies" ? "Vacancies" : "Applicants"}</h2>
          <p>Jobs and applicants for {org.name} are managed in Hire Talent and shared with everyone in the team who can recruit. Credits come from {owner ? "the unallocated balance" : "your allocated work credits"}.</p>
          <HireTalentPage key={page} accountKey={key} organizationWorkspaceId={workspaceIdentity(org.id, key)}
            initialTab={page === "Vacancies" ? "jobs" : "applicants"} onOpenFindJob={() => router.push("/?space=individual")} />
        </>}
        {page === "Work inbox" && <><h2>Work inbox</h2>
          <InboxView accountKey={key} organizationWorkspaceId={workspaceIdentity(org.id, key)} />
          {activeThread && <h3>Team threads</h3>}
          {!activeThread ? null : <>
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