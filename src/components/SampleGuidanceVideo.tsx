"use client";

import React, { useEffect, useState } from "react";
import type { VideoEntry } from "@/types/auth";

const GUIDANCE_SLIDES = [
  {
    atSecond: 0,
    badge: "00:00 – 00:45 · INTRODUCTION",
    headline: "Start with who you are & your core role",
    tip: "State your name, current role or qualification, and your primary area of expertise clearly in a well-lit frame.",
  },
  {
    atSecond: 8,
    badge: "00:45 – 02:00 · STRENGTHS & WORK",
    headline: "Highlight 2–3 real achievements or demos",
    tip: "Share measurable results, classroom or project examples, and the tools or methods you use every day.",
  },
  {
    atSecond: 17,
    badge: "02:00 – 03:00 · GOALS & CALL TO ACTION",
    headline: "Share what opportunities you're seeking",
    tip: "Close with the type of team, impact, or role you're excited about next. Keep the primary video under 3 minutes.",
  },
];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function SampleGuidanceVideo({
  variant = "primary",
  title = "Sample AI video",
  subtitle = "Professional introduction example",
  totalSeconds = 25,
  caption = "AI-created example with on-screen guidance.",
  ruleText = "Primary video resume · Maximum 3 minutes · Up to 1080p.",
}: {
  variant?: "primary" | "secondary";
  title?: string;
  subtitle?: string;
  totalSeconds?: number;
  caption?: string;
  ruleText?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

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

  const activeSlide =
    [...GUIDANCE_SLIDES]
      .reverse()
      .find((s) => elapsed >= Math.floor((s.atSecond / 25) * totalSeconds)) ??
    GUIDANCE_SLIDES[0];

  const pct = Math.min(100, Math.round((elapsed / totalSeconds) * 100));

  return (
    <div className="rounded-xl border border-[#dce6e3] bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-[#183638]">{title}</span>
        <span className="rounded-full bg-[#eaf5f1] px-2.5 py-0.5 text-[11px] font-semibold text-[#176b5b]">
          {variant === "primary" ? "3 mins max" : "5 mins max"}
        </span>
      </div>

      {/* Dark Teal Video Frame matching Image 3 */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0e3236] via-[#0c272b] to-[#081a1d] text-white shadow-inner">
        <div className="flex min-h-[195px] flex-col justify-between p-5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[1.6px] text-[#7ce1b9]">
              VISTA LEARNING / VIDEO RESUME
            </div>
            <div className="mt-4 text-xl font-bold tracking-tight text-white">
              {playing ? activeSlide.headline : title}
            </div>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#b4d5d0]">
              {playing ? activeSlide.tip : subtitle}
            </p>
            {playing && (
              <span className="mt-2 inline-block rounded bg-[#176b5b]/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#d1eee4]">
                {activeSlide.badge}
              </span>
            )}
          </div>

          {/* Controls Bar */}
          <div className="mt-5">
            <div
              className="mb-2 h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/20"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(
                  0,
                  Math.min(1, (e.clientX - rect.left) / rect.width)
                );
                setElapsed(Math.round(ratio * totalSeconds));
              }}
            >
              <div
                className="h-full rounded-full bg-[#7ce1b9] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#d1eee4]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? "Pause guidance video" : "Play guidance video"}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#176b5b] text-white transition-colors hover:bg-[#168b72]"
                >
                  {playing ? "❚❚" : "▶"}
                </button>
                <span className="font-mono text-[11px]">
                  {formatTime(elapsed)} / {formatTime(totalSeconds)}
                </span>
              </div>
              <span className="text-[11px] text-[#9ec4be]">
                AI-created example · On-screen guidance
              </span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-xs text-[#657d7b]">{caption}</p>
      <p className="mt-0.5 text-xs font-medium text-[#183638]">{ruleText}</p>
    </div>
  );
}

export function VideoPlayerModal({
  video,
  onClose,
}: {
  video: VideoEntry | null;
  onClose: () => void;
}) {
  if (!video) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102e32]/70 p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#dce6e3] bg-white p-6 text-[#183638] shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold">{video.title}</h3>
            <p className="text-xs text-[#657d7b]">
              {video.description || "Video showcase"} · {video.durationLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#cbdad7] px-3 py-1.5 text-sm font-semibold text-[#183638] hover:border-[#176b5b]"
          >
            ✕
          </button>
        </div>

        {video.url ? (
          <video
            src={video.url}
            controls
            autoPlay
            playsInline
            className="max-h-[60vh] w-full rounded-xl bg-[#0e3236]"
          />
        ) : (
          <SampleGuidanceVideo
            variant={video.durationSeconds <= 180 ? "primary" : "secondary"}
            title={video.title}
            subtitle={
              video.description ||
              "Sample video presentation recorded for JOBSIN-360 portfolio."
            }
            totalSeconds={Math.min(30, Math.max(15, Math.round(video.durationSeconds / 6)))}
            caption="Interactive sample video preview. Upload your own video in Your Profile to replace this."
            ruleText={`Duration: ${video.durationLabel} · Sample preview`}
          />
        )}
      </div>
    </div>
  );
}
