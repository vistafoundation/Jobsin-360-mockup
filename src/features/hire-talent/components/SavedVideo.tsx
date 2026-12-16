"use client";

import { useState } from "react";
import type { TalentCandidate } from "../data/mockCandidates";
import { hasWatchedVideo, TEST_TARIFF } from "../services/creditService";
import { payerAccount } from "../services/htStore";
import type { Hub } from "./hubContext";
import { Dialog } from "./ui";
import { ResumePlayer } from "./VideoResumesTab";

/**
 * Video thumbnail for Saved talent and Recently viewed. Opens the same player as
 * the shorts window, with the same prices (first watch / rewatch).
 */
export function VideoThumb({ hub, candidate, size = "md" }: { hub: Hub; candidate: TalentCandidate; size?: "sm" | "md" }) {
  const [open, setOpen] = useState(false);
  const src = candidate.videoResume?.src;
  if (!src) return null;
  const watched = hasWatchedVideo(payerAccount(hub.api.state, hub.scope.payerId), candidate.id);
  const cost = watched ? TEST_TARIFF.videoResumeRewatch : TEST_TARIFF.videoResumeView;
  const label = `${watched ? "Rewatch" : "Watch"} ${candidate.details.fullName}’s video resume · ${cost} credit${cost === 1 ? "" : "s"}`;
  const box = size === "sm" ? "h-16 w-10" : "h-20 w-12";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
        className={`group relative shrink-0 cursor-pointer overflow-hidden rounded-xl bg-[#0b211f] ${box} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b5b]`}
      >
        {/* First frame as a poster; never plays here. */}
        <video src={`${src}#t=0.5`} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} className="pointer-events-none h-full w-full object-cover opacity-80" />
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-black/25 text-white transition group-hover:bg-black/45">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-white/90 pl-0.5 text-[10px] text-[#103d35]">▶</span>
        </span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[9px] font-bold text-white">
          {cost} cr
        </span>
      </button>
      {open && <VideoResumeDialog hub={hub} candidate={candidate} onClose={() => setOpen(false)} />}
    </>
  );
}

function VideoResumeDialog({ hub, candidate, onClose }: { hub: Hub; candidate: TalentCandidate; onClose: () => void }) {
  // "View full profile" closes this window first so the profile is not stacked on a playing video.
  const scoped: Hub = {
    ...hub,
    openWatchedProfile: (id) => {
      onClose();
      hub.openWatchedProfile(id);
    },
  };
  return (
    <Dialog title={`${candidate.details.fullName} · video resume`} onClose={onClose}>
      <div className="mx-auto aspect-[9/16] h-[min(70svh,36rem)] max-w-full overflow-hidden rounded-3xl">
        <ResumePlayer hub={scoped} candidate={candidate} paused={false} />
      </div>
      <p className="mt-3 text-center text-xs text-[#657d7b]">
        First watch {TEST_TARIFF.videoResumeView} credits · rewatch {TEST_TARIFF.videoResumeRewatch} credit · charged when the video starts
      </p>
    </Dialog>
  );
}
