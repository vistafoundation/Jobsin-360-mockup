"use client";

import React, { useState } from "react";
import { PORTFOLIO_ADDONS } from "@/lib/portfolio-addons";
import { SidebarIcon, type SidebarIconName } from "@/components/sidebar/icons";
import { RailTooltip } from "@/components/sidebar/RailTooltip";
import { useSidebarState } from "@/components/sidebar/useSidebarState";
import type {
  DashboardSection,
  PortfolioAddon,
  PortfolioTemplate,
  PortfolioTheme,
  ProfileData,
} from "@/types/profile";

interface SidebarThemeTokens {
  asideClass: string;
  brandAccentClass: string;
  subtitleClass: string;
  avatarBorderClass: string;
  avatarBgClass: string;
  profileLinkClass: string;
  mutedActionClass: string;
  sectionLabelClass: string;
  activeNavClass: string;
  inactiveNavClass: string;
}

function getSidebarThemeTokens(
  addon: PortfolioAddon,
  isDark: boolean,
  template: PortfolioTemplate
): SidebarThemeTokens {
  if (addon === "teacher") {
    return {
      asideClass: "bg-[#0d2b24] border-r border-[#1c4b3f]",
      brandAccentClass: "text-[#34d399]",
      subtitleClass: "text-[#9cc5b9]",
      avatarBorderClass: "border-[#34d399]/75",
      avatarBgClass: "bg-[#143d33] text-[#6ee7b7]",
      profileLinkClass: "text-[#6ee7b7]",
      mutedActionClass: "text-[#a7d4c6]",
      sectionLabelClass: "text-[#7fb8a6]",
      activeNavClass: "bg-[#d1fae5] font-semibold text-[#064e3b]",
      inactiveNavClass:
        "bg-transparent text-[#d1ebe2] hover:bg-white/10 hover:text-white",
    };
  }

  if (addon === "digital-marketing") {
    return {
      asideClass: "bg-[#2b0918] border-r border-[#5c1c39]",
      brandAccentClass: "text-[#fb7185]",
      subtitleClass: "text-[#e5a3b8]",
      avatarBorderClass: "border-[#fb7185]/75",
      avatarBgClass: "bg-[#4a122b] text-[#fda4af]",
      profileLinkClass: "text-[#fda4af]",
      mutedActionClass: "text-[#ebbac9]",
      sectionLabelClass: "text-[#d48ba3]",
      activeNavClass: "bg-[#ffe4e6] font-semibold text-[#881337]",
      inactiveNavClass:
        "bg-transparent text-[#f5d0db] hover:bg-white/10 hover:text-white",
    };
  }

  if (addon === "animation") {
    return {
      asideClass: "bg-[#160d2e] border-r border-[#3a256e]",
      brandAccentClass: "text-[#c4b5fd]",
      subtitleClass: "text-[#b2a4db]",
      avatarBorderClass: "border-[#a78bfa]/80",
      avatarBgClass: "bg-[#26174f] text-[#ddd6fe]",
      profileLinkClass: "text-[#c4b5fd]",
      mutedActionClass: "text-[#c3b5eb]",
      sectionLabelClass: "text-[#9f8dd4]",
      activeNavClass: "bg-[#ede9fe] font-semibold text-[#4c1d95]",
      inactiveNavClass:
        "bg-transparent text-[#dfd7f7] hover:bg-white/10 hover:text-white",
    };
  }

  if (addon === "hr") {
    return {
      asideClass: "bg-[#0f1f3d] border-r border-[#243f73]",
      brandAccentClass: "text-[#60a5fa]",
      subtitleClass: "text-[#9cb1cf]",
      avatarBorderClass: "border-[#60a5fa]/75",
      avatarBgClass: "bg-[#18315e] text-[#93c5fd]",
      profileLinkClass: "text-[#93c5fd]",
      mutedActionClass: "text-[#b0c4e0]",
      sectionLabelClass: "text-[#7fa0cc]",
      activeNavClass: "bg-[#dbeafe] font-semibold text-[#1e3a8a]",
      inactiveNavClass:
        "bg-transparent text-[#d4e2f7] hover:bg-white/10 hover:text-white",
    };
  }

  if (template === "seb") {
    return {
      asideClass: "bg-[#11213c] border-r border-[#24375c]",
      brandAccentClass: "text-[#ff6b7a]",
      subtitleClass: "text-[#a9b7d0]",
      avatarBorderClass: "border-[#990011]",
      avatarBgClass: "bg-[#1b3157] text-[#ffb3bc]",
      profileLinkClass: "text-[#ff8593]",
      mutedActionClass: "text-[#b8c4da]",
      sectionLabelClass: "text-[#8e9eba]",
      activeNavClass: "bg-[#990011] font-semibold text-white shadow-xs",
      inactiveNavClass:
        "bg-transparent text-[#d5deee] hover:bg-white/10 hover:text-white",
    };
  }

  if (template === "classic") {
    return {
      asideClass: "bg-[#111827] border-r border-[#1f2937]",
      brandAccentClass: "text-[#60a5fa]",
      subtitleClass: "text-[#9ca3af]",
      avatarBorderClass: "border-[#3b82f6]/75",
      avatarBgClass: "bg-[#1f2937] text-[#93c5fd]",
      profileLinkClass: "text-[#93c5fd]",
      mutedActionClass: "text-[#9ca3af]",
      sectionLabelClass: "text-[#7b8494]",
      activeNavClass: isDark
        ? "bg-[#2563eb] font-semibold text-white shadow-xs"
        : "bg-[#dbeafe] font-semibold text-[#1e3a8a]",
      inactiveNavClass:
        "bg-transparent text-[#d1d5db] hover:bg-white/10 hover:text-white",
    };
  }

  if (template === "roberth") {
    return {
      asideClass: "bg-[#090c1a] border-r border-[#67abff]/20",
      brandAccentClass: "text-[#67abff]",
      subtitleClass: "text-[#94a3b8]",
      avatarBorderClass: "border-[#007cff]",
      avatarBgClass: "bg-[#0e172e] text-[#67abff]",
      profileLinkClass: "text-[#67abff]",
      mutedActionClass: "text-[#94a3b8]",
      sectionLabelClass: "text-[#6d85a6]",
      activeNavClass: "bg-[#007cff] font-semibold text-white shadow-xs",
      inactiveNavClass:
        "bg-transparent text-[#cbd5e1] hover:bg-[#67abff]/10 hover:text-white",
    };
  }

  if (isDark) {
    return {
      asideClass: "bg-[#0d1117] border-r border-[#21262d]",
      brandAccentClass: "text-[#67abff]",
      subtitleClass: "text-[#8b949e]",
      avatarBorderClass: "border-[#3c8ef7]/75",
      avatarBgClass: "bg-[#161b22] text-[#67abff]",
      profileLinkClass: "text-[#7cc0ff]",
      mutedActionClass: "text-[#9ea7b3]",
      sectionLabelClass: "text-[#7d8590]",
      activeNavClass: "bg-[#dbeafe] font-semibold text-[#0d2240]",
      inactiveNavClass:
        "bg-transparent text-[#c9d1d9] hover:bg-white/10 hover:text-white",
    };
  }

  return {
    asideClass: "bg-[#0f2d32]",
    brandAccentClass: "text-[#7ce1b9]",
    subtitleClass: "text-[#9ac1ba]",
    avatarBorderClass: "border-[#7ce1b9]/70",
    avatarBgClass: "bg-[#1c4b50] text-[#7ce1b9]",
    profileLinkClass: "text-[#9ed5ca]",
    mutedActionClass: "text-[#b4d5d0]",
    sectionLabelClass: "text-[#83aba4]",
    activeNavClass: "bg-[#e6f7f2] font-semibold text-[#103438]",
    inactiveNavClass:
      "bg-transparent text-[#d3e6e2] hover:bg-white/10 hover:text-white",
  };
}

interface DashboardShellProps {
  activeSection: DashboardSection;
  profile: ProfileData;
  searchQuery: string;
  credits: number;
  creditLabel: string;
  profileVisibility?: "Private" | "Public";
  portfolioAddon?: PortfolioAddon;
  portfolioTemplate?: PortfolioTemplate;
  portfolioTheme?: PortfolioTheme;
  onProfileVisibilityChange?: (visibility: "Private" | "Public") => void;
  onPortfolioAddonChange?: (addon: PortfolioAddon) => void;
  onSearchChange: (q: string) => void;
  onSelectSection: (section: DashboardSection) => void;
  onManageCredits: () => void;
  onSignOut: () => void;
  /** Organization entry in the sidebar. `rail` is true when the sidebar is collapsed to icons. */
  organizationMenu: (close: () => void, rail: boolean) => React.ReactNode;
  workspace?: { name: string; menu: (close: () => void, rail: boolean) => React.ReactNode };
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
  portfolioTemplate = "lukas",
  portfolioTheme = "dark",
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
  // Collapsed icon rail (laptops and desktops only); the choice is remembered per browser.
  const { rail, toggle: toggleSidebar } = useSidebarState();

  const sidebarTheme = getSidebarThemeTokens(
    portfolioAddon,
    portfolioTheme === "dark",
    portfolioTemplate
  );

  const initials = (profile.fullName || "User")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function navBtnClass(section: DashboardSection) {
    const isActive = activeSection === section;
    return `flex w-full cursor-pointer items-center rounded-[10px] text-left text-sm transition-colors ${
      rail ? "h-11 justify-center px-0" : "justify-between px-3 py-2.5"
    } ${isActive ? sidebarTheme.activeNavClass : sidebarTheme.inactiveNavClass}`;
  }

  /** One sidebar link: icon + label (label becomes a tooltip in the collapsed rail). */
  function navItem(section: DashboardSection, label: string, icon: SidebarIconName, badge = 0) {
    return (
      <RailTooltip label={badge > 0 ? `${label} (${badge})` : label} enabled={rail}>
        <button
          type="button"
          onClick={() => handleNavClick(section)}
          className={navBtnClass(section)}
          aria-label={rail ? label : undefined}
          aria-current={activeSection === section ? "page" : undefined}
        >
          <span className={`relative flex items-center ${rail ? "" : "gap-2.5"}`}>
            <SidebarIcon name={icon} />
            {!rail && <span>{label}</span>}
            {rail && badge > 0 && <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-[#3DDC97]" aria-hidden="true" />}
          </span>
          {!rail && badge > 0 && (
            <span className="rounded-full bg-[#3DDC97] px-1.5 text-[11px] font-bold leading-[18px] text-[#0F3533]">{badge}</span>
          )}
        </button>
      </RailTooltip>
    );
  }

  function sectionLabel(text: string) {
    return rail ? (
      <hr className="mx-2 mb-2 border-white/10" aria-hidden="true" />
    ) : (
      <div className={`mb-1.5 px-3 text-[10px] font-bold tracking-[0.14em] ${sidebarTheme.sectionLabelClass}`}>{text}</div>
    );
  }

  function handleNavClick(section: DashboardSection) {
    onSelectSection(section);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }

  return (
    <div
      className={`min-h-screen bg-[#eef3f2] text-[#183638] lg:grid lg:transition-[grid-template-columns] lg:duration-200 ${
        rail ? "lg:grid-cols-[76px_minmax(0,1fr)]" : "lg:grid-cols-[248px_minmax(0,1fr)]"
      }`}
    >
      {/* Persistent Left Sidebar (matches active portfolio template/theme/domain).
          Phones/tablets: slide-in drawer. Laptops/desktops: open (248px) or collapsed icon rail (76px). */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col justify-between overflow-y-auto overflow-x-hidden py-5 text-white transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          rail ? "px-4 lg:w-[76px] lg:px-3" : "px-4"
        } ${sidebarTheme.asideClass} ${
          mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className={`flex items-center px-1 ${rail ? "justify-center" : "justify-between"}`}>
            {rail ? (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lg font-extrabold" aria-label="JOBSIN-360°">
                J<span className={sidebarTheme.brandAccentClass}>°</span>
              </div>
            ) : (
              <div>
                <div className="text-[22px] font-extrabold tracking-tight">
                  JOBSIN
                  <span className={sidebarTheme.brandAccentClass}>-360°</span>
                </div>
                <div className={`text-[11px] ${sidebarTheme.subtitleClass}`}>
                  Learn | Grow | Connect
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className={`rounded-lg p-1 hover:bg-white/10 lg:hidden ${sidebarTheme.mutedActionClass}`}
              aria-label="Close navigation"
            >
              ✕
            </button>
          </div>

          {workspace ? workspace.menu(() => setMobileMenuOpen(false), rail) : <>
          {/* Top User Card — clicking "Your Profile" opens Profile Updation (Image 2) */}
          {rail ? (
            <div className="mt-5 flex justify-center">
              <RailTooltip label={`${profile.fullName || "Your profile"} · Your profile`} enabled>
                <button
                  type="button"
                  onClick={() => handleNavClick("update-profile")}
                  aria-label="Open your profile"
                  className="cursor-pointer rounded-full border-0 bg-transparent p-0"
                >
                  {profile.photoDataUrl ? (
                    <img
                      src={profile.photoDataUrl}
                      alt=""
                      className={`h-11 w-11 rounded-full border-2 object-cover ${sidebarTheme.avatarBorderClass}`}
                    />
                  ) : (
                    <span className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold ${sidebarTheme.avatarBorderClass} ${sidebarTheme.avatarBgClass}`}>
                      {initials || "U"}
                    </span>
                  )}
                </button>
              </RailTooltip>
            </div>
          ) : (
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
                  className={`h-11 w-11 shrink-0 rounded-full border-2 object-cover ${sidebarTheme.avatarBorderClass}`}
                />
              ) : (
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${sidebarTheme.avatarBorderClass} ${sidebarTheme.avatarBgClass}`}
                >
                  {initials || "U"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-white">
                  {profile.fullName || "Complete Profile"}
                </div>
                <div className={`text-xs ${sidebarTheme.profileLinkClass}`}>
                  Your Profile ⌄
                </div>
              </div>
            </button>

            <div
              className={`mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs ${sidebarTheme.mutedActionClass}`}
            >
              <button
                type="button"
                onClick={() => handleNavClick("settings")}
                className="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
              >
                <SidebarIcon name="settings" size={15} />
                Settings
              </button>
              <span className="text-white/25">|</span>
              <button
                type="button"
                onClick={onSignOut}
                className="flex cursor-pointer items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
              >
                <SidebarIcon name="logout" size={15} />
                Log out
              </button>
            </div>
          </div>
          )}

          {/* Primary My Profile (Portfolio) */}
          <div className="mt-4">{navItem("my-profile", "My Profile", "profile")}</div>

          {/* PERSONAL SPACE */}
          <div className="mt-5">
            {sectionLabel("PERSONAL SPACE")}
            <div className="space-y-0.5">
              {navItem("my-courses", "My Courses", "courses")}
              {navItem("find-a-job", "Find a Job", "job")}
              {navItem("hire-talent", "Hire Talent", "talent")}
              {navItem("my-inbox", "My Inbox", "inbox")}
            </div>
          </div>

          {/* PROFESSIONAL SPACE */}
          <div className="mt-5">
            {sectionLabel("PROFESSIONAL SPACE")}
            {/* The organization entry (Create organization / My Organization dropdown) comes from organizationMenu. */}
            {organizationMenu(() => setMobileMenuOpen(false), rail)}
          </div>

          {/* MY SPACE */}
          <div className="mt-5">
            {sectionLabel("MY SPACE")}
            <div className="space-y-0.5">
              {navItem("notifications", "Notifications", "bell", unreadNotifications)}
              {navItem("my-activity", "My Activity", "activity")}
            </div>
          </div>
          </>}
        </div>

        {/* Bottom: Help & Support, and Collapse / Expand (laptops and desktops only) */}
        <div className="mt-6 space-y-0.5 border-t border-white/10 pt-3">
          {!workspace && navItem("help-support", "Help & Support", "help")}
          <RailTooltip label="Expand sidebar" enabled={rail}>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!rail}
              className={`hidden w-full cursor-pointer items-center rounded-[10px] text-left text-sm lg:flex ${sidebarTheme.inactiveNavClass} ${
                rail ? "h-11 justify-center" : "gap-2.5 px-3 py-2.5"
              }`}
            >
              <SidebarIcon name={rail ? "expand" : "collapse"} />
              {!rail && <span>Collapse sidebar</span>}
            </button>
          </RailTooltip>
        </div>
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

              <div data-credit-wallet className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#f0dfa6] bg-[#fef7dc] px-2.5 py-1.5 text-[11px] font-bold text-[#6c4f00] sm:px-3 sm:text-sm">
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
