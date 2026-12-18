import React from "react";

type IconProps = { size?: number; color?: string };

function Stroke({ size = 18, color = "currentColor", width = 2, children }: IconProps & { width?: number; children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ArrowIcon({ size = 18 }: IconProps) {
  return (
    <Stroke size={size} width={2.5}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </Stroke>
  );
}

export function ChevronDownIcon({ size = 12, color = "#5F6E68" }: IconProps) {
  return (
    <Stroke size={size} color={color} width={2.5}>
      <path d="M6 9l6 6 6-6" />
    </Stroke>
  );
}

export function UserIcon({ size = 16 }: IconProps) {
  return (
    <Stroke size={size} width={2.2}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </Stroke>
  );
}

export function BuildingIcon({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <Stroke size={size} color={color} width={2.2}>
      <path d="M3 21h18" />
      <path d="M5 21V7l8-4v18" />
      <path d="M19 21V11l-6-4" />
    </Stroke>
  );
}

export function MailIcon({ size = 17, color = "#13201C" }: IconProps) {
  return (
    <Stroke size={size} color={color}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </Stroke>
  );
}

export function PlayIcon({ size = 14, color = "#ffffff" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M7 4v16l13-8z" />
    </svg>
  );
}

export function SparkleIcon({ size = 16, color = "#E39A1F" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M12 2l2.2 6.3L20 10l-5.8 1.7L12 18l-2.2-6.3L4 10l5.8-1.7z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
    </svg>
  );
}

export function GoogleIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.9 32.9 29.4 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.9 6 29.7 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.9 6 29.7 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.6 0 10.7-1.9 14.6-5.1l-6.7-5.7C29.7 34.9 27 36 24 36c-5.3 0-9.8-3.4-11.4-8.1l-6.6 5C9.6 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.7 2-1.9 3.7-3.4 5.1l6.7 5.7C41.9 36.9 44 31 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </svg>
  );
}

export function AppleIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#13201C" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.46 2.08-1.17 2.84-.78.82-2.04 1.45-3.06 1.37-.12-1.1.46-2.25 1.15-2.97.76-.8 2.1-1.4 3.08-1.24zM20.54 17.4c-.5 1.16-.74 1.68-1.39 2.7-.9 1.42-2.17 3.2-3.74 3.22-1.4.02-1.76-.9-3.66-.9-1.9 0-2.3.88-3.68.92-1.56.05-2.75-1.53-3.65-2.95C2.14 17.3.9 11.4 3.2 7.6c1.14-1.87 3.17-3.05 5.37-3.08 1.48-.02 2.88.98 3.78.98.9 0 2.6-1.21 4.38-1.03.75.03 2.85.3 4.2 2.26-.11.07-2.5 1.46-2.48 4.36.03 3.47 3.08 4.63 3.09 4.64z" />
    </svg>
  );
}
