import { useState } from "react";
import { courseStatus, type WorkspaceData } from "./workspace-data";
import s from "./organization.module.css";

type Member = { id: string; name: string };

export function Reports({ data, members, company }: { data: WorkspaceData; members: Member[]; company: string }) {
  const [member, setMember] = useState("");
  const vacancies = data.vacancies.filter(item => !member || item.assignee === member);
  const applicants = data.applicants.filter(item => vacancies.some(vacancy => vacancy.id === item.vacancy));
  const tasks = data.tasks.filter(item => !member || item.person === member);
  const courses = data.courses.filter(item => !member || item.member === member);
  const credits = (data.creditHistory ?? []).filter(item => !member || item.member === member);
  const creditTotal = (kind: string) => credits.filter(item => item.kind === kind).reduce((total, item) => total + item.amount, 0);
  const metrics = [
    ["Vacancies", vacancies.length], ["Applications", applicants.length],
    ["Interviews", applicants.filter(item => item.stage === "Interview").length],
    ["Hires", applicants.filter(item => item.stage === "Hired").length],
    ["Tasks completed", tasks.filter(item => item.done).length], ["Tasks assigned", tasks.length],
    ["Courses completed", courses.filter(item => item.complete).length],
    ["Courses in progress", courses.filter(item => courseStatus(item) === "In progress").length], ["Courses assigned", courses.length],
    ...(!member ? [["Credits purchased", creditTotal("Purchased")]] : []),
    ["Credits allocated", creditTotal("Allocated")], ["Credits used", creditTotal("Used")],
  ] as const;
  function download() {
    const csv = ["Metric,Total", ...metrics.map(([name, value]) => name + "," + value)].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = company.trim().replace(/[^a-zA-Z0-9-]+/g, "-") + "-report.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <><h2>Reports</h2>
    <div className={s.form}><label>Team member<select value={member} onChange={e => setMember(e.target.value)}>
      <option value="">All team members</option>
      {members.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label><button className={s.secondary} onClick={download}>Download report CSV</button></div>
    <dl>{metrics.map(([name, value]) => <div key={name} className={s.row}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    <h3>Credit history</h3>
    {!credits.length && <p>No credit transactions in this view yet.</p>}
    {credits.map(item => <div key={item.id} className={s.row}>
      <div><b>{item.kind} · {item.amount} credits</b><small>{members.find(person => person.id === item.member)?.name ?? company}</small></div>
      <time dateTime={item.timestamp}>{new Date(item.timestamp).toLocaleString()}</time>
    </div>)}
  </>;
}