"use client";

import React, { useState } from "react";
import {
  readVideoDurationSeconds,
  SampleVideoPlayer,
} from "@/components/SampleVideoPlayer";
import { formatDuration } from "@/lib/sample-profile";
import type { VideoEntry } from "@/types/profile";

interface VideoUploadModalProps {
  open: boolean;
  slot: "primary" | "secondary1" | "secondary2";
  existingVideo: VideoEntry | null;
  onClose: () => void;
  onSave: (video: VideoEntry) => void;
}

export function VideoUploadModal({
  open,
  slot,
  existingVideo,
  onClose,
  onSave,
}: VideoUploadModalProps) {
  const isPrimary = slot === "primary";
  const maxSeconds = isPrimary ? 180 : 300;
  const maxMinutesLabel = isPrimary ? "3 minutes" : "5 minutes";

  const [title, setTitle] = useState(
    existingVideo?.title ||
      (isPrimary
        ? "Get to Know Me — Video Resume"
        : slot === "secondary1"
        ? "Teaching / Work Demo Video"
        : "Projects & Skills Showcase")
  );
  const [caption, setCaption] = useState(existingVideo?.caption || "");
  const [selectedUrl, setSelectedUrl] = useState<string>(
    existingVideo?.objectUrl || ""
  );
  const [fileName, setFileName] = useState<string>(
    existingVideo?.fileName || ""
  );
  const [durationSeconds, setDurationSeconds] = useState<number>(
    existingVideo?.durationSeconds || (isPrimary ? 156 : 210)
  );
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const duration = await readVideoDurationSeconds(file);
      if (duration > maxSeconds) {
        setError(
          `Uploaded video is ${formatDuration(duration)}. ${
            isPrimary ? "Primary video" : "Secondary videos"
          } must be ${maxMinutesLabel} maximum.`
        );
        return;
      }
      const url = URL.createObjectURL(file);
      setSelectedUrl(url);
      setFileName(file.name);
      setDurationSeconds(Math.max(1, Math.round(duration)));
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    } catch {
      setError("Could not read this video file. Try MP4 or WebM.");
    }
  }

  function handleSave() {
    if (!title.trim()) {
      setError("Please enter a video title.");
      return;
    }
    onSave({
      id: existingVideo?.id || `${slot}-${Date.now()}`,
      slot,
      title: title.trim(),
      caption:
        caption.trim() ||
        (isPrimary
          ? "Primary video introduction"
          : "Secondary showcase video"),
      durationSeconds,
      maxDurationSeconds: maxSeconds,
      isSample: !selectedUrl,
      objectUrl: selectedUrl || undefined,
      fileName: fileName || undefined,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102e32]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="videoModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-[18px] border border-[#dce6e3] bg-white p-6 text-[#183638] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e5eeeb] pb-3">
          <div>
            <h2 id="videoModalTitle" className="text-xl font-bold text-[#183638]">
              {isPrimary
                ? "Upload primary video resume"
                : slot === "secondary1"
                ? "Upload secondary video #1"
                : "Upload secondary video #2"}
            </h2>
            <p className="mt-0.5 text-xs text-[#657d7b]">
              {isPrimary
                ? "1 Primary video allowed · Maximum 3 minutes · Up to 1080p"
                : "Up to 2 Secondary videos allowed · Maximum 5 minutes each · Up to 1080p"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#dce6e3] bg-white px-2.5 py-1 text-sm text-[#183638] hover:bg-[#eef3f2]"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Sample Guidance Video Card (Always shown while uploading - Image 3) */}
        <div className="mt-4 rounded-xl border border-[#dce6e3] bg-[#f8fbfa] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-[#183638]">
              Sample Guidance Video
            </span>
            <span className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-[11px] font-semibold text-[#176b5b]">
              Max {maxMinutesLabel}
            </span>
          </div>

          <SampleVideoPlayer variant="guidance" totalSeconds={25} />

          <div className="mt-2.5 space-y-1 text-xs text-[#4f6866]">
            <p className="font-medium">
              AI-created example with on-screen guidance.
            </p>
            <p>
              {isPrimary
                ? "Primary video resume · Maximum 3 minutes · Up to 1080p."
                : "Secondary showcase video · Maximum 5 minutes · Up to 1080p."}
            </p>
          </div>
        </div>

        {/* Upload Form */}
        <div className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="videoTitleInput"
              className="mb-1 block text-sm font-semibold text-[#183638]"
            >
              Video title
            </label>
            <input
              id="videoTitleInput"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Introduction & Teaching Journey"
              className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="videoCaptionInput"
              className="mb-1 block text-sm font-semibold text-[#183638]"
            >
              Short description (optional)
            </label>
            <input
              id="videoCaptionInput"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Briefly describe what this video covers"
              className="w-full rounded-[9px] border border-[#cbdad7] bg-white px-3 py-2.5 text-sm text-[#183638] focus:border-[#176b5b] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="videoFileInput"
              className="mb-1 block text-sm font-semibold text-[#183638]"
            >
              Select video file (Max {maxMinutesLabel})
            </label>
            <input
              id="videoFileInput"
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              className="w-full cursor-pointer rounded-[9px] border border-dashed border-[#9bbcb4] bg-[#f4f8f7] p-3 text-sm text-[#183638] file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#176b5b] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:border-[#176b5b]"
            />
            {fileName ? (
              <p className="mt-1.5 text-xs font-medium text-[#176b5b]">
                Selected: {fileName} ({formatDuration(durationSeconds)})
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#657d7b]">
                No file chosen yet — saving without a file uses the interactive
                sample demo video.
              </p>
            )}
          </div>

          {selectedUrl && (
            <div className="overflow-hidden rounded-xl border border-[#dce6e3] bg-black">
              <video
                src={selectedUrl}
                controls
                className="max-h-52 w-full object-contain"
              />
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-[#fbeeee] px-3 py-2 text-xs font-medium text-[#a52b2b]">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t border-[#e5eeeb] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-4 py-2.5 text-sm font-medium text-[#183638] hover:border-[#176b5b]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115447]"
          >
            Save video
          </button>
        </div>
      </div>
    </div>
  );
}
