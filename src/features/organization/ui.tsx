"use client";

import React from "react";

/*
 * Shared building blocks for the organization pages (Create, Register, Join,
 * Invitations). Colours follow the dashboard's green palette.
 */

export const C = {
  ink: "#13201C",
  muted: "#5B6A65",
  line: "#E3E9E6",
  green: "#1C6B53",
  greenTint: "#E4F3EC",
  page: "#F4F7F5",
} as const;

export const BTN_PRIMARY =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 bg-[#1C6B53] px-4 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#165A45] disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C6B53]";
export const BTN_SECONDARY =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#E3E9E6] bg-white px-4 text-sm font-semibold text-[#13201C] no-underline transition-colors hover:border-[#1C6B53] disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C6B53]";
export const BTN_GHOST =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-transparent px-2 py-1.5 text-sm font-semibold text-[#1C6B53] hover:bg-[#E4F3EC] focus-visible:outline-2 focus-visible:outline-[#1C6B53]";
export const CARD = "rounded-2xl border border-[#E3E9E6] bg-white";
export const FIELD =
  "h-11 w-full rounded-[10px] border border-[#D5DED9] bg-white px-3 text-[15px] text-[#13201C] placeholder:text-[#6B7873] focus:border-[#1C6B53] focus:shadow-[0_0_0_3px_rgba(28,107,83,0.14)] focus:outline-none";
export const LABEL = "mb-1.5 block text-[13px] font-semibold text-[#2C3A35]";

/**
 * Page wrapper with an optional Back button and a breadcrumb trail.
 * Each crumb with onClick is a link back.
 */
export function OrgPage({
  crumbs,
  onBack,
  backLabel = "Create organization",
  children,
}: {
  crumbs: { label: string; onClick?: () => void }[];
  onBack?: () => void;
  /** Where Back goes, for the button's accessible name and tooltip. */
  backLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-[calc(100vh-66px)] bg-[#F4F7F5] px-4 pb-12 pt-5 text-[#13201C] sm:px-7 sm:pt-7">
      <div className="mx-auto w-full max-w-[1160px]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={`Back to ${backLabel}`}
            title={`Back to ${backLabel}`}
            className="mb-3 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E3E9E6] bg-white px-3 text-sm font-semibold text-[#13201C] transition-colors hover:border-[#1C6B53] hover:text-[#1C6B53] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C6B53]"
          >
            <ArrowLeftIcon />
            Back
          </button>
        )}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-[#5B6A65]">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <React.Fragment key={crumb.label}>
                {crumb.onClick && !last ? (
                  <button type="button" onClick={crumb.onClick} className="cursor-pointer border-0 bg-transparent p-0 text-[#5B6A65] hover:text-[#1C6B53] hover:underline">
                    {crumb.label}
                  </button>
                ) : (
                  <span className={last ? "font-semibold text-[#13201C]" : ""} aria-current={last ? "page" : undefined}>
                    {crumb.label}
                  </span>
                )}
                {!last && <span aria-hidden="true">/</span>}
              </React.Fragment>
            );
          })}
        </nav>
        {children}
      </div>
    </main>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mt-2.5">
      <h1 className="m-0 text-[28px] font-bold leading-tight tracking-[-0.4px] sm:text-[32px]">{title}</h1>
      {subtitle ? <p className="mb-0 mt-1.5 text-[15px] text-[#5B6A65]">{subtitle}</p> : null}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: React.ReactNode }) {
  const styles = {
    info: "bg-[#EAF5F1] text-[#2C3A35]",
    error: "bg-[#FDECEC] text-[#8E2424]",
    success: "bg-[#E4F3EC] text-[#14523F]",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm leading-relaxed ${styles}`}>
      <InfoIcon />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/* ---------- Icons (24 grid, 1.8 stroke, rounded) ---------- */

function Icon({ size = 18, children, className = "" }: { size?: number; children: React.ReactNode; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export const InfoIcon = () => (
  <Icon size={17} className="mt-0.5">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5" />
    <path d="M12 8v.2" strokeWidth="2.4" />
  </Icon>
);
export const ArrowIcon = ({ size = 16 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M5 12h14" />
    <path d="M13 6l6 6-6 6" />
  </Icon>
);
export const ArrowLeftIcon = ({ size = 16 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M19 12H5" />
    <path d="M11 6l-6 6 6 6" />
  </Icon>
);
export const PlusIcon = ({ size = 16 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const CheckIcon = ({ size = 14 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
export const SearchIcon = () => (
  <Icon size={18}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M20 20l-4.2-4.2" />
  </Icon>
);
export const ClockIcon = ({ size = 15 }: { size?: number }) => (
  <Icon size={size}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Icon>
);
export const PinIcon = ({ size = 15 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </Icon>
);
export const BadgeIcon = ({ size = 15 }: { size?: number }) => (
  <Icon size={size}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M8.5 15.5c.8-1.6 2-2.3 3.5-2.3s2.7.7 3.5 2.3" />
    <circle cx="12" cy="9.5" r="2" />
  </Icon>
);
export const MailIcon = ({ size = 18 }: { size?: number }) => (
  <Icon size={size}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="m4 7 8 6 8-6" />
  </Icon>
);
export const BuildingIcon = ({ size = 18 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M3 21h18" />
    <path d="M5 21V7l8-4v18" />
    <path d="M19 21V11l-6-4" />
  </Icon>
);
export const JoinIcon = ({ size = 18 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
    <path d="M4 12h11" />
    <path d="M11 8l4 4-4 4" />
  </Icon>
);
export const CopyIcon = ({ size = 15 }: { size?: number }) => (
  <Icon size={size}>
    <rect x="8" y="8" width="12" height="12" rx="2.5" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </Icon>
);
export const RefreshIcon = ({ size = 15 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" />
    <path d="M4 4v4h4" />
    <path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" />
    <path d="M20 20v-4h-4" />
  </Icon>
);
export const ChevronIcon = ({ open, size = 14 }: { open: boolean; size?: number }) => (
  <Icon size={size} className={`transition-transform ${open ? "rotate-180" : ""}`}>
    <path d="M6 9l6 6 6-6" />
  </Icon>
);
