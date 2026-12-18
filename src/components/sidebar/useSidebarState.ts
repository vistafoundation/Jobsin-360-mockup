"use client";

import { useCallback, useSyncExternalStore } from "react";

/*
 * Open / collapsed state of the dashboard sidebar.
 * - The choice is remembered in this browser (localStorage).
 * - Collapsing only applies on laptops and desktops (lg, 1024px and up).
 *   Phones and tablets keep the slide-in drawer with full labels.
 */

const STORAGE_KEY = "jobsin:sidebar-collapsed:v1";
const CHANGE_EVENT = "jobsin-sidebar-collapsed";
const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  media.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
    media.removeEventListener("change", callback);
  };
}

function readCollapsed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function useSidebarState() {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const isDesktop = useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP_QUERY).matches, () => true);

  const toggle = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, readCollapsed() ? "0" : "1");
    } catch {
      // Storage blocked: the change still applies to this page through the event below.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  /** True when the sidebar shows as the narrow icon rail. */
  const rail = collapsed && isDesktop;
  return { rail, collapsed, isDesktop, toggle };
}
