"use client";

import React, { useEffect, useState } from "react";
import { formatDuration } from "@/lib/sample-profile";

interface SampleVideoPlayerProps {
  variant?: "guidance" | "primary" | "secondary1" | "secondary2";
  title?: string;
  subtitle?: string;
  totalSeconds?: number;
  compact?: boolean;
}

const GUIDANCE_CHAPTERS: Record<
  NonNullable<SampleVideoPlayerProps["variant"]>,
  { at: number; heading: string; tip: string }[]
> = {
  guidance: [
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
  ],
  primary: [
    {
      at: 0,
      heading: "Get to Know Me",
      tip: "Hi! I'm Aarav Menon — Full Stack Product Engineer & Educator based in Bengaluru.",
    },
    {
      at: 9,
      heading: "Engineering & Teaching",
      tip: "7+ years building TypeScript & Next.js learning platforms for 120K+ learners.",
    },
    {
      at: 18,
      heading: "Let's Build Together",
      tip: "Focused on resilient architectures, mentoring, and clean product experiences.",
    },
  ],
  secondary1: [
    {
      at: 0,
      heading: "Teaching & Architecture Demo",
      tip: "Walkthrough: Designing modular real-time classroom state in React & Next.js.",
    },
    {
      at: 12,
      heading: "Live Code & Mentoring",
      tip: "Breaking down complex distributed concepts into interactive visual steps.",
    },
  ],
  secondary2: [
    {
      at: 0,
      heading: "Product & Portfolio Case Study",
      tip: "How SkillPulse & DocuCraft streamline candidate discovery and ATS resumes.",
    },
    {
      at: 12,
      heading: "Measured Impact",
      tip: "45% faster screening turnaround and seamless light/dark portfolio publishing.",
    },
  ],
};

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
    if (!playing) return;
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
  }, [playing, totalSeconds]);

  const chapters = GUIDANCE_CHAPTERS[variant];
  const currentChapter =
    [...chapters].reverse().find((c) => elapsed >= c.at) ?? chapters[0];
  const progressPct = Math.min(100, (elapsed / totalSeconds) * 100);

  return (
    <div className="overflow-hidden rounded-xl border border-[#1a4348] bg-[#0a272b] text-white shadow-sm">
      <div
        className={`relative flex flex-col justify-between bg-gradient-to-br from-[#0e353a] via-[#0c292e] to-[#081d20] ${
          compact ? "min-h-[175px] p-4" : "min-h-[235px] p-5"
        }`}
      >
        {/* Top Watermark */}
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#8ec6bc]">
          <span>VISTA LEARNING / VIDEO RESUME</span>
          <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#b4e8dc]">
            {playing ? "PLAYING" : "SAMPLE"}
          </span>
        </div>

        {/* Center Guidance Message */}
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

        {/* Interactive Player Controls */}
        <div>
          {/* Seek Bar */}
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
