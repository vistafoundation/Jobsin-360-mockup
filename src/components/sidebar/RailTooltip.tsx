"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";

/**
 * Label that appears to the right of an icon in the collapsed sidebar, on hover or keyboard focus.
 * It is drawn in a portal so the sidebar's scrolling never cuts it off.
 */
export function RailTooltip({ label, enabled, children }: { label: string; enabled: boolean; children: React.ReactNode }) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  if (!enabled) return <>{children}</>;

  const show = (event: React.SyntheticEvent<HTMLElement>) => setAnchor(event.currentTarget.getBoundingClientRect());
  const hide = () => setAnchor(null);

  return (
    <span className="block" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {anchor &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[100] -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#13201C] px-2.5 py-1.5 text-xs font-semibold text-white shadow-lg"
            style={{ left: anchor.right + 10, top: anchor.top + anchor.height / 2 }}
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
}
