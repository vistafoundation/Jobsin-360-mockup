"use client";

import { useEffect, useRef, useState } from "react";
import { cityLabel, professionLabel } from "@/features/find-a-job/jobs/data/taxonomy";
import type { TalentCandidate } from "../data/mockCandidates";
import { hasWatchedVideo, TEST_TARIFF } from "../services/creditService";
import { errorMessage } from "../services/errors";
import { payerAccount, withScoped } from "../services/htStore";
import { getCandidateForScope, SAVED_SHORTLIST_ID, startVideoResume, toggleShortlistMember } from "../services/talentService";
import type { Hub } from "./hubContext";
import { btnOutline } from "./ui";

const videoAction = "cursor-pointer rounded-full px-3 py-2.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const glass = "border border-white/35 bg-black/40 text-white hover:bg-white/20";

/** One candidate's video resume with paid start, rewatch pricing and profile access. Also used by Saved talent. */
export function ResumePlayer({ hub, candidate, paused, onDismiss }: {
  hub: Hub;
  candidate: TalentCandidate;
  paused: boolean;
  /** Feed only: "Not interested" skips the candidate. Hidden when omitted. */
  onDismiss?: () => void;
}) {
  const { api, accountKey, scope, data } = hub;
  const media = candidate.videoResume;
  const video = useRef<HTMLVideoElement>(null);
  /** The paid play in progress. Pause / resume inside it is free; a new play is charged again. */
  const playback = useRef<{ id: string; priceRevision: number } | null>(null);
  const [session, setSession] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const saved = data.shortlists[SAVED_SHORTLIST_ID]?.members.some((member) => member.candidateId === candidate.id) ?? false;
  const payer = payerAccount(api.state, scope.payerId);
  const watchedBefore = hasWatchedVideo(payer, candidate.id);
  const cost = watchedBefore ? TEST_TARIFF.videoResumeRewatch : TEST_TARIFF.videoResumeView;
  const blocked = !session && (!api.state.demo.testPricingEnabled || payer.balance < cost);
  const { fullName } = candidate.details;

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    // No autoplay: a video only plays after a paid start. This keeps an already
    // paid play going when the tab or a dialog takes focus and comes back.
    const updatePlayback = () => {
      if (document.hidden || paused || !session) player.pause();
      else if (!player.ended) void player.play().catch(() => {});
    };
    updatePlayback();
    document.addEventListener("visibilitychange", updatePlayback);
    return () => document.removeEventListener("visibilitychange", updatePlayback);
  }, [paused, session]);

  function startOrToggle() {
    const player = video.current;
    if (!player || paused) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    setError(null);
    if (!playback.current) {
      if (blocked) return;
      const next = { id: crypto.getRandomValues(new Uint32Array(4)).join("-"), priceRevision: api.state.demo.priceRevision };
      try {
        let ok = false;
        api.commit((state) => {
          const result = startVideoResume(state, accountKey, scope, candidate, next);
          ok = result.operation.state === "COMPLETED";
          return result.state;
        });
        if (!ok) {
          setError("The charge was reversed and nothing was deducted. Try again.");
          return;
        }
      } catch (err) {
        setError(errorMessage(err));
        return;
      }
      playback.current = next;
      setSession(true);
      hub.notify(watchedBefore ? `${cost} credit deducted · rewatch` : `${cost} credits deducted · added to Recently viewed`);
      if (player.ended || player.currentTime > 0) player.currentTime = 0;
    }
    void player.play().catch(() => setError("The video could not play. Try again."));
  }

  const startLabel = watchedBefore ? `↻ Watch again · ${cost} credit` : `▶ Watch video · ${cost} credits`;

  return (
    <article className="relative isolate h-full w-full overflow-hidden bg-[#0b211f] text-white" aria-label={`${fullName} video resume`}>
      <video
        ref={video}
        src={media?.src}
        aria-label={`Video resume for ${fullName}`}
        className="absolute inset-0 h-full w-full object-cover"
        muted={muted}
        playsInline
        preload="none"
        onPlay={() => {
          if (!playback.current || paused || document.hidden) {
            video.current?.pause();
            return;
          }
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          playback.current = null;
          setSession(false);
        }}
        onTimeUpdate={(event) => {
          const { currentTime, duration } = event.currentTarget;
          if (Number.isFinite(duration) && duration > 0) setProgress(Math.min(1, currentTime / duration));
        }}
        onError={() => setError("This video is unavailable. You can move to the next candidate.")}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black via-transparent to-black/65" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-4 text-xs font-semibold">
        {media?.sample && <span className="rounded-full bg-black/55 px-3 py-1.5">Sample resume</span>}
        <span className="ml-auto rounded-full bg-black/55 px-3 py-1.5">
          {session ? "Paid · playing" : watchedBefore ? `Rewatch · ${cost} credit` : `${cost} credits when it starts`}
        </span>
      </div>

      <div className={`absolute inset-x-3 top-[39%] flex justify-center ${playing ? "pointer-events-none opacity-0 focus-within:pointer-events-auto focus-within:opacity-100" : ""}`}>
        {blocked ? (
          <button type="button" className={`${videoAction} bg-white text-[#103d35]`} onClick={() => hub.goTab("credits")}>
            {api.state.demo.testPricingEnabled ? "Add test credits to watch" : "Enable test credits in Credits"}
          </button>
        ) : (
          <button type="button" className={`${videoAction} bg-white text-[#103d35] shadow-lg`} onClick={startOrToggle}>
            {playing ? "Pause" : session ? "▶ Resume video" : startLabel}
          </button>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black via-black/80 to-transparent px-3 pt-8 pb-3 sm:px-4">
        {error && <p role="alert" className="mb-2 rounded-lg bg-[#552626] px-2.5 py-2 text-xs">{error}</p>}
        <h2 className="text-lg leading-tight font-bold sm:text-xl">{fullName}</h2>
        <p className="mt-1 text-xs text-white/90">{professionLabel(candidate.professionCode)} · {cityLabel(candidate.cityCode)}</p>
        <button
          type="button"
          className={`${videoAction} ${glass} mt-2`}
          title={watchedBefore ? "Open the full profile — included with the video" : "Watch the video to unlock the full profile"}
          onClick={() => {
            if (!watchedBefore) {
              setError(`Start the video (${cost} credits) to unlock ${fullName.split(" ")[0]}’s full profile.`);
              return;
            }
            video.current?.pause();
            hub.openWatchedProfile(candidate.id);
          }}
        >
          {watchedBefore ? "👤 View full profile" : "🔒 View full profile"}
        </button>
        {session && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={`${videoAction} ${glass}`} onClick={startOrToggle} aria-label={playing ? "Pause video" : "Play video"}>
              {playing ? "Ⅱ" : "▶"}
            </button>
            <button type="button" className={`${videoAction} ${glass}`} onClick={() => setMuted(!muted)}>{muted ? "Unmute" : "Mute"}</button>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          {onDismiss && <button type="button" className={`${videoAction} ${glass}`} onClick={onDismiss}>Not interested</button>}
          <button
            type="button"
            aria-pressed={saved}
            className={`${videoAction} ml-auto bg-[#a5efd8] text-[#103d35] hover:bg-[#c3f8e8]`}
            onClick={() => {
              try {
                api.commit((state) => {
                  getCandidateForScope(accountKey, state, scope, candidate.id);
                  return toggleShortlistMember(state, scope, SAVED_SHORTLIST_ID, candidate.id, !saved);
                });
                hub.notify(saved ? "Removed from Saved talent." : "Saved to Saved talent.");
              } catch (err) {
                setError(errorMessage(err));
              }
            }}
          >
            {saved ? "✓ Interested" : "♡ Interested"}
          </button>
        </div>
        <progress className="mt-3 block h-1 w-full accent-[#a5efd8]" aria-label="Video progress" max={1} value={progress} />
      </div>
    </article>
  );
}

export function VideoResumesTab({ hub, candidates, paused }: {
  hub: Hub;
  candidates: TalentCandidate[];
  paused: boolean;
}) {
  const feed = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const activeIndex = Math.min(index, candidates.length - 1);
  const active = candidates[activeIndex];
  const hasCandidates = candidates.length > 0;
  const { api, scope, data } = hub;
  const hasDismissed = Object.keys(data.dismissedVideoResumes).length > 0;

  useEffect(() => {
    const element = feed.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.6), { threshold: 0.6 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasCandidates]);

  function goTo(next: number) {
    const element = feed.current;
    if (element && next >= 0 && next < candidates.length) {
      element.scrollTo({
        top: next * element.clientHeight,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
  }

  function resetDismissed() {
    api.commit((state) => withScoped(state, scope.contextId, (context) => ({ ...context, dismissedVideoResumes: {} })));
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3">
      {active ? (
        <>
          <div
            ref={feed}
            role="region"
            aria-label="Candidate video resumes. Use Up and Down arrow keys to navigate."
            tabIndex={0}
            onScroll={({ currentTarget: { scrollTop, clientHeight } }) => {
              if (clientHeight > 0) setIndex(Math.max(0, Math.round(scrollTop / clientHeight)));
            }}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                goTo(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
              }
            }}
            className="aspect-[9/16] h-[clamp(25rem,70svh,40rem)] max-w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain rounded-3xl border border-[#26453f] bg-[#0b211f] shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b5b] [scrollbar-width:none]"
          >
            {candidates.map((candidate, position) => (
              <div key={candidate.id} className="grid h-full snap-start snap-always place-items-center overflow-hidden">
                {position === activeIndex ? (
                  <ResumePlayer
                    hub={hub}
                    candidate={candidate}
                    paused={paused || !visible}
                    onDismiss={() => {
                      api.commit((state) => withScoped(state, scope.contextId, (context) => ({
                        ...context,
                        dismissedVideoResumes: { ...context.dismissedVideoResumes, [candidate.id]: true },
                      })));
                      if (activeIndex === candidates.length - 1) setIndex(Math.max(0, activeIndex - 1));
                    }}
                  />
                ) : (
                  <span className="px-4 text-center text-lg font-semibold text-white">{candidate.details.fullName}</span>
                )}
              </div>
            ))}
          </div>
          <nav aria-label="Navigate candidate videos" className="flex w-full items-center justify-between gap-2">
            <button type="button" className={btnOutline} disabled={activeIndex === 0} onClick={() => goTo(activeIndex - 1)}>↑ Previous</button>
            <span aria-live="polite" className="text-xs font-medium text-[#3d5856]">{activeIndex + 1} of {candidates.length}</span>
            <button type="button" className={btnOutline} disabled={activeIndex === candidates.length - 1} onClick={() => goTo(activeIndex + 1)}>Next ↓</button>
          </nav>
        </>
      ) : (
        <p className="rounded-xl bg-[#f2f7f5] p-4 text-sm text-[#3d5856]">No video resumes match your search.</p>
      )}
      {hasDismissed && <button type="button" className="cursor-pointer text-xs font-semibold text-[#176b5b] underline" onClick={resetDismissed}>Restore skipped candidates</button>}
    </div>
  );
}
