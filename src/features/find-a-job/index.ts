/** Public API of the Find a Job feature. Import from "@/features/find-a-job". */
export { FindAJobPage } from "./FindAJobPage";
export type { FindAJobPageProps } from "./FindAJobPage";
export { useProfessionalProfile } from "./hooks/useProfessionalProfile";
export { ResumeDocument } from "./components/ResumeDocument";
export {
  getProfileSnapshot,
  getStoreVersion,
  listSavedProfiles,
  subscribeProfile,
} from "./services/profileStorage";
export { downloadResumeText, printResumeAsPdf } from "./services/resumeExport";
export { buildResume } from "./services/resumeGenerator";
export { EMPTY_DETAILS, EMPTY_PREFERENCES } from "./services/profileStorage";
export type {
  JobPreferences,
  ProfessionalDetails,
  ProfessionalProfileRecord,
  ProfilePrefill,
  ResumeData,
} from "./types";
