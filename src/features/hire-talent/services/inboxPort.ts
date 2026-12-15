/**
 * Inbox port: the hiring side of each recruitment conversation, for the unified My Inbox
 * (M17 stand-in). Personal hiring stays personal; organization contexts are listed only
 * while the account may still recruit for that organization.
 */

import type { Conversation, HubTab } from "../types";
import { selectContext, PERSONAL_CONTEXT_ID } from "./contextService";
import { errorMessage } from "./errors";
import { getHireTalentSnapshot, scopedData, updateHireTalent, withScoped } from "./htStore";
import { effectiveFacts, memberships } from "./ownerAdapters";

export interface HirerThread {
  contextId: string;
  /** Set for organization hiring (professional inbox). */
  organization: { name: string; workspaceId: string } | null;
  conversation: Conversation;
}

function allowedContexts(accountKey: string): Map<string, HirerThread["organization"]> {
  const allowed = new Map<string, HirerThread["organization"]>([[PERSONAL_CONTEXT_ID, null]]);
  for (const m of memberships(accountKey)) {
    if (m.canRecruit) allowed.set(m.contextId, { name: m.organizationName, workspaceId: m.workspaceId });
  }
  return allowed;
}

export function hirerThreads(accountKey: string): HirerThread[] {
  if (typeof window === "undefined") return [];
  const state = getHireTalentSnapshot(accountKey);
  const out: HirerThread[] = [];
  for (const [contextId, organization] of allowedContexts(accountKey)) {
    for (const conversation of Object.values(scopedData(state, contextId).conversations)) {
      out.push({ contextId, organization, conversation });
    }
  }
  return out;
}

/** Sends as the hirer. Throws an Error with a user-facing message when not allowed. */
export function sendHirerMessage(accountKey: string, contextId: string, key: string, text: string): void {
  if (!allowedContexts(accountKey).has(contextId)) throw new Error("You can no longer send messages in this hiring context.");
  const clean = text.trim();
  if (!clean) throw new Error("Type a message first.");
  if (clean.length > 500) throw new Error("Messages can be up to 500 characters.");
  updateHireTalent(accountKey, (state) => {
    const conv = scopedData(state, contextId).conversations[key];
    if (!conv) throw new Error("This conversation is no longer available.");
    if (conv.readOnly) throw new Error("This conversation is read-only.");
    return withScoped(state, contextId, (d) => ({
      ...d,
      conversations: { ...d.conversations, [key]: { ...conv, messages: [...conv.messages, { from: "me", text: clean, at: new Date().toISOString() }] } },
    }));
  });
}

/** Opens Hire Talent on a tab, in the given personal context when one is named (used by notifications). */
export function openHireTalentTab(accountKey: string, tab: HubTab, contextId?: string): void {
  try {
    updateHireTalent(accountKey, (state) => {
      let next = state.lastTab === tab ? state : { ...state, lastTab: tab };
      if (contextId === PERSONAL_CONTEXT_ID && next.active?.contextId !== PERSONAL_CONTEXT_ID) {
        next = selectContext(accountKey, next, effectiveFacts(accountKey, next), { contextId, mode: "PERSONAL" });
      }
      return next;
    });
  } catch (err) {
    console.warn(errorMessage(err));
  }
}
