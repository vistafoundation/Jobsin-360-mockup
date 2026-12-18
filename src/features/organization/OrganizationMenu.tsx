"use client";

import Link from "next/link";
import { useState } from "react";
import { SidebarIcon } from "@/components/sidebar/icons";
import { RailFlyout } from "@/components/sidebar/RailFlyout";
import { RailTooltip } from "@/components/sidebar/RailTooltip";
import type { Company } from "./model";
import { OrgLogo } from "./OrgLogo";
import { workspaceUrl } from "./notifications";
import { ChevronIcon } from "./ui";

/** The hub page opened from the sidebar (Register / Join / Invitations). */
export const CREATE_ORGANIZATION_PANEL = "Create organization";

const ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2.5 text-left text-sm text-white/90 no-underline transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white/70";

/**
 * Professional space entry in the sidebar.
 * - No organization yet: one "Create organization" item (with the pending invitation count).
 * - One or more: "My Organization" with a dropdown of every organization and its logo,
 *   plus a "+" that opens Create organization to register, join or accept another.
 * - Collapsed sidebar (`rail`): one icon; with organizations it opens a small menu listing them.
 */
export function OrganizationMenu({
  orgs,
  inviteCount,
  activePanel,
  onOpenCreate,
  close,
  rail = false,
}: {
  orgs: Company[];
  inviteCount: number;
  activePanel: string;
  onOpenCreate: () => void;
  close: () => void;
  rail?: boolean;
}) {
  const [open, setOpen] = useState(true);
  const createActive = activePanel === CREATE_ORGANIZATION_PANEL;
  const RAIL_ITEM = `relative flex h-11 w-full cursor-pointer items-center justify-center rounded-[10px] border-0 text-white/90 transition-colors hover:bg-white/10 ${
    createActive ? "bg-white/15 text-white" : "bg-transparent"
  }`;
  const inviteDot = inviteCount > 0 && (
    <span className="absolute right-3.5 top-2 h-2.5 w-2.5 rounded-full bg-[#3DDC97]" aria-hidden="true" />
  );

  if (rail && !orgs.length) {
    const label = inviteCount ? `Create organization (${inviteCount} invitation${inviteCount === 1 ? "" : "s"})` : "Create organization";
    return (
      <RailTooltip label={label} enabled>
        <button type="button" onClick={onOpenCreate} aria-label={label} aria-current={createActive ? "page" : undefined} className={RAIL_ITEM}>
          <SidebarIcon name="plus" />
          {inviteDot}
        </button>
      </RailTooltip>
    );
  }

  if (rail) {
    return (
      <RailFlyout
        label="Your organizations"
        trigger={({ open: menuOpen, toggle, ref }) => (
          <RailTooltip label="My Organization" enabled={!menuOpen}>
            <button ref={ref} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={menuOpen} aria-label="My Organization" className={RAIL_ITEM}>
              <SidebarIcon name="org" />
              {inviteDot}
            </button>
          </RailTooltip>
        )}
      >
        {(closeMenu) => (
          <>
            {orgs.map((org) => (
              <Link
                key={org.id}
                role="menuitem"
                href={workspaceUrl(org.id)}
                onClick={() => { closeMenu(); close(); }}
                className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm text-white/90 no-underline hover:bg-white/10"
              >
                <OrgLogo name={org.name} size={24} />
                <span className="min-w-0 flex-1 truncate">{org.name}</span>
                {org.pending && <span title="Pending verification" className="h-2 w-2 shrink-0 rounded-full bg-[#F2B84B]"><span className="sr-only">Pending verification</span></span>}
              </Link>
            ))}
            <div className="my-1.5 border-t border-white/10" />
            <button
              type="button"
              role="menuitem"
              onClick={() => { closeMenu(); onOpenCreate(); }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-2.5 py-2 text-left text-sm text-white/90 hover:bg-white/10"
            >
              <SidebarIcon name="plus" size={18} />
              <span className="flex-1">Create or join</span>
              {inviteCount > 0 && <span className="rounded-full bg-[#3DDC97] px-1.5 text-[11px] font-bold leading-[18px] text-[#0F3533]">{inviteCount}</span>}
            </button>
          </>
        )}
      </RailFlyout>
    );
  }

  if (!orgs.length) {
    return (
      <button
        type="button"
        onClick={onOpenCreate}
        aria-current={createActive ? "page" : undefined}
        className={`${ITEM} ${createActive ? "bg-white/15 font-semibold text-white" : ""}`}
      >
        <SidebarIcon name="plus" />
        <span className="flex-1">Create organization</span>
        {inviteCount > 0 && (
          <span
            className="rounded-full bg-[#3DDC97] px-1.5 text-[11px] font-bold leading-[18px] text-[#0F3533]"
            aria-label={`${inviteCount} pending invitation${inviteCount === 1 ? "" : "s"}`}
          >
            {inviteCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className={`${ITEM} flex-1`}
        >
          <SidebarIcon name="org" />
          <span className="flex-1">My Organization</span>
          <ChevronIcon open={open} />
        </button>
        <button
          type="button"
          onClick={onOpenCreate}
          aria-label="Create or join an organization"
          title="Create or join an organization"
          aria-current={createActive ? "page" : undefined}
          className={`relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-transparent text-white/85 transition-colors hover:bg-white/10 hover:text-white ${
            createActive ? "bg-white/15 text-white" : ""
          }`}
        >
          <SidebarIcon name="plus" size={18} />
          {inviteCount > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#3DDC97]" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <ul className="m-0 ml-[18px] list-none border-l border-white/15 py-0.5 pl-2">
          {orgs.map((org) => (
            <li key={org.id}>
              <Link href={workspaceUrl(org.id)} onClick={close} className={`${ITEM} py-2`}>
                <OrgLogo name={org.name} size={22} />
                <span className="min-w-0 flex-1 truncate">{org.name}</span>
                {org.pending && (
                  <span title="Pending verification" className="h-2 w-2 shrink-0 rounded-full bg-[#F2B84B]">
                    <span className="sr-only">Pending verification</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
