"use client";

import { StatusVisibilityToggle } from "@/components/StatusVisibilityToggle";
import type { HireTalentApi } from "../hooks/useHireTalent";

/** Account-wide "Hiring" status; shown on every Hire Talent entry screen. */
export function HiringStatusToggle({
  api,
  tone = "dark",
  className,
}: {
  api: HireTalentApi;
  tone?: "dark" | "light";
  className?: string;
}) {
  const status = api.state.hiringStatus;
  return (
    <StatusVisibilityToggle
      label="Hiring"
      tone={tone}
      className={className}
      enabled={status.enabled}
      visibility={status.visibility}
      onChange={(fields) =>
        api.commit((s) => ({
          ...s,
          hiringStatus: { ...s.hiringStatus, ...fields, updatedAt: new Date().toISOString() },
        }))
      }
      hints={{
        public: "Job seekers see a Hiring badge on your profile.",
        private: "Only you and your team can see you're hiring.",
      }}
      offHint="Turn on to show candidates you're actively hiring."
    />
  );
}
