import React from "react";

/*
 * Organizations have no uploaded logo yet, so each one gets a square tile with
 * its initials. The colour comes from the name, so an organization keeps the
 * same tile everywhere (sidebar, Join, Invitations).
 */

const TILE_COLORS = [
  { bg: "#3D7BF5", fg: "#FFFFFF" },
  { bg: "#2E9E73", fg: "#FFFFFF" },
  { bg: "#E8A33D", fg: "#2B1E05" },
  { bg: "#7A5AE0", fg: "#FFFFFF" },
  { bg: "#D9584A", fg: "#FFFFFF" },
  { bg: "#1E3A5F", fg: "#FFFFFF" },
  { bg: "#0E8A9A", fg: "#FFFFFF" },
  { bg: "#B4537E", fg: "#FFFFFF" },
];

export function orgInitials(name: string) {
  const words = name
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "?";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

export function orgColor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TILE_COLORS[hash % TILE_COLORS.length];
}

export function OrgLogo({ name, size = 40, className = "" }: { name: string; size?: number; className?: string }) {
  const color = orgColor(name);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-bold ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: color.bg,
        color: color.fg,
        fontSize: Math.max(9, Math.round(size * 0.32)),
      }}
    >
      {orgInitials(name)}
    </span>
  );
}
