import React from "react";

/*
 * Sidebar icons from the JOBSIN-360 icon set: 24 grid, 1.6 stroke, round caps,
 * one soft-filled shape per icon. Colour comes from the text colour (currentColor).
 */

const PATHS = {
  profile: (
    <>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.16"/><circle cx="12" cy="10" r="3"/><path d="M6.7 18.4a6.2 6.2 0 0 1 10.6 0"/>
    </>
  ),
  courses: (
    <>
      <rect x="3" y="4.5" width="18" height="12.5" rx="2.5" fill="currentColor" fillOpacity="0.16"/><path d="M10.4 8.6v4.3l3.7-2.15z" fill="currentColor"/><path d="M8 20.5h8"/>
    </>
  ),
  job: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2.5" fill="currentColor" fillOpacity="0.16"/><path d="M8.5 7V5.6A1.6 1.6 0 0 1 10.1 4h3.8a1.6 1.6 0 0 1 1.6 1.6V7"/><path d="M3 12.5h18"/><path d="M12 11.5v2.2"/>
    </>
  ),
  talent: (
    <>
      <circle cx="9.5" cy="8" r="3.5"/><path d="M3 19.5a6.5 6.5 0 0 1 9.6-5.7"/><circle cx="17" cy="16.5" r="3" fill="currentColor" fillOpacity="0.16"/><path d="M19.2 18.7L21 20.5"/>
    </>
  ),
  inbox: (
    <>
      <path d="M3 13h5l1.5 2.5h5L16 13h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" fillOpacity="0.16" stroke="none"/><path d="M3 13l2.5-6.8A1.8 1.8 0 0 1 7.2 5h9.6a1.8 1.8 0 0 1 1.7 1.2L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>
    </>
  ),
  org: (
    <>
      <path d="M5 20.5V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15.5" fill="currentColor" fillOpacity="0.16"/><path d="M15 9h3a1 1 0 0 1 1 1v10.5"/><path d="M3 20.5h18"/><path d="M8.5 8h3M8.5 11.5h3M8.5 15h3"/>
    </>
  ),
  bell: (
    <>
      <path d="M18 15.5V11a6 6 0 1 0-12 0v4.5L4.5 17.5h15z" fill="currentColor" fillOpacity="0.16"/><path d="M10 20.5a2 2 0 0 0 4 0"/>
    </>
  ),
  activity: (
    <>
      <path d="M3.5 20.5h17"/><path d="M5.5 17v-2.5M9 17v-5M12.5 17V7.5M16 17V5M19.5 17v-6"/>
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.16"/><path d="M9.7 9.4a2.4 2.4 0 0 1 4.6.9c0 1.6-2.3 2.1-2.3 3.5"/><path d="M12 16.8v.2" strokeWidth="2.2"/>
    </>
  ),
  settings: (
    <>
      <path d="M10.23 4.92 L10.68 2.59 A9.5 9.5 0 0 1 13.32 2.59 L13.77 4.92 A7.3 7.3 0 0 1 15.76 5.74 L17.72 4.41 A9.5 9.5 0 0 1 19.59 6.28 L18.26 8.24 A7.3 7.3 0 0 1 19.08 10.23 L21.41 10.68 A9.5 9.5 0 0 1 21.41 13.32 L19.08 13.77 A7.3 7.3 0 0 1 18.26 15.76 L19.59 17.72 A9.5 9.5 0 0 1 17.72 19.59 L15.76 18.26 A7.3 7.3 0 0 1 13.77 19.08 L13.32 21.41 A9.5 9.5 0 0 1 10.68 21.41 L10.23 19.08 A7.3 7.3 0 0 1 8.24 18.26 L6.28 19.59 A9.5 9.5 0 0 1 4.41 17.72 L5.74 15.76 A7.3 7.3 0 0 1 4.92 13.77 L2.59 13.32 A9.5 9.5 0 0 1 2.59 10.68 L4.92 10.23 A7.3 7.3 0 0 1 5.74 8.24 L4.41 6.28 A9.5 9.5 0 0 1 6.28 4.41 L8.24 5.74 A7.3 7.3 0 0 1 10.23 4.92Z" fill="currentColor" fillOpacity="0.16"/><circle cx="12" cy="12" r="3"/>
    </>
  ),
  logout: (
    <>
      <path d="M9.5 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.5"/><path d="M15.5 16.5L20 12l-4.5-4.5"/><path d="M20 12H9.5"/>
    </>
  ),
  collapse: (
    <>
      <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H9v16H5.5A2.5 2.5 0 0 1 3 17.5z" fill="currentColor" fillOpacity="0.16" stroke="none"/><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/><path d="M15.5 9.5L13 12l2.5 2.5"/>
    </>
  ),
  expand: (
    <>
      <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H9v16H5.5A2.5 2.5 0 0 1 3 17.5z" fill="currentColor" fillOpacity="0.16" stroke="none"/><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/><path d="M13 9.5l2.5 2.5-2.5 2.5"/>
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.16"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" fill="currentColor" fillOpacity="0.16"/><path d="M3 19.5a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5 5.3"/>
    </>
  ),
  userPlus: (
    <>
      <circle cx="10" cy="8" r="3.5" fill="currentColor" fillOpacity="0.16"/><path d="M3.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>
    </>
  ),
  branch: (
    <>
      <circle cx="6" cy="5.5" r="2.3" fill="currentColor" fillOpacity="0.16"/><circle cx="6" cy="18.5" r="2.3"/><circle cx="18" cy="8.5" r="2.3"/><path d="M6 7.8v8.4"/><path d="M18 10.8c0 4-6 3.2-11 5.8"/>
    </>
  ),
  tasks: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" fillOpacity="0.16"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/>
    </>
  ),
  coin: (
    <>
      <ellipse cx="12" cy="7" rx="7" ry="3" fill="currentColor" fillOpacity="0.16"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>
    </>
  ),
  shield: (
    <>
      <path d="M12 3l7 3v5.5c0 4.3-3 7.6-7 9-4-1.4-7-4.7-7-9V6z" fill="currentColor" fillOpacity="0.16"/><path d="M9 12l2.2 2.2L15.5 10"/>
    </>
  ),
  back: (
    <>
      <path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14"/>
    </>
  ),
  chevron: (
    <>
      <path d="M6 9l6 6 6-6"/>
    </>
  ),
} satisfies Record<string, React.ReactNode>;

export type SidebarIconName = keyof typeof PATHS;

export function SidebarIcon({ name, size = 20, className = "" }: { name: SidebarIconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name]}
    </svg>
  );
}
