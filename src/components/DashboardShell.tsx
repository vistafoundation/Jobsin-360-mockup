"use client";

import React, { useState } from "react";
import { PORTFOLIO_ADDONS } from "@/lib/portfolio-addons";
import type {
  DashboardSection,
  PortfolioAddon,
  ProfileData,
} from "@/types/profile";

interface DashboardShellProps {
  activeSection: DashboardSection;
  profile: ProfileData;
  searchQuery: string;
  credits: number;
  creditLabel: string;
  profileVisibility?: "Private" | "Public";
  portfolioAddon?: PortfolioAddon;
  onProfileVisibilityChange?: (visibility: "Private" | "Public") => void;
  onPortfolioAddonChange?: (addon: PortfolioAddon) => void;
  onSearchChange: (q: string) => void;
  onSelectSection: (section: DashboardSection) => void;
  onManageCredits: () => void;
  onSignOut: () => void;
  organizationMenu: (close: () => void) => React.ReactNode;
  workspace?: { name: string; menu: (close: () => void) => React.ReactNode };
  unreadNotifications: number;
  children: React.ReactNode;
}

export function DashboardShell({
  activeSection,
  profile,
  searchQuery,
  credits,
  creditLabel,
  profileVisibility = "Private",
  portfolioAddon = "default",
  onProfileVisibilityChange,
  onPortfolioAddonChange,
  onSearchChange,
  onSelectSection,
  onManageCredits,
  onSignOut,
  organizationMenu, workspace, unreadNotifications, children,
}: DashboardShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [domainsOpen, setDomainsOpen] = useState(false);

  const initials = (profile.fullName || "User")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function navBtnClass(section: DashboardSection) {
    const isActive = activeSection === section;
    return `flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-sm transition-colors ${
      isActive
        ? "bg-[#e6f7f2] font-semibold text-[#103438]"
        : "bg-transparent text-[#d3e6e2] hover:bg-white/10 hover:text-white"
    }`;
  }

  function handleNavClick(section: DashboardSection) {
    onSelectSection(section);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#eef3f2] text-[#183638] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* Persistent Left Sidebar (matches Image 1 & Image 2) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col justify-between overflow-y-auto px-4 py-5 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${workspace ? "bg-[#111e38]" : "bg-[#0f2d32]"} ${
          mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="flex items-center justify-between px-1">
            <div>
              <div className="text-[22px] font-extrabold tracking-tight">
                JOBSIN<span className="text-[#7ce1b9]">-360°</span>
              </div>
              <div className="text-[11px] text-[#9ac1ba]">
                Learn | Grow | Connect
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1 text-[#b4d5d0] hover:bg-white/10 lg:hidden"
              aria-label="Close navigation"
            >
              ✕
            </button>
          </div>

          {workspace ? workspace.menu(() => setMobileMenuOpen(false)) : <>
          {/* Top User Card — clicking "Your Profile" opens Profile Updation (Image 2) */}
          <div className="mt-5 rounded-2xl border border-white/15 bg-white/5 p-3">
            <button
              type="button"
              onClick={() => handleNavClick("update-profile")}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-1 text-left transition ${
                activeSection === "update-profile"
                  ? "bg-white/10"
                  : "hover:bg-white/10"
              }`}
              title="Open Profile Updation"
            >
              {profile.photoDataUrl ? (
                <img
                  src={profile.photoDataUrl}
                  alt={profile.fullName || "User avatar"}
                  className="h-11 w-11 shrink-0 rounded-full border-2 border-[#7ce1b9]/70 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#7ce1b9]/70 bg-[#1c4b50] text-sm font-bold text-[#7ce1b9]">
                  {initials || "U"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-white">
                  {profile.fullName || "Complete Profile"}
                </div>
                <div className="text-xs text-[#9ed5ca]">Your Profile ⌄</div>
              </div>
            </button>

            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs text-[#b4d5d0]">
              <button
                type="button"
                onClick={() => handleNavClick("settings")}
                className="cursor-pointer rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
              >
                Settings
              </button>
              <span className="text-white/25">|</span>
              <button
                type="button"
                onClick={onSignOut}
                className="cursor-pointer rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
              >
                Log out
              </button>
            </div>
          </div>

          {/* Primary My Profile (Portfolio) */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => handleNavClick("my-profile")}
              className={navBtnClass("my-profile")}
            >
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true"></span>
                <span>My Profile</span>
              </span>
            </button>
          </div>

          {/* PERSONAL SPACE */}
          <div className="mt-5">
            <div className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.14em] text-[#83aba4]">
              PERSONAL SPACE
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => handleNavClick("my-courses")}
                className={navBtnClass("my-courses")}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true"></span>
                  <span>My Courses</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("find-a-job")}
                className={navBtnClass("find-a-job")}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true"></span>
                  <span>Find a Job</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("hire-talent")}
                className={navBtnClass("hire-talent")}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true"></span>
                  <span>Hire Talent</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("my-inbox")}
                className={navBtnClass("my-inbox")}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true"></span>
                  <span>My Inbox</span>
                </span>
              </button>
            </div>
          </div>

          {/* PROFESSIONAL SPACE */}
          <div className="mt-5">
            <div className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.14em] text-[#83aba4]">
              PROFESSIONAL SPACE
            </div>
            <button
              type="button"
              onClick={() => handleNavClick("my-organization")}
              className={navBtnClass("my-organization")}
            >
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true"></span>
                <span>My Organization</span>
              </span>
            </button>
            {organizationMenu(() => setMobileMenuOpen(false))}
          </div>

          {/* MY SPACE */}
          <div className="mt-5">
            <div className="mb-1.5 px-3 text-[10px] font-bold tracking-[0.14em] text-[#83aba4]">
              MY SPACE
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => handleNavClick("notifications")}
                className={navBtnClass("notifications")}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true"></span>
                  <span>Notifications</span>
                  <span aria-hidden="true">🔔</span>
                  <span>Notifications{unreadNotifications > 0 ? " (" + unreadNotifications + ")" : ""}</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("my-activity")}
                className={navBtnClass("my-activity")}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true"></span>
                  <span>My Activity</span>
                </span>
              </button>
            </div>
          </div>
          </>}
        </div>

        {/* Bottom Help & Support */}
        {!workspace && <div className="mt-6 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => handleNavClick("help-support")}
            className={navBtnClass("help-support")}
          >
            <span className="flex items-center gap-2.5">
              <span aria-hidden="true"></span>
              <span>Help &amp; Support</span>
            </span>
          </button>
        </div>}
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Right Main Area: Persistent Top Navbar + Content */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex flex-col gap-2.5 border-b border-[#dce6e3] bg-white px-3 py-2.5 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4 md:py-3">
          {/* Row 1 on Mobile / Left Side on Desktop: Hamburger + Search */}
          <div className="flex w-full min-w-0 items-center gap-2.5 md:flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="shrink-0 cursor-pointer rounded-lg border border-[#dce6e3] bg-white px-2.5 py-1.5 text-sm text-[#183638] lg:hidden"
              aria-label="Open navigation"
            >
              ☰
            </button>

            {workspace ? <strong>{workspace.name}</strong> : <div className="relative min-w-0 flex-1 md:max-w-md">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#657d7b]">
                🔍
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search jobs, courses, candidates..."
                className="w-full min-w-0 rounded-[10px] border border-[#dce6e3] bg-[#f7faf9] py-2 pl-9 pr-3 text-sm text-[#183638] placeholder:text-[#78908d] focus:border-[#176b5b] focus:bg-white focus:outline-none"
              />
            </div>}
          </div>

          {/* Row 2 on Mobile / Right Side on Desktop: Credits + Manage credits + Notifications + Avatar */}
          {!workspace && <div className="flex w-full items-center justify-between gap-2 md:w-auto md:shrink-0 md:justify-end md:gap-2.5">
          
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
              {onProfileVisibilityChange &&
                (activeSection === "my-profile" ||
                  activeSection === "update-profile") && (
                <div
                  role="group"
                  aria-label="Profile visibility"
                  className="inline-flex shrink-0 items-center rounded-lg border border-[#cbdad7] bg-[#f4f8f7] p-0.5 text-[11px] font-semibold sm:text-xs"
                >
                  {(["Public", "Private"] as const).map((mode) => {
                    const selected = profileVisibility === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onProfileVisibilityChange(mode)}
                        aria-pressed={selected}
                        title={
                          mode === "Public"
                            ? "Public profile — discoverable by recruiters"
                            : "Private profile — not discoverable"
                        }
                        className={`cursor-pointer rounded-md px-2.5 py-1 transition ${
                          selected
                            ? mode === "Public"
                              ? "bg-[#176b5b] text-white shadow-xs"
                              : "bg-[#334155] text-white shadow-xs"
                            : "text-[#526967] hover:text-[#183638]"
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#f0dfa6] bg-[#fef7dc] px-2.5 py-1.5 text-[11px] font-bold text-[#6c4f00] sm:px-3 sm:text-sm">
                <span aria-hidden="true">🪙</span>
                <span>{creditLabel}: {credits}</span>
              </div>

              <button
                type="button"
                onClick={onManageCredits}
                aria-label="Manage recruitment credits"
                className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#176b5b] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#115447] sm:px-3 sm:text-sm"
              >
                Manage<span className="hidden sm:inline"> credits</span>
              </button>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => handleNavClick("notifications")}
                className="relative shrink-0 cursor-pointer rounded-lg border border-[#dce6e3] bg-white p-1.5 text-sm text-[#183638] hover:bg-[#f4f8f7] sm:p-2"
                aria-label="Notifications"
              >
                🔔
                {unreadNotifications > 0 && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#e13b3b]" />}
              </button>

              {/* Top-right Avatar Dropdown */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  className="flex cursor-pointer items-center gap-1 rounded-full border border-[#dce6e3] bg-white p-0.5 pr-1.5 hover:border-[#176b5b] sm:gap-1.5 sm:pr-2"
                  aria-expanded={profileMenuOpen}
                  aria-label="Profile options"
                >
                  {profile.photoDataUrl ? (
                    <img
                      src={profile.photoDataUrl}
                      alt={profile.fullName || "Avatar"}
                      className="h-7 w-7 rounded-full object-cover sm:h-8 sm:w-8"
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d6ebe5] text-xs font-bold text-[#103438] sm:h-8 sm:w-8">
                      {initials || "U"}
                    </div>
                  )}
                  <span className="text-xs text-[#657d7b]">⌄</span>
                </button>

              {profileMenuOpen && (
                <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-[#dce6e3] bg-white p-2 shadow-xl">
                  <button
                    type="button"
                    onClick={() => handleNavClick("my-profile")}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#183638] hover:bg-[#eef5f2]"
                  >
                    <span></span>
                    <span>View My Portfolio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick("update-profile")}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#183638] hover:bg-[#eef5f2]"
                  >
                    <span></span>
                    <span>Update Your Profile</span>
                  </button>

                  {/* Domains Expandable Menu */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setDomainsOpen((o) => !o)}
                      aria-expanded={domainsOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#183638] hover:bg-[#eef5f2]"
                    >
                      <span className="flex items-center gap-2">
                        <span></span>
                        <span>Domains</span>
                      </span>
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#176b5b]">
                        <span>
                          {PORTFOLIO_ADDONS.find((a) => a.id === portfolioAddon)
                            ?.label ?? "Default"}
                        </span>
                        <span aria-hidden="true">{domainsOpen ? "▴" : "▾"}</span>
                      </span>
                    </button>

                    {domainsOpen && (
                      <div className="mt-1 space-y-0.5 rounded-xl border border-[#e3ece9] bg-[#f7faf9] p-1.5">
                        {PORTFOLIO_ADDONS.map((item) => {
                          const selected = portfolioAddon === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onPortfolioAddonChange?.(item.id);
                                onSelectSection("my-profile");
                                setProfileMenuOpen(false);
                                setMobileMenuOpen(false);
                              }}
                              title={item.tagline}
                              className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition ${
                                selected
                                  ? "bg-[#176b5b] text-white"
                                  : "text-[#183638] hover:bg-white"
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: selected
                                      ? "#ffffff"
                                      : item.swatchLight,
                                  }}
                                />
                                <span aria-hidden="true">{item.icon}</span>
                                <span>{item.label}</span>
                              </span>
                              {selected && (
                                <span aria-hidden="true" className="text-[11px]">
                                  ✓
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNavClick("settings")}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#183638] hover:bg-[#eef5f2]"
                  >
                    <span></span>
                    <span>Settings</span>
                  </button>
                  <hr className="my-1.5 border-[#e5eeeb]" />
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#b42332] hover:bg-[#fbeeee]"
                  >
                    <span>↪</span>
                    <span>Log out</span>
                  </button>
                </div>
              )}
              </div>
            </div>
          </div>}
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
