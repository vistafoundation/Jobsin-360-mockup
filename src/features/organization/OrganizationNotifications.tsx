import Link from "next/link";
import { markNoticeRead, type Notice } from "./notifications";
import s from "./organization.module.css";

export function Notifications({ account, notices }: { account: string; notices: Notice[] }) {
  return <><h2>Notifications</h2>
    {!notices.length && <p>No organization notifications yet.</p>}
    {notices.map(notice => <div key={notice.id} className={s.row}>
      <div><b>{notice.text}</b><small>{notice.organization} · {new Date(notice.createdAt).toLocaleString()}</small></div>
      <div className={s.buttons}>
        {!notice.read && <span className={s.badge}>Unread</span>}
        <Link className={s.secondary} href={notice.url} onClick={() => markNoticeRead(account, notice.id)}>Open</Link>
        {!notice.read && <button className={s.secondary} onClick={() => markNoticeRead(account, notice.id)}>Mark read</button>}
      </div>
    </div>)}
  </>;
}