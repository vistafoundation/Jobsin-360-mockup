/** Public API of Notifications (M18 stand-in). Import from "@/features/notifications". */
export { NotificationsView, noticeScope, useRecruitmentNoticeSync } from "./NotificationsView";
export type { NoticeContext, NotificationsViewProps } from "./NotificationsView";
export { syncRecruitmentNotices } from "./services/recruitmentNotices";
