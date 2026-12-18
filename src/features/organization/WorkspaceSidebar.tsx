"use client";

import Link from "next/link";
import React from "react";
import { SidebarIcon, type SidebarIconName } from "@/components/sidebar/icons";
import { RailFlyout } from "@/components/sidebar/RailFlyout";
import { RailTooltip } from "@/components/sidebar/RailTooltip";
import type { Company } from "./model";
import { OrgLogo } from "./OrgLogo";

/** Icon for each workspace tool (names come from workspaceTools). */
const TOOL_ICONS: Record<string, SidebarIconName> = {
  Overview: "grid",
  "Company profile": "org",
  People: "users",
  "Member requests": "userPlus",
  Branches: "branch",
  Tasks: "tasks",
  "Assigned learning": "courses",
  Vacancies: "job",
  Applicants: "talent",
  "Work inbox": "inbox",
  Notifications: "bell",
  "Team & credits": "coin",
  Credits: "coin",
  Reports: "activity",
  Verification: "shield",
};

const ITEM =
  "flex w-full cursor-pointer items-center rounded-lg border-0 bg-transparent text-left text-sm text-white/90 no-underline transition hover:bg-white/10 focus-visible:outline aria-[current=page]:bg-white/15 aria-[current=page]:font-semibold";

/**
 * Sidebar inside an organization workspace: the organization card (switch back,
 * log out, leave or delete) and its tools. Open: icons with labels. Collapsed
 * (`rail`): icons with tooltips, and the card becomes the organization logo with a menu.
 */
export function WorkspaceSidebar({
  name,
  org,
  tools,
  tab,
  notifications,
  exitAction,
  rail,
  close,
  onSelect,
  onSignOut,
  onExit,
}: {
  name: string;
  org?: Company;
  tools: string[];
  tab: string;
  notifications: number;
  exitAction: "leave" | "delete" | null;
  rail: boolean;
  close: () => void;
  onSelect: (tool: string) => void;
  onSignOut: () => void;
  onExit: () => void;
}) {
  const exitLabel = exitAction === "delete" ? "Delete organization" : "Leave organization";

  const toolButtons = tools.map((tool) => {
    const count = tool === "Notifications" ? notifications : 0;
    const label = count > 0 ? `${tool} (${count})` : tool;
    return (
      <RailTooltip key={tool} label={label} enabled={rail}>
        <button
          type="button"
          aria-label={rail ? label : undefined}
          aria-current={tab === tool ? "page" : undefined}
          onClick={() => { onSelect(tool); close(); }}
          className={`${ITEM} ${rail ? "relative h-10 justify-center" : "gap-2.5 px-3 py-2"}`}
        >
          <SidebarIcon name={TOOL_ICONS[tool] ?? "grid"} size={19} />
          {!rail && <span className="flex-1">{tool}</span>}
          {!rail && count > 0 && (
            <span className="rounded-full bg-[#3DDC97] px-1.5 text-[11px] font-bold leading-[18px] text-[#0F3533]">{count}</span>
          )}
          {rail && count > 0 && <span className="absolute right-3.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#3DDC97]" aria-hidden="true" />}
        </button>
      </RailTooltip>
    );
  });

  if (rail) {
    return (
      <>
        <div className="mb-3 mt-5 flex justify-center">
          <RailFlyout
            label={name}
            trigger={({ open, toggle, ref }) => (
              <RailTooltip label={`${name} · ${org?.role ?? ""}`} enabled={!open}>
                <button
                  ref={ref}
                  type="button"
                  onClick={toggle}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label={`${name} menu`}
                  className="cursor-pointer rounded-xl border-0 bg-transparent p-0"
                >
                  <OrgLogo name={name} size={40} />
                </button>
              </RailTooltip>
            )}
          >
            {(closeMenu) => (
              <>
                <div className="px-2.5 pb-2 text-xs text-white/70">{org?.role}</div>
                <Link role="menuitem" className={`${ITEM} gap-2.5 px-2.5 py-2`} href="/?space=individual" onClick={() => { closeMenu(); close(); }}>
                  <SidebarIcon name="back" size={18} />Switch to individual
                </Link>
                <button role="menuitem" type="button" className={`${ITEM} gap-2.5 px-2.5 py-2`} onClick={() => { closeMenu(); onSignOut(); }}>
                  <SidebarIcon name="logout" size={18} />Log out
                </button>
                {exitAction && (
                  <button role="menuitem" type="button" className={`${ITEM} gap-2.5 px-2.5 py-2 !text-red-200`} onClick={() => { closeMenu(); onExit(); }}>
                    <SidebarIcon name="logout" size={18} />{exitLabel}
                  </button>
                )}
              </>
            )}
          </RailFlyout>
        </div>
        <div className="space-y-0.5">{toolButtons}</div>
      </>
    );
  }

  return (
    <>
      <div className="my-5 rounded-2xl border border-white/15 bg-white/5 p-3">
        <div className="flex items-center gap-2.5">
          <OrgLogo name={name} size={36} />
          <div className="min-w-0">
            <b className="block truncate">{name}</b>
            <p className="m-0 text-sm text-white/75">{org?.role}</p>
          </div>
        </div>
        <div className="mt-2">
          <Link className={`${ITEM} gap-2.5 px-3 py-2`} href="/?space=individual" onClick={close}>
            <SidebarIcon name="back" size={17} />Switch to individual
          </Link>
          <button type="button" className={`${ITEM} gap-2.5 px-3 py-2`} onClick={onSignOut}>
            <SidebarIcon name="logout" size={17} />Log out
          </button>
          {exitAction && (
            <button type="button" className={`${ITEM} gap-2.5 px-3 py-2 !text-red-200`} onClick={onExit}>
              <SidebarIcon name="logout" size={17} />{exitLabel}
            </button>
          )}
        </div>
      </div>
      <div className="space-y-0.5">{toolButtons}</div>
    </>
  );
}
