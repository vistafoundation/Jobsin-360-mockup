"use client";

import React, { useState } from "react";
import styles from "./create-organization.module.css";
import { OrgLogo } from "./OrgLogo";
import { expiryLabel } from "./time";
import {
  ArrowIcon,
  BTN_PRIMARY,
  BTN_SECONDARY,
  BuildingIcon,
  CARD,
  ClockIcon,
  InfoIcon,
  JoinIcon,
  MailIcon,
  OrgPage,
  PlusIcon,
} from "./ui";

export const PANELS = {
  create: "Create organization",
  register: "Register organization",
  join: "Join organization",
  invitations: "Invitations",
} as const;

type PendingInvite = { id: string; name: string; expiresAt?: string };
/** Which option the person is looking at; the header graphic highlights the matching tile. */
type Focus = "register" | "join" | "invite" | null;

const CAPABILITIES: { title: string; tags: string[] }[] = [
  { title: "Team & roles", tags: ["Owner", "Manager", "Recruiter", "Employee"] },
  { title: "Credits", tags: ["Top up", "Assign to members"] },
  { title: "Post jobs", tags: ["Vacancies", "Applicants"] },
  { title: "Hire talent", tags: ["Shortlist", "Video resumes"] },
  { title: "Team learning", tags: ["Assign courses"] },
  { title: "Reports", tags: ["Team progress", "Hiring"] },
  { title: "Invite people", tags: ["Email or mobile", "Join code"] },
  { title: "Company page", tags: ["About & services", "Verified badge"] },
];

/** Hub opened from the sidebar: register a new organization, join one, or answer invitations. */
export function CreateOrganization({
  invites,
  onOpen,
}: {
  invites: PendingInvite[];
  onOpen: (panel: string) => void;
}) {
  const [focus, setFocus] = useState<Focus>(null);
  const soonest = invites
    .map((invite) => invite.expiresAt)
    .filter((value): value is string => Boolean(value))
    .sort()[0];
  const hover = (value: Focus) => ({
    onMouseEnter: () => setFocus(value),
    onMouseLeave: () => setFocus(null),
    onFocus: () => setFocus(value),
    onBlur: () => setFocus(null),
  });

  return (
    <OrgPage crumbs={[{ label: "Professional space" }, { label: "Create organization" }]}>
      {/* Header: compact, with a small live graphic on the right */}
      <section className="mt-3 flex items-center justify-between gap-6 overflow-hidden rounded-2xl border border-[#D3E8DD] bg-[#E9F5EF] px-5 py-5 sm:px-7">
        <div className="min-w-0 max-w-[560px]">
          <h1 className="m-0 text-[22px] font-bold leading-tight tracking-[-0.3px] sm:text-[26px]">
            Bring your organization to <span className="text-[#1C6B53]">JOBSIN-360</span>
          </h1>
          <p className="mb-0 mt-2 text-[14.5px] leading-relaxed text-[#3F5550]">
            Register a new one, join one you already belong to, or accept an invitation. You can belong to more than one.
          </p>
        </div>
        <NetworkGraphic focus={focus} inviteCount={invites.length} />
      </section>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="m-0 text-lg font-bold">Choose how to get started</h2>
        <span className="text-[13px] text-[#5B6A65]">Whichever you pick, your organization appears in your sidebar.</span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
        <OptionCard
          {...hover("register")}
          active={focus === "register"}
          art={<RegisterArt />}
          tag="You become Owner"
          title="Register an organization"
          body="Set up your school, college or company. You become the owner and can invite your team."
          meta={<><ClockIcon />3 short steps</>}
          action={
            <button type="button" className={`${BTN_PRIMARY} w-full`} onClick={() => onOpen(PANELS.register)}>
              Register organization <ArrowIcon />
            </button>
          }
        />
        <OptionCard
          {...hover("join")}
          active={focus === "join"}
          art={<JoinArt />}
          tag="Owner sets your role"
          title="Join an organization"
          body="Find it by name, city or join code and send a request. The owner approves it and sets your role."
          meta={<><JoinIcon size={15} />Owner approves your request</>}
          action={
            <button type="button" className={`${BTN_SECONDARY} w-full`} onClick={() => onOpen(PANELS.join)}>
              Find your organization <ArrowIcon />
            </button>
          }
        />
        <OptionCard
          {...hover("invite")}
          active={focus === "invite"}
          art={<InviteArt count={invites.length} />}
          badge={invites.length ? `${invites.length} new` : undefined}
          tag="Role set by the inviter"
          tagTone="amber"
          title="Accept an invitation"
          body={
            invites.length
              ? `${invites.length === 1 ? "One organization has" : `${invites.length} organizations have`} invited you to join.`
              : "When an organization invites you, it shows up here."
          }
          meta={<><ClockIcon />{soonest ? `Oldest ${expiryLabel(soonest).toLowerCase()}` : "No pending invitations"}</>}
          action={
            <button type="button" className={`${BTN_SECONDARY} w-full`} onClick={() => onOpen(PANELS.invitations)}>
              {invites.length ? "Review invitations" : "Open invitations"} <ArrowIcon />
            </button>
          }
        />
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F1E2B8] bg-[#FFF8E8] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#5C4300]">
        <InfoIcon />
        <span>
          You can build your company profile as soon as you register. Hiring, team administration and the Verified badge follow once a
          Vistas admin approves it.
        </span>
      </div>

      <section className={`${CARD} mt-6 p-4 sm:p-5`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="m-0 text-base font-bold">What your organization can do</h2>
          <span className="text-[13px] text-[#5B6A65]">Manage your team, hiring and learning in one place.</span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map((item) => (
            <div key={item.title} className="rounded-xl border border-[#E3E9E6] bg-[#F7FAF8] px-3 py-2.5">
              <div className="text-[13.5px] font-semibold">{item.title}</div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {item.tags.map((tag) => (
                  <span key={tag} className="rounded-full border border-[#E3E9E6] bg-white px-2 py-px text-[11.5px] font-medium text-[#3F5550]">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </OrgPage>
  );
}

function OptionCard({
  art,
  badge,
  tag,
  tagTone = "green",
  title,
  body,
  meta,
  action,
  active,
  ...events
}: {
  art: React.ReactNode;
  badge?: string;
  tag: string;
  tagTone?: "green" | "amber";
  title: string;
  body: string;
  meta: React.ReactNode;
  action: React.ReactNode;
  active: boolean;
} & Pick<React.HTMLAttributes<HTMLElement>, "onMouseEnter" | "onMouseLeave" | "onFocus" | "onBlur">) {
  return (
    <article
      {...events}
      className={`relative flex flex-col gap-2.5 rounded-2xl border bg-white p-4 transition-[border-color,box-shadow,transform] duration-200 ${
        active ? "-translate-y-0.5 border-[#9FCDB7] shadow-[0_10px_24px_rgba(19,32,28,0.08)]" : "border-[#E3E9E6]"
      }`}
    >
      {badge && (
        <span className="absolute right-3 top-3 z-[1] rounded-full bg-[#1C6B53] px-2.5 py-0.5 text-[11.5px] font-bold text-white">{badge}</span>
      )}
      <div aria-hidden="true" className="flex h-[96px] items-center justify-center rounded-[10px] bg-[#EEF4F1]">
        {art}
      </div>
      <span
        className={`mt-1 self-start rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
          tagTone === "amber" ? "bg-[#FFF4D6] text-[#7A5300]" : "bg-[#E4F3EC] text-[#1C6B53]"
        }`}
      >
        {tag}
      </span>
      <h2 className="m-0 text-base font-bold">{title}</h2>
      <p className="m-0 flex-1 text-[13.5px] leading-relaxed text-[#5B6A65]">{body}</p>
      <div className="flex items-center gap-1.5 text-[12.5px] text-[#5B6A65]">{meta}</div>
      <div className="mt-1">{action}</div>
    </article>
  );
}

/* ---------- Header graphic: you in the middle, your organizations around you ---------- */

const NODES = {
  owner: { name: "Brightpath Academy", x: 34, y: 14, label: "Owner", delay: "0s" },
  invite: { name: "Acme Corp", x: 176, y: 8, label: "Invited", delay: "1.2s" },
  join: { name: "Northstar School", x: 186, y: 84, label: "Member", delay: "0.6s" },
} as const;

function NetworkGraphic({ focus, inviteCount }: { focus: Focus; inviteCount: number }) {
  const lit = (key: "owner" | "invite" | "join" | "register") =>
    focus === null ? false : focus === "register" ? key === "register" : focus === key;
  return (
    <div aria-hidden="true" className="relative hidden h-[128px] w-[240px] shrink-0 sm:block">
      <svg viewBox="0 0 240 128" className="absolute inset-0 h-full w-full overflow-visible">
        <g className={styles.orbit}>
          <circle cx="120" cy="64" r="58" fill="none" stroke="#BFDCCD" strokeWidth="1.2" strokeDasharray="2 6" />
        </g>
        {/* Lines from each tile to "You"; the matching one turns green and flows */}
        {[
          { key: "owner", d: "M56 36 L104 56" },
          { key: "invite", d: "M180 30 L136 56" },
          { key: "join", d: "M188 98 L138 74" },
          { key: "register", d: "M54 100 L104 76" },
        ].map((line) => (
          <path
            key={line.key}
            d={line.d}
            className={styles.flow}
            stroke={lit(line.key as "owner") ? "#1C6B53" : "#BFDCCD"}
            strokeWidth={lit(line.key as "owner") ? 1.8 : 1.2}
            fill="none"
            style={{ transition: "stroke 200ms" }}
          />
        ))}
      </svg>

      {/* You */}
      <span className="absolute left-[96px] top-[40px] flex h-12 w-12 items-center justify-center rounded-[14px] bg-white text-[#1C6B53] shadow-[0_10px_22px_rgba(19,32,28,0.12)]">
        <BuildingIcon size={22} />
      </span>
      <span className="absolute left-[120px] top-[92px] -translate-x-1/2 text-[11px] font-semibold text-[#13201C]">You</span>

      {(Object.keys(NODES) as (keyof typeof NODES)[]).map((key) => {
        const node = NODES[key];
        const on = lit(key);
        return (
          <span key={key} className="absolute" style={{ left: node.x, top: node.y }}>
            <span className={`relative block ${styles.float}`} style={{ animationDelay: node.delay }}>
              {on && <span className={`absolute inset-0 rounded-[10px] bg-[#3DDC97] ${styles.ping}`} />}
              <span className={`relative block transition-transform duration-200 ${on ? "scale-110" : ""}`}>
                <OrgLogo name={node.name} size={34} />
              </span>
              {key === "invite" && inviteCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 rounded-full border-2 border-[#E9F5EF] bg-[#F2B84B] px-1 text-[10px] font-bold leading-[14px] text-[#3A2A08]">
                  {inviteCount}
                </span>
              )}
            </span>
            <span
              className={`absolute left-1/2 top-[38px] -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 text-[10px] font-semibold leading-4 transition-colors ${
                on ? "bg-[#1C6B53] text-white" : "bg-white/80 text-[#3F5550]"
              }`}
            >
              {node.label}
            </span>
          </span>
        );
      })}

      {/* New organization you could register */}
      <span className="absolute left-[30px] top-[86px]">
        <span className={`relative block ${styles.float}`} style={{ animationDelay: "1.8s" }}>
          {lit("register") && <span className={`absolute inset-0 rounded-[10px] bg-[#3DDC97] ${styles.ping}`} />}
          <span
            className={`relative flex h-[30px] w-[30px] items-center justify-center rounded-[10px] border-[1.5px] border-dashed transition-all duration-200 ${
              lit("register") ? "scale-110 border-[#1C6B53] bg-[#1C6B53] text-white" : "border-[#1C6B53] bg-white/70 text-[#1C6B53]"
            }`}
          >
            <PlusIcon size={15} />
          </span>
        </span>
      </span>
    </div>
  );
}

/* ---------- Card illustrations (decorative) ---------- */

function RegisterArt() {
  return (
    <div className="w-[168px] overflow-hidden rounded-[10px] bg-white shadow-[0_8px_20px_rgba(19,32,28,0.08)]">
      <div className="flex gap-1 px-2.5 py-1.5">
        {[0, 1, 2].map((dot) => <span key={dot} className="h-1.5 w-1.5 rounded-full bg-[#DCE5E0]" />)}
      </div>
      <div className="h-6 bg-[#D8EBE2]" />
      <div className="-mt-3 flex items-end gap-2 px-3 pb-3">
        <span className="flex h-[30px] w-[30px] items-center justify-center rounded-lg border-[3px] border-white bg-[#1C6B53] text-white">
          <BuildingIcon size={14} />
        </span>
        <span className="flex flex-1 flex-col gap-1.5 pb-0.5">
          <span className="h-1.5 w-3/4 rounded bg-[#DDE6E1]" />
          <span className="h-1.5 w-[45%] rounded bg-[#EEF2F0]" />
        </span>
      </div>
    </div>
  );
}

function JoinArt() {
  return (
    <div className="w-[168px] rounded-[10px] bg-white p-2.5 shadow-[0_8px_20px_rgba(19,32,28,0.08)]">
      <div className="flex items-center gap-1.5 rounded-md border border-[#E3E9E6] px-2 py-1">
        <span className="h-1.5 w-1.5 rounded-full border border-[#93A39D]" />
        <span className="h-1.5 w-16 rounded bg-[#E6ECE9]" />
      </div>
      {["Northstar School", "Meridian Institute"].map((name, index) => (
        <div key={name} className="mt-1.5 flex items-center gap-2">
          <OrgLogo name={name} size={16} />
          <span className="h-1.5 flex-1 rounded bg-[#E6ECE9]" />
          <span className={`h-3 w-8 rounded ${index === 0 ? "bg-[#1C6B53]" : "border border-[#E3E9E6] bg-white"}`} />
        </div>
      ))}
    </div>
  );
}

function InviteArt({ count }: { count: number }) {
  return (
    <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#1C6B53] shadow-[0_8px_20px_rgba(19,32,28,0.08)]">
      <MailIcon size={24} />
      {count > 0 && <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#3DDC97]" />}
    </span>
  );
}
