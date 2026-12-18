"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Small menu that opens beside an icon in the collapsed sidebar (for example the
 * organization list). Closes on outside click, Escape, or when an item is chosen.
 */
export function RailFlyout({
  trigger,
  label,
  children,
}: {
  /** Renders the icon button; call `toggle` on click. */
  trigger: (props: { open: boolean; toggle: () => void; ref: React.RefObject<HTMLButtonElement | null> }) => React.ReactNode;
  label: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (buttonRef.current) setAnchor(buttonRef.current.getBoundingClientRect());
    setOpen((value) => !value);
  };
  const close = () => setOpen(false);
  const top = anchor ? Math.max(8, Math.min(anchor.top - 8, window.innerHeight - 380)) : 0;

  return (
    <>
      {trigger({ open, toggle, ref: buttonRef })}
      {open && anchor &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            aria-label={label}
            className="fixed z-[100] max-h-[360px] w-64 overflow-y-auto rounded-2xl border border-white/10 bg-[#13201C] p-2 text-white shadow-2xl"
            style={{ left: anchor.right + 10, top }}
          >
            <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">{label}</div>
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}
