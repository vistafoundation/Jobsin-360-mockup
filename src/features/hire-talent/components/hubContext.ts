import type { HireTalentApi } from "../hooks/useHireTalent";
import type { AuthorizedScope } from "../services/contextService";
import type { ContextData, HubTab } from "../types";

/** Everything a hub tab needs; passed down explicitly (no global state). */
export interface Hub {
  api: HireTalentApi;
  accountKey: string;
  scope: AuthorizedScope;
  data: ContextData;
  notify: (message: string) => void;
  /** Paid open of a candidate's full profile (1 credit). `sequence` drives Previous / Next in the profile. */
  openCandidate: (candidateId: string, sequence?: string[]) => void;
  /** Free open for a candidate who applied to one of this context's jobs. */
  openApplicantProfile: (candidateId: string) => void;
  /** Free open from the video feed once this payer has paid to watch the candidate's video. */
  openWatchedProfile: (candidateId: string) => void;
  /** Runs `then` once RE-01 readiness for the level is satisfied (prompts inline for missing items). */
  requireReady: (level: "browse" | "engage", then: () => void) => void;
  openVerify: () => void;
  goTab: (tab: HubTab) => void;
  openVacancyWizard: (vacancyId?: string | null) => void;
  openApplicant: (applicationId: string) => void;
  openChat: (key: string) => void;
}
