/** Public API of the Hire Talent feature. Import from "@/features/hire-talent". */
export { HireTalentPage } from "./HireTalentPage";
export type { HireTalentPageProps } from "./HireTalentPage";
export { openRecruitmentCredits, usePersonalRecruitmentCredits } from "./hooks/useHireTalent";
export { hirerThreads, openHireTalentTab, sendHirerMessage } from "./services/inboxPort";
export type { HirerThread } from "./services/inboxPort";
export { syncRecruitmentChats } from "./services/findJobBridge";
export { subscribeHireTalent, getHireTalentSnapshot, isSharedContext } from "./services/htStore";
export { PERSONAL_CONTEXT_ID } from "./services/contextService";
