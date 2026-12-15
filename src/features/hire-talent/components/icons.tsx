/** Hire Talent line icons (feature-local, stroke-based, inherit currentColor). */

const PATHS = {
  plus: <path d="M12 5v14M5 12h14" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7.5" />
      <path d="m20.5 20.5-4.2-4.2" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2.5" y="7" width="19" height="13.5" rx="2.5" />
      <path d="M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M2.5 12.5h19" />
    </>
  ),
  inbox: (
    <>
      <path d="M21.5 12.5h-5.5l-2 3h-4l-2-3H2.5" />
      <path d="M5.5 5.1 2.5 12.5v5.5a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2v-5.5l-3-7.4a2 2 0 0 0-1.8-1.1H7.3a2 2 0 0 0-1.8 1.1Z" />
    </>
  ),
  bookmark: <path d="M18.5 21 12 16.5 5.5 21V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2Z" />,
  coins: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M14.8 9.2A2.3 2.3 0 0 0 12.9 8h-1.7a2 2 0 0 0 0 4h1.6a2 2 0 0 1 0 4h-1.7a2.3 2.3 0 0 1-1.9-1.2M12 6.3V8m0 8v1.7" />
    </>
  ),
  users: (
    <>
      <path d="M16 20.5v-1.8a3.7 3.7 0 0 0-3.7-3.7H6.2a3.7 3.7 0 0 0-3.7 3.7v1.8" />
      <circle cx="9.2" cy="7.5" r="3.7" />
      <path d="M21.5 20.5v-1.8a3.7 3.7 0 0 0-2.8-3.6M15.8 3.9a3.7 3.7 0 0 1 0 7.2" />
    </>
  ),
  user: (
    <>
      <path d="M19.5 20.5v-1.8a3.7 3.7 0 0 0-3.7-3.7H8.2a3.7 3.7 0 0 0-3.7 3.7v1.8" />
      <circle cx="12" cy="7.5" r="3.8" />
    </>
  ),
  building: (
    <>
      <rect x="4.5" y="2.5" width="15" height="19" rx="2" />
      <path d="M9.5 21.5v-4h5v4M8.5 7h1M14.5 7h1M8.5 11h1M14.5 11h1M8.5 15h1M14.5 15h1" />
    </>
  ),
  mail: (
    <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  message: <path d="M20.5 15a2 2 0 0 1-2 2H7.5l-4 3.5V5.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2Z" />,
  heart: <path d="M12 20.5s-8.5-4.9-8.5-11A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11-8.5 11Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 21.5s7.5-3.6 7.5-9.5V5.3L12 2.5 4.5 5.3V12c0 5.9 7.5 9.5 7.5 9.5Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  check: <path d="M20 6.5 9.5 17 4 11.5" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  pencil: (
    <>
      <path d="M12 20.5h8.5" />
      <path d="M16.3 3.7a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>
  ),
  pin: (
    <>
      <path d="M19.5 10c0 6.2-7.5 11.5-7.5 11.5S4.5 16.2 4.5 10a7.5 7.5 0 0 1 15 0Z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  sparkle: <path d="M12 3.5 13.9 9 19.5 11 13.9 13 12 18.5 10.1 13 4.5 11 10.1 9Z" />,
  sliders: <path d="M4 20.5v-6M4 10V3.5M12 20.5V12M12 8V3.5M20 20.5V16M20 12V3.5M1.5 14h5M9.5 8h5M17.5 16h5" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, className = "", strokeWidth = 1.8 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name]}
    </svg>
  );
}
