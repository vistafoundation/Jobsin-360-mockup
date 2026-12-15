"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { formatDuration } from "@/lib/sample-profile";

interface SampleVideoPlayerProps {
  variant?: "guidance" | "primary" | "secondary1" | "secondary2";
  title?: string;
  subtitle?: string;
  totalSeconds?: number;
  compact?: boolean;
  avatarUrl?: string;
  speakerName?: string;
}

const VIDEO_SOURCES: Record<
  "primary" | "secondary1" | "secondary2",
  { src: string; speech: string }
> = {
  primary: {
    src: "/videos/primary-intro.mp4",
    speech:
      "Hi, I am Aarav Menon, a Full Stack Product Engineer and Educator in Bengaluru. Over the past seven years I have built TypeScript and Next.js platforms serving over one hundred twenty thousand learners.",
  },
  secondary1: {
    src: "/videos/teaching-demo.mp4",
    speech:
      "Welcome to this architecture walkthrough. Let's look at how modular React components and real-time state make live online classrooms simple, responsive, and easy for students to follow.",
  },
  secondary2: {
    src: "/videos/case-study.mp4",
    speech:
      "In this product case study, we explore how SkillPulse and DocuCraft organize candidate profiles, structured portfolios, and resume exports while reducing screening turnaround time.",
  },
};

const GUIDANCE_CHAPTERS = [
  {
    at: 0,
    heading: "Sample AI video",
    tip: "Professional introduction example — Step 1: Name, role & background (0:00–0:45)",
  },
  {
    at: 8,
    heading: "Highlight core strengths",
    tip: "Step 2: Share 2–3 key skills, achievements & real impact (0:45–2:00)",
  },
  {
    at: 17,
    heading: "Close with next goals",
    tip: "Step 3: Mention what opportunities or collaborations you seek (2:00–3:00)",
  },
];

/** Picks the clearest available English speech synthesis voice in the browser. */
function pickEnglishVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  return (
    voices.find(
      (v) =>
        /en[-_](IN|GB|US)/i.test(v.lang) &&
        /natural|neural|google|ravi|prabhat|mark|david/i.test(v.name)
    ) ??
    voices.find((v) => /en[-_](IN|GB|US)/i.test(v.lang)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
    voices[0]
  );
}

/** Real MP4 speaking video player for profile video slots with synchronized browser speech. */
function SpeakingVideoPlayer({
  variant,
  compact,
}: {
  variant: "primary" | "secondary1" | "secondary2";
  compact: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { src, speech } = VIDEO_SOURCES[variant];

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => stopSpeech, [stopSpeech]);

  const startSpeech = useCallback(() => {
    const vid = videoRef.current;
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      (vid && (vid.muted || vid.volume === 0))
    ) {
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(speech);
    const voice = pickEnglishVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    utterance.rate = 0.98;
    utterance.volume = vid ? vid.volume : 1;
    synth.speak(utterance);
  }, [speech]);

  const handleVolumeChange = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.muted || vid.volume === 0) {
      stopSpeech();
    } else if (!vid.paused) {
      startSpeech();
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#1a4348] bg-black shadow-sm">
      <video
        ref={videoRef}
        src={src}
        controls
        playsInline
        preload="metadata"
        onPlay={startSpeech}
        onPause={stopSpeech}
        onEnded={stopSpeech}
        onVolumeChange={handleVolumeChange}
        className={`aspect-video w-full bg-black object-cover ${
          compact ? "" : "max-h-[360px]"
        }`}
      />
    </div>
  );
}

export function SampleVideoPlayer({
  variant = "guidance",
  title,
  subtitle,
  totalSeconds = 25,
  compact = false,
}: SampleVideoPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (variant !== "guidance" || !playing) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= totalSeconds) {
          setPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [variant, playing, totalSeconds]);

  if (variant !== "guidance") {
    return <SpeakingVideoPlayer variant={variant} compact={compact} />;
  }

  const currentChapter =
    [...GUIDANCE_CHAPTERS].reverse().find((c) => elapsed >= c.at) ??
    GUIDANCE_CHAPTERS[0];
  const progressPct = Math.min(100, (elapsed / totalSeconds) * 100);

  return (
    <div className="overflow-hidden rounded-xl border border-[#1a4348] bg-[#0a272b] text-white shadow-sm">
      <div
        className={`relative flex flex-col justify-between bg-gradient-to-br from-[#0e353a] via-[#0c292e] to-[#081d20] ${
          compact ? "min-h-[175px] p-4" : "min-h-[235px] p-5"
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#8ec6bc]">
          <span>VISTA LEARNING / VIDEO RESUME</span>
          <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#b4e8dc]">
            {playing ? "PLAYING" : "SAMPLE"}
          </span>
        </div>

        <div className="my-auto py-3">
          <div
            className={`font-semibold tracking-tight text-white ${
              compact ? "text-lg" : "text-2xl"
            }`}
          >
            {title || currentChapter.heading}
          </div>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#cfe7e2] sm:text-sm">
            {subtitle && !playing ? subtitle : currentChapter.tip}
          </p>
        </div>

        <div>
          <div
            className="mb-2.5 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/20"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(
                0,
                Math.min(1, (e.clientX - rect.left) / rect.width)
              );
              setElapsed(Math.round(ratio * totalSeconds));
            }}
            role="progressbar"
            aria-valuenow={elapsed}
            aria-valuemin={0}
            aria-valuemax={totalSeconds}
          >
            <div
              className="h-full rounded-full bg-[#7ce1b9] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-[#d6efea]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-[#176b5b]"
                aria-label={playing ? "Pause sample video" : "Play sample video"}
              >
                {playing ? "❚❚" : "▶"}
              </button>
              <span className="tabular-nums">
                {formatDuration(elapsed)} / {formatDuration(totalSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-[11px] text-[#8eb6af] sm:inline">
                AI-created example · On-screen guidance
              </span>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="cursor-pointer rounded px-1.5 py-0.5 text-xs text-[#cfe7e2] hover:bg-white/10"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function readVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(duration) ? duration : 0);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read video metadata."));
    };
    video.src = url;
  });
}
