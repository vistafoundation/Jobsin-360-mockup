"use client";

import { useEffect, useRef, useState } from "react";
import type { ProfileData } from "@/types/profile";
import { SampleVideoPlayer } from "@/components/SampleVideoPlayer";
import { formatDuration } from "@/lib/sample-profile";
import {
  COURSE_CATALOG,
  COURSE_POLICY,
  LEARNING_PACKAGES,
  LESSON_DURATION_SECONDS,
  SYLLABUS_OPTIONS,
  getAssessmentPolicy,
  getCourseName,
  getCourseRecord,
  getProfileVideoSlots,
  getVideoProgressPercent,
  isCertificateEligible,
  isEntitled,
  type CourseRecord,
  type MyCoursesStorage,
  type ProfileVideoSlot,
} from "@/lib/courses-data";

export type CourseModalState =
  | { type: "detail"; courseIndex: number }
  | { type: "preview"; courseIndex: number }
  | { type: "access"; courseIndex: number }
  | { type: "packages"; courseIndex: number }
  | { type: "material"; courseIndex: number }
  | { type: "player"; courseIndex: number; lessonIndex: 0 | 1 }
  | { type: "assessment"; courseIndex: number }
  | { type: "certificate"; courseIndex: number }
  | { type: "issued-certificate"; courseIndex: number }
  | { type: "syllabus" }
  | { type: "filters" }
  | { type: "layout" }
  | { type: "live" }
  | { type: "videos" }
  | { type: "proposals" }
  | null;

interface MyCoursesModalsProps {
  modal: CourseModalState;
  storage: MyCoursesStorage;
  profile: ProfileData;
  learnerName: string;
  browsePref: [string, string];
  activeContext: [string, string] | null;
  categoryFilter: string;
  subcategoryFilter: string;
  onClose: () => void;
  onOpenModal: (next: CourseModalState) => void;
  onNotify: (message: string) => void;
  onUpdateStorage: (updater: (prev: MyCoursesStorage) => MyCoursesStorage) => void;
  onUpdateRecord: (
    courseIndex: number,
    pref: [string, string],
    updater: (prev: CourseRecord) => CourseRecord
  ) => void;
  onApplyBrowse: (nextPref: [string, string], saveAsDefault: boolean) => void;
  onApplyFilters: (category: string, subcategory: string) => void;
}

const MODAL_TITLES: Record<NonNullable<CourseModalState>["type"], string> = {
  detail: "Course overview",
  preview: "Course preview",
  access: "Course access",
  packages: "Learning packages",
  material: "Study material",
  player: "Lesson player",
  assessment: "Assessments",
  certificate: "Course certificate",
  "issued-certificate": "Completion certificate",
  syllabus: "Academic preference",
  filters: "Filter professional courses",
  layout: "Customize sections",
  live: "Live class",
  videos: "My Videos",
  proposals: "My Course Contributions",
};

function MetaGrid({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-2 rounded-xl border border-[#e3ece8] bg-[#f8fbfa] p-4 text-sm sm:grid-cols-[minmax(140px,34%)_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-medium text-[#546e69]">{label}</dt>
          <dd className="m-0 text-[#142e32]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function downloadTextBlob(content: string, mimeType: string, filename: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function mergeCoverageSegments(
  existing: Array<[number, number]>,
  start: number,
  end: number
): Array<[number, number]> {
  const next = [...existing, [start, end] as [number, number]].sort(
    (a, b) => a[0] - b[0]
  );
  const merged: Array<[number, number]> = [];
  for (const seg of next) {
    const tail = merged[merged.length - 1];
    if (tail && seg[0] <= tail[1] + 0.05) {
      tail[1] = Math.max(tail[1], seg[1]);
    } else {
      merged.push([...seg]);
    }
  }
  return merged;
}

/** Interactive 12-second lesson player built in React without embedded binary MP4 strings. */
function InteractiveLessonPlayer({
  courseIndex,
  lessonIndex,
  record,
  onBack,
  onNextLesson,
  onToggleOffline,
  onSaveProgress,
  onAddNote,
  onNotify,
}: {
  courseIndex: number;
  lessonIndex: 0 | 1;
  record: CourseRecord;
  onBack: () => void;
  onNextLesson: () => void;
  onToggleOffline: () => void;
  onSaveProgress: (
    position: number,
    segments: Array<[number, number]>,
    autoplay: boolean
  ) => void;
  onAddNote: (timestamp: number, text: string) => void;
  onNotify: (msg: string) => void;
}) {
  const course = COURSE_CATALOG[courseIndex];
  const initialPos = Math.min(
    record.position[lessonIndex] || 0,
    LESSON_DURATION_SECONDS - 0.25
  );
  const [currentTime, setCurrentTime] = useState(initialPos);
  const [playing, setPlaying] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [autoplay, setAutoplay] = useState(Boolean(record.autoplay));
  const [noteInputOpen, setNoteInputOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const coverageRef = useRef<Array<[number, number]>>(
    record.coverage?.[lessonIndex] ?? []
  );
  const autoplayRef = useRef(autoplay);
  autoplayRef.current = autoplay;
  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  useEffect(() => {
    coverageRef.current = record.coverage?.[lessonIndex] ?? [];
    setCurrentTime(
      Math.min(record.position[lessonIndex] || 0, LESSON_DURATION_SECONDS - 0.25)
    );
    setPlaying(true);
  }, [courseIndex, lessonIndex, record.coverage, record.position]);

  useEffect(() => {
    if (!playing) return;
    let lastTick = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const dt = ((now - lastTick) / 1000) * rateRef.current;
      lastTick = now;

      const prev = currentTimeRef.current;
      const next = Math.min(LESSON_DURATION_SECONDS, prev + dt);
      if (rateRef.current <= 1.5 && next > prev) {
        coverageRef.current = mergeCoverageSegments(
          coverageRef.current,
          prev,
          next
        );
      }
      currentTimeRef.current = next;
      setCurrentTime(next);

      if (next >= LESSON_DURATION_SECONDS) {
        setPlaying(false);
        onSaveProgress(0, coverageRef.current, autoplayRef.current);
        if (autoplayRef.current && lessonIndex === 0) {
          onNextLesson();
        }
      } else {
        onSaveProgress(next, coverageRef.current, autoplayRef.current);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [playing, lessonIndex, onNextLesson, onSaveProgress]);

  const seekBy = (delta: number) => {
    const next = Math.max(
      0,
      Math.min(LESSON_DURATION_SECONDS, currentTime + delta)
    );
    currentTimeRef.current = next;
    setCurrentTime(next);
    onSaveProgress(next, coverageRef.current, autoplay);
  };

  const jumpTo = (seconds: number) => {
    const next = Math.max(0, Math.min(LESSON_DURATION_SECONDS, seconds));
    currentTimeRef.current = next;
    setCurrentTime(next);
  };

  const watchedSeconds = record.seconds[lessonIndex].length;
  const lessonQualified = Boolean(record.qualified?.[lessonIndex]);
  const lessonNotes = record.notes.filter((n) => n.j === lessonIndex);

  const handlePip = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else {
        onNotify("Picture in picture unavailable in this browser");
      }
    } catch {
      onNotify("Picture in picture unavailable in this browser");
    }
  };

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#153b40] to-[#28675e] p-5 text-white shadow-inner"
      >
        <div className="flex items-center justify-between text-xs text-[#b8e2d8]">
          <span className="font-semibold uppercase tracking-wider">
            {course.title} · Lesson {lessonIndex + 1}
          </span>
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono">
            {currentTime.toFixed(1)}s / {LESSON_DURATION_SECONDS}s
          </span>
        </div>

        <div className="my-6 flex flex-col items-center justify-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-3xl backdrop-blur-sm">
            {course.icon}
          </div>
          <h3 className="text-lg font-bold text-white">
            {course.lessonTitles[lessonIndex]}
          </h3>
          {captionsOn && (
            <p className="mt-2 max-w-md rounded-lg bg-black/45 px-3 py-1.5 text-sm text-[#eafaf4]">
              {course.lessonNotes[lessonIndex]}
            </p>
          )}
        </div>

        <input
          type="range"
          min={0}
          max={LESSON_DURATION_SECONDS}
          step={0.1}
          value={currentTime}
          aria-label="Lesson playback timeline"
          onChange={(e) => jumpTo(Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-[#7be5be]"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="cursor-pointer rounded-lg bg-[#b5f0d5] px-3.5 py-1.5 text-xs font-bold text-[#103830] hover:brightness-95"
            >
              {playing ? "Pause" : currentTime >= LESSON_DURATION_SECONDS ? "Replay" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => seekBy(-10)}
              className="cursor-pointer rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              −10 s
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              className="cursor-pointer rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              +10 s
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCaptionsOn((c) => !c)}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                captionsOn
                  ? "bg-white text-[#143c32]"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              CC {captionsOn ? "On" : "Off"}
            </button>
            <label className="flex items-center gap-1.5 text-xs text-[#d6efe8]">
              <span>Speed</span>
              <select
                value={String(playbackRate)}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="rounded-md border border-white/25 bg-[#102e32] px-2 py-1 text-xs text-white"
              >
                {["0.75", "1", "1.25", "1.5", "2"].map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePip}
          className="cursor-pointer rounded-lg border border-[#d6e2de] bg-[#eef4f2] px-3 py-2 text-xs font-semibold text-[#183638] hover:bg-[#e1ece8]"
        >
          Picture in picture
        </button>
        <button
          type="button"
          onClick={() => onNotify("No supported casting device available")}
          className="cursor-pointer rounded-lg border border-[#d6e2de] bg-[#eef4f2] px-3 py-2 text-xs font-semibold text-[#183638] hover:bg-[#e1ece8]"
        >
          Cast / AirPlay
        </button>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs font-medium text-[#183638]">
          <input
            type="checkbox"
            checked={autoplay}
            onChange={(e) => {
              const checked = e.target.checked;
              setAutoplay(checked);
              onSaveProgress(currentTime, coverageRef.current, checked);
            }}
            className="h-4 w-4 accent-[#087d68]"
          />
          <span>Play next lesson automatically</span>
        </label>
      </div>

      <div className="rounded-xl border border-[#dce8e2] bg-[#f8fbfa] p-3.5">
        <div className="flex items-center justify-between text-xs font-medium text-[#496863]">
          <span>
            {watchedSeconds} of {LESSON_DURATION_SECONDS} seconds watched ·{" "}
            {lessonQualified ? "Video complete" : "90% required"}
          </span>
          {playbackRate > 1.5 && (
            <span className="text-amber-700">Use ≤1.5x speed for credit</span>
          )}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e2ece9]">
          <div
            className="h-full bg-[#087d68] transition-all"
            style={{
              width: `${Math.min(
                100,
                Math.round((watchedSeconds / LESSON_DURATION_SECONDS) * 100)
              )}%`,
            }}
          />
        </div>
        <p className="mt-2 text-xs text-[#647b77]">
          Sample video · 360p · English on-screen instruction · no alternate audio track.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            onAddNote(currentTime, "Bookmark");
            onNotify(`Bookmarked at ${Math.floor(currentTime)} s`);
          }}
          className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce4ee]"
        >
          Bookmark timestamp
        </button>
        <button
          type="button"
          onClick={() => setNoteInputOpen((open) => !open)}
          className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce4ee]"
        >
          Save timestamp note
        </button>
        <button
          type="button"
          onClick={onToggleOffline}
          className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce4ee]"
        >
          {record.offline ? "Remove offline access" : "Enable offline playback"}
        </button>
      </div>

      {noteInputOpen && (
        <div className="flex gap-2">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder={`Note at ${Math.floor(currentTime)} s...`}
            className="flex-1 rounded-lg border border-[#cad8d3] px-3 py-2 text-sm text-[#142e32]"
          />
          <button
            type="button"
            onClick={() => {
              if (!noteDraft.trim()) return;
              onAddNote(currentTime, noteDraft.trim());
              setNoteDraft("");
              setNoteInputOpen(false);
            }}
            className="cursor-pointer rounded-lg bg-[#087d68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066352]"
          >
            Save
          </button>
        </div>
      )}

      {lessonNotes.length > 0 && (
        <div className="divide-y divide-[#dbe6e3] rounded-xl border border-[#dce8e2] px-3">
          {lessonNotes.map((n, idx) => (
            <div key={`${n.t}-${idx}`} className="flex items-center gap-3 py-2.5 text-sm">
              <button
                type="button"
                onClick={() => jumpTo(n.t)}
                className="cursor-pointer rounded-md bg-[#e6f3ed] px-2.5 py-1 text-xs font-bold text-[#087d68]"
              >
                {Math.floor(n.t)} s
              </button>
              <span className="text-[#142e32]">{n.text}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onBack}
          className="cursor-pointer rounded-lg border border-[#cad8d3] bg-white px-4 py-2 text-sm font-semibold text-[#142e32] hover:bg-[#f2f6f5]"
        >
          Back to course
        </button>
      </div>
    </div>
  );
}

/** Renders a profile video slot synced from ProfileData with playback controls. */
export function ProfileVideoCard({
  item,
  compact = true,
  avatarUrl,
  speakerName,
}: {
  item: ProfileVideoSlot;
  compact?: boolean;
  avatarUrl?: string;
  speakerName?: string;
}) {
  const { label, video } = item;

  if (!video) {
    return (
      <div className="flex flex-col justify-between rounded-[18px] border border-dashed border-[#cfdcd8] bg-white/80 p-4 text-xs text-[#647b77]">
        <div>
          <span className="inline-block rounded-md bg-[#eef4f2] px-2.5 py-1 text-[11px] font-bold text-[#496863]">
            {label}
          </span>
          <p className="mt-2.5 font-medium text-[#142e32]">
            No video added yet
          </p>
          <p className="mt-1">
            Add this video in Update Your Profile to showcase it in My Videos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-[18px] border border-[#dce8e2] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-md bg-[#e6f3ed] px-2.5 py-1 text-[11px] font-bold text-[#087d68]">
          {label}
        </span>
        <div className="flex items-center gap-1.5 text-[11px] text-[#546e69]">
          <span>{formatDuration(video.durationSeconds)}</span>
          <span>·</span>
          <span>{video.isSample ? "Profile sample" : "Uploaded"}</span>
        </div>
      </div>

      {video.objectUrl ? (
        <video
          controls
          playsInline
          src={video.objectUrl}
          className="aspect-video w-full rounded-xl bg-[#0a272b] object-cover"
        />
      ) : (
        <SampleVideoPlayer
          variant={video.slot}
          title={video.title}
          subtitle={video.caption}
          totalSeconds={Math.min(video.durationSeconds || 25, 25)}
          compact={compact}
          avatarUrl={avatarUrl}
          speakerName={speakerName}
        />
      )}

      <div>
        <h3 className="text-sm font-bold text-[#142e32]">{video.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#496863]">
          {video.caption}
        </p>
      </div>
    </div>
  );
}

/** Modal router rendering every My Courses detail, player, assessment, certificate, and customization dialog. */
export function MyCoursesModals({
  modal,
  storage,
  profile,
  learnerName,
  browsePref,
  activeContext,
  categoryFilter,
  subcategoryFilter,
  onClose,
  onOpenModal,
  onNotify,
  onUpdateStorage,
  onUpdateRecord,
  onApplyBrowse,
  onApplyFilters,
}: MyCoursesModalsProps) {
  const studio = storage.myCoursesStudio;
  const effectivePref = activeContext ?? browsePref;

  // Local modal form state
  const [grantOption, setGrantOption] = useState("Free");
  const [validityOption, setValidityOption] = useState("30 days");
  const [packIndex, setPackIndex] = useState(0);
  const [assessType, setAssessType] = useState("Practice");
  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [assignmentDraft, setAssignmentDraft] = useState("");
  const [assessmentStartMs, setAssessmentStartMs] = useState(0);
  const [confirmReattempt, setConfirmReattempt] = useState(false);

  const [verifyInput, setVerifyInput] = useState("");
  const [verifyMessage, setVerifyMessage] = useState("");

  const [syllabusChoice, setSyllabusChoice] = useState(browsePref[0]);
  const [classChoice, setClassChoice] = useState(browsePref[1]);

  const [filterCat, setFilterCat] = useState(categoryFilter);
  const [filterSub, setFilterSub] = useState(subcategoryFilter);

  const [propTitle, setPropTitle] = useState("");
  const [propOut, setPropOut] = useState("");
  const [propFile, setPropFile] = useState("");

  const [videoTitle, setVideoTitle] = useState("");
  const [videoFile, setVideoFile] = useState("");

  const [dragSection, setDragSection] = useState<string | null>(null);
  const lessonsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!modal) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [modal, onClose]);

  useEffect(() => {
    if (!modal) return;
    if (modal.type === "access") {
      setGrantOption(
        modal.courseIndex < 3 ? "Free" : "Individual purchase"
      );
      setValidityOption("30 days");
    } else if (modal.type === "assessment") {
      setAssessType(modal.courseIndex < 2 ? "Practice" : "Module");
      setSelectedAnswer("");
      setConfirmReattempt(false);
      setAssessmentStartMs(Date.now());
      const rec = getCourseRecord(storage, modal.courseIndex, effectivePref);
      setAssignmentDraft(rec.project);
    } else if (modal.type === "syllabus") {
      setSyllabusChoice(browsePref[0]);
      setClassChoice(browsePref[1]);
    } else if (modal.type === "filters") {
      setFilterCat(categoryFilter);
      setFilterSub(subcategoryFilter);
    } else if (modal.type === "issued-certificate") {
      setVerifyInput("");
      setVerifyMessage("");
    }
  }, [
    modal,
    browsePref,
    categoryFilter,
    subcategoryFilter,
    effectivePref,
    storage,
  ]);

  if (!modal) return null;

  const courseIdx = "courseIndex" in modal ? modal.courseIndex : 0;
  const course = COURSE_CATALOG[courseIdx];
  const record = getCourseRecord(storage, courseIdx, effectivePref);
  const courseDisplayName = getCourseName(courseIdx, effectivePref);

  const heading =
    modal.type === "detail"
      ? courseDisplayName
      : modal.type === "player"
        ? course.lessonTitles[modal.lessonIndex]
        : MODAL_TITLES[modal.type];

  const guardAccess = (idx: number): boolean => {
    const rec = getCourseRecord(storage, idx, effectivePref);
    if (isEntitled(rec)) return true;
    onOpenModal({ type: "access", courseIndex: idx });
    return false;
  };

  const openProtectedPlayer = (idx: number, lessonIndex: 0 | 1) => {
    if (!guardAccess(idx)) return;
    const rec = getCourseRecord(storage, idx, effectivePref);
    if (typeof navigator !== "undefined" && !navigator.onLine && !rec.offline) {
      onNotify("Enable offline playback while online first");
      return;
    }
    onUpdateRecord(idx, effectivePref, (prev) => ({
      ...prev,
      lastLesson: lessonIndex,
    }));
    onOpenModal({ type: "player", courseIndex: idx, lessonIndex });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#102437]/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-[680px] overflow-y-auto rounded-[20px] bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#e5eeeb] pb-3">
          <h2 className="text-xl font-bold tracking-tight text-[#142e32]">
            {heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg bg-[#e9edf4] px-3 py-1.5 text-sm font-semibold text-[#182840] hover:bg-[#dce3ed]"
          >
            ✕
          </button>
        </div>

        {/* 1. Course Detail */}
        {modal.type === "detail" && (
          <div className="space-y-4">
            <div className="flex h-48 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#153b40] to-[#28675e] text-white">
              <button
                type="button"
                onClick={() => onOpenModal({ type: "preview", courseIndex: courseIdx })}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-white text-xl text-[#143c32] shadow-md transition hover:scale-105"
                aria-label="Play lesson preview"
              >
                ▶
              </button>
              <p className="mt-2 text-sm text-[#d6efe8]">Lesson preview</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  lessonsRef.current?.scrollIntoView({ behavior: "smooth" })
                }
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Lessons
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!guardAccess(courseIdx)) return;
                  onUpdateRecord(courseIdx, effectivePref, (p) => ({
                    ...p,
                    material: true,
                  }));
                  onOpenModal({ type: "material", courseIndex: courseIdx });
                }}
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Study material
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!guardAccess(courseIdx)) return;
                  onOpenModal({ type: "assessment", courseIndex: courseIdx });
                }}
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Assessment
              </button>
            </div>

            <div>
              <button
                type="button"
                onClick={() =>
                  openProtectedPlayer(courseIdx, record.lastLesson ?? 0)
                }
                className="cursor-pointer rounded-xl bg-[#087d68] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066553]"
              >
                Start lesson
              </button>
            </div>

            <p className="text-sm text-[#496863]">
              {(courseIdx < 2
                ? effectivePref.join(" / ")
                : `${course.category} / ${course.subcategory}`) +
                ` / ${course.topic}`}
            </p>

            <MetaGrid
              rows={[
                ["Instructor / issuer", `${course.instructor} / Vista Learning`],
                [
                  "Objectives",
                  `${course.lessonTitles[0]} and ${course.lessonTitles[1].toLowerCase()}`,
                ],
                ["Outcome", course.lessonNotes[1]],
                ...(courseIdx >= 2
                  ? [["Related career area", course.subcategory] as [string, string]]
                  : []),
                ["Audience", course.audience],
                [
                  "Language",
                  courseIdx < 2 && effectivePref[0].includes("Kannada")
                    ? "Kannada medium · English preview"
                    : "English",
                ],
                ["Difficulty", "Beginner"],
                ["Prerequisites", course.prerequisites],
                ["Duration", "Two 12-second sample lessons"],
                ["Learning materials", "Revision notes and worked examples"],
                [
                  "Assessment",
                  courseIdx < 2
                    ? "Practice, chapter and subject tests"
                    : "Module, course and certification tests; practical assignment",
                ],
                [
                  "Validity",
                  record.access
                    ? record.until
                      ? new Date(record.until).toLocaleDateString()
                      : "Lifetime"
                    : "30 days with individual purchase",
                ],
                [
                  "Course price",
                  courseIdx < 3 ? "Free" : "₹299 individual purchase",
                ],
                [
                  "Assessment / certificate",
                  "Practice included · certificate PDF ₹49 for paid courses",
                ],
                [
                  "Placement assistance",
                  courseIdx < 2
                    ? "Not applicable"
                    : "Career guidance available. Employment is not guaranteed.",
                ],
              ]}
            />

            <div
              ref={lessonsRef}
              className="rounded-2xl border border-[#dce8e2] bg-white p-4"
            >
              <h3 className="mb-2 text-base font-bold text-[#142e32]">
                {(courseIdx < 2 ? "Chapter" : "Module")} 1 · {course.topic}
              </h3>
              <div className="divide-y divide-[#e4ece9]">
                {([0, 1] as const).map((lessonIdx) => (
                  <div key={lessonIdx} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => openProtectedPlayer(courseIdx, lessonIdx)}
                      className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
                    >
                      {lessonIdx + 1}. {course.lessonTitles[lessonIdx]}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!guardAccess(courseIdx)) return;
                  onUpdateRecord(courseIdx, effectivePref, (p) => ({
                    ...p,
                    material: true,
                  }));
                  onOpenModal({ type: "material", courseIndex: courseIdx });
                }}
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Study material
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!guardAccess(courseIdx)) return;
                  onOpenModal({ type: "assessment", courseIndex: courseIdx });
                }}
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Assessments
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "certificate", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Certificate
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "access", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
              >
                Course access
              </button>
            </div>
          </div>
        )}

        {/* 2. Lesson Preview */}
        {modal.type === "preview" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#153b40] to-[#28675e] p-6 text-center text-white">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-3xl">
                {course.icon}
              </div>
              <h3 className="text-lg font-bold">{course.lessonTitles[0]}</h3>
              <p className="mt-2 text-sm text-[#d6efe8]">
                {course.lessonNotes[0]}
              </p>
              <p className="mt-3 text-xs text-[#a9d5ca]">
                12-second interactive sample preview
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openProtectedPlayer(courseIdx, 0)}
                className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
              >
                Start full lesson
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "detail", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
              >
                Back to course
              </button>
            </div>
          </div>
        )}

        {/* 3. Interactive Lesson Player */}
        {modal.type === "player" && (
          <InteractiveLessonPlayer
            courseIndex={modal.courseIndex}
            lessonIndex={modal.lessonIndex}
            record={record}
            onBack={() =>
              onOpenModal({ type: "detail", courseIndex: modal.courseIndex })
            }
            onNextLesson={() =>
              onOpenModal({
                type: "player",
                courseIndex: modal.courseIndex,
                lessonIndex: 1,
              })
            }
            onToggleOffline={() => {
              const nextOffline = !record.offline;
              onUpdateRecord(modal.courseIndex, effectivePref, (prev) => ({
                ...prev,
                offline: nextOffline,
              }));
              onNotify(
                nextOffline
                  ? "Offline preview enabled on this device until access expires"
                  : "Offline preview removed"
              );
            }}
            onSaveProgress={(position, segments, nextAutoplay) => {
              const watchedSec = segments.reduce(
                (acc, [s, e]) => acc + (e - s),
                0
              );
              const count = Math.min(
                LESSON_DURATION_SECONDS,
                Math.floor(watchedSec + 0.05)
              );
              const secondsArr = Array.from({ length: count }, (_, idx) => idx);
              const isQual = watchedSec >= LESSON_DURATION_SECONDS * 0.9;

              onUpdateRecord(modal.courseIndex, effectivePref, (prev) => {
                const nextSeconds: [number[], number[]] = [
                  [...prev.seconds[0]],
                  [...prev.seconds[1]],
                ];
                nextSeconds[modal.lessonIndex] = secondsArr;
                const nextCov: [Array<[number, number]>, Array<[number, number]>] = [
                  [...(prev.coverage?.[0] ?? [])],
                  [...(prev.coverage?.[1] ?? [])],
                ];
                nextCov[modal.lessonIndex] = segments;
                const nextQual: [boolean, boolean] = [
                  Boolean(prev.qualified?.[0]),
                  Boolean(prev.qualified?.[1]),
                ];
                nextQual[modal.lessonIndex] = isQual;
                const nextPos: [number, number] = [...prev.position];
                nextPos[modal.lessonIndex] = position;
                return {
                  ...prev,
                  seconds: nextSeconds,
                  coverage: nextCov,
                  qualified: nextQual,
                  position: nextPos,
                  autoplay: nextAutoplay,
                };
              });
            }}
            onAddNote={(t, text) => {
              onUpdateRecord(modal.courseIndex, effectivePref, (prev) => ({
                ...prev,
                notes: [...prev.notes, { j: modal.lessonIndex, t, text }],
              }));
            }}
            onNotify={onNotify}
          />
        )}

        {/* 4. Course Access */}
        {modal.type === "access" && (
          <div className="space-y-4">
            <MetaGrid
              rows={[
                ["Course", courseDisplayName],
                [
                  "Access",
                  isEntitled(record)
                    ? record.access
                    : record.access
                      ? "Expired"
                      : "Not enrolled",
                ],
                [
                  "Learning history",
                  `${getVideoProgressPercent(record)}% watched · ${record.attempts.length} attempts`,
                ],
              ]}
            />

            {isEntitled(record) ? (
              <p className="text-sm text-[#183638]">
                Access is active. Course content is available.
              </p>
            ) : (
              <div className="space-y-3 rounded-xl border border-[#dce8e2] p-4">
                <label className="grid gap-1 text-sm font-medium text-[#183638]">
                  <span>Access option</span>
                  <select
                    value={grantOption}
                    onChange={(e) => setGrantOption(e.target.value)}
                    className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
                  >
                    {(courseIdx < 3
                      ? ["Free"]
                      : [
                          "Individual purchase",
                          "Subscription",
                          "Bundle",
                          "Institution",
                          "Sponsored",
                          "Promotional",
                          "Admin entitlement",
                        ]
                    ).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-sm font-medium text-[#183638]">
                  <span>Validity</span>
                  <select
                    value={validityOption}
                    onChange={(e) => setValidityOption(e.target.value)}
                    className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
                  >
                    {["30 days", "90 days", "Lifetime"].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <p className="text-xs text-[#647b77]">
                  Simulated entitlement. No payment will be taken.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    const days = parseInt(validityOption, 10);
                    const until = Number.isFinite(days)
                      ? Date.now() + days * 86_400_000
                      : 0;
                    onUpdateRecord(courseIdx, effectivePref, (prev) => ({
                      ...prev,
                      access: grantOption,
                      until,
                    }));
                    onOpenModal({ type: "detail", courseIndex: courseIdx });
                  }}
                  className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
                >
                  Activate course access
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "packages", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
              >
                Compare learning packages
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "detail", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-xl border border-[#cad8d3] bg-white px-4 py-2 text-sm font-semibold text-[#183638]"
              >
                Back to course
              </button>
            </div>
          </div>
        )}

        {/* 5. Learning Packages */}
        {modal.type === "packages" && (
          <div className="space-y-4">
            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Package</span>
              <select
                value={String(packIndex)}
                onChange={(e) => setPackIndex(Number(e.target.value))}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              >
                {LEARNING_PACKAGES.map((pkg, idx) => (
                  <option key={pkg.name} value={idx}>
                    {pkg.label}
                  </option>
                ))}
              </select>
            </label>

            {(() => {
              const selectedPkg = LEARNING_PACKAGES[packIndex];
              const credit = Math.min(
                selectedPkg.price,
                studio.packageSpend ?? 0
              );
              const due = Math.max(0, selectedPkg.price - credit);
              return (
                <p className="rounded-xl bg-[#f0f5f8] p-3 text-sm text-[#183638]">
                  Sample price ₹{selectedPkg.price} · upgrade credit ₹{credit}{" "}
                  · amount due ₹{due}
                </p>
              );
            })()}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const pkg = LEARNING_PACKAGES[packIndex];
                  const until = Date.now() + 30 * 86_400_000;
                  onUpdateStorage((prev) => {
                    const nextRecords = { ...prev.myCoursesStudio.records };
                    const grantCourse = (idx: number, prefCtx: [string, string]) => {
                      const key =
                        idx < 2 ? `${idx}|${prefCtx.join("|")}` : String(idx);
                      const existing =
                        nextRecords[key] ??
                        getCourseRecord(prev, idx, prefCtx);
                      if (isEntitled(existing)) return;
                      nextRecords[key] = {
                        ...existing,
                        access: pkg.name,
                        until,
                      };
                    };

                    if (packIndex === 0) {
                      grantCourse(courseIdx, effectivePref);
                    } else {
                      const classes =
                        packIndex >= 2 ? ["8", "9", "10"] : [effectivePref[1]];
                      for (const cls of classes) {
                        grantCourse(0, [effectivePref[0], cls]);
                        grantCourse(1, [effectivePref[0], cls]);
                      }
                      if (packIndex === 3) {
                        COURSE_CATALOG.slice(2).forEach((_, ix) => {
                          grantCourse(ix + 2, effectivePref);
                        });
                      }
                    }

                    return {
                      ...prev,
                      myCoursesStudio: {
                        ...prev.myCoursesStudio,
                        records: nextRecords,
                        packageSpend: Math.max(
                          prev.myCoursesStudio.packageSpend ?? 0,
                          pkg.price
                        ),
                      },
                    };
                  });
                  onNotify("Sample package activated");
                  onOpenModal({ type: "detail", courseIndex: courseIdx });
                }}
                className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
              >
                Activate sample package
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "access", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
              >
                Back
              </button>
            </div>
          </div>
        )}

        {/* 6. Study Material */}
        {modal.type === "material" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#dce8e2] bg-[#f8fbfa] p-4">
              <h3 className="text-base font-bold text-[#142e32]">
                {course.topic}
              </h3>
              <p className="mt-2 text-sm text-[#183638]">
                {course.lessonNotes[0]}
              </p>
              <p className="mt-1.5 text-sm text-[#183638]">
                {course.lessonNotes[1]}
              </p>
              <p className="mt-3 text-xs text-[#647b77]">
                Material viewed separately from video completion.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {courseIdx < 3 ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextBlob(
                        course.lessonNotes.join("\n"),
                        "text/plain",
                        "study-notes.txt"
                      )
                    }
                    className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
                  >
                    Download notes
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
                  >
                    Print notes
                  </button>
                </>
              ) : (
                <span className="text-sm text-[#546e69]">
                  View only under this course licence.
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "detail", courseIndex: courseIdx })
                }
                className="ml-auto cursor-pointer rounded-xl border border-[#cad8d3] bg-white px-4 py-2 text-sm font-semibold text-[#183638]"
              >
                Back to course
              </button>
            </div>
          </div>
        )}

        {/* 7. Assessments */}
        {modal.type === "assessment" && (
          <div className="space-y-4">
            <p className="text-sm text-[#496863]">
              Practice is free and repeatable. This sample uses untimed attempts
              with immediate review. The professional course test requires a
              correct answer.
            </p>

            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Assessment type</span>
              <select
                value={assessType}
                onChange={(e) => {
                  setAssessType(e.target.value);
                  setConfirmReattempt(false);
                  setAssessmentStartMs(Date.now());
                }}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              >
                {(courseIdx < 2
                  ? ["Practice", "Chapter", "Subject"]
                  : ["Module", "Course", "Certification"]
                ).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            {(() => {
              const policy = getAssessmentPolicy(courseIdx, assessType);
              return (
                <p className="text-xs text-[#546e69]">
                  {policy.durationSeconds
                    ? "Certification test · 2 minutes · pass 1/1 · up to 3 attempts · 1-minute wait · ₹29 per reattempt (simulated)."
                    : "Untimed · unlimited free attempts · immediate review."}
                </p>
              );
            })()}

            <div className="space-y-2 rounded-xl border border-[#dce8e2] p-4">
              <p className="text-sm font-semibold text-[#142e32]">
                Select the statement taught in this module.
              </p>
              {[
                { text: course.lessonNotes[0], value: "0" },
                { text: "Skip the example and assume the result.", value: "1" },
              ]
                .sort((a, b) =>
                  record.attempts.length % 2
                    ? Number(b.value) - Number(a.value)
                    : Number(a.value) - Number(b.value)
                )
                .map((opt) => (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-start gap-2.5 text-sm text-[#183638]"
                  >
                    <input
                      type="radio"
                      name="mcAnswer"
                      value={opt.value}
                      checked={selectedAnswer === opt.value}
                      onChange={(e) => setSelectedAnswer(e.target.value)}
                      className="mt-1 accent-[#087d68]"
                    />
                    <span>{opt.text}</span>
                  </label>
                ))}
            </div>

            {confirmReattempt && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <span>Confirm simulated reattempt charge of ₹29?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReattempt(false);
                      onUpdateRecord(courseIdx, effectivePref, (prev) => ({
                        ...prev,
                        attempts: [
                          {
                            at: Date.now(),
                            type: assessType,
                            version: COURSE_POLICY.catalogVersion,
                            score: selectedAnswer === "0" ? 1 : 0,
                            date: new Date().toLocaleString(),
                          },
                          ...prev.attempts,
                        ],
                      }));
                      setSelectedAnswer("");
                    }}
                    className="cursor-pointer rounded-lg bg-[#087d68] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Confirm & submit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReattempt(false)}
                    className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#183638]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const policy = getAssessmentPolicy(courseIdx, assessType);
                const past = record.attempts.filter(
                  (a) => a.type === assessType
                );
                if (past.length >= policy.limit) {
                  onNotify("Attempt limit reached");
                  return;
                }
                if (
                  past.length > 0 &&
                  Date.now() - past[0].at < policy.waitMs
                ) {
                  onNotify("Wait one minute before retrying");
                  return;
                }
                if (
                  policy.durationSeconds &&
                  Date.now() - assessmentStartMs > policy.durationSeconds * 1000
                ) {
                  onNotify("Time expired. Reopen the assessment to start again");
                  return;
                }
                if (!selectedAnswer) {
                  onNotify("Select an answer");
                  return;
                }
                if (past.length > 0 && policy.fee > 0) {
                  setConfirmReattempt(true);
                  return;
                }
                onUpdateRecord(courseIdx, effectivePref, (prev) => ({
                  ...prev,
                  attempts: [
                    {
                      at: Date.now(),
                      type: assessType,
                      version: COURSE_POLICY.catalogVersion,
                      score: selectedAnswer === "0" ? 1 : 0,
                      date: new Date().toLocaleString(),
                    },
                    ...prev.attempts,
                  ],
                }));
                setSelectedAnswer("");
              }}
              className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
            >
              Submit attempt
            </button>

            <div>
              <h3 className="mb-2 text-sm font-bold text-[#142e32]">
                Attempt history
              </h3>
              {record.attempts.length === 0 ? (
                <p className="text-xs text-[#647b77]">No attempts recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {record.attempts.map((a, idx) => (
                    <div
                      key={`${a.at}-${idx}`}
                      className="rounded-lg border border-[#e3ece8] bg-[#f8fbfa] p-2.5 text-xs text-[#183638]"
                    >
                      <div className="font-semibold">
                        {a.type} · {a.score}/1 · {a.date}
                      </div>
                      <div className="mt-1 text-[#546e69]">
                        Review: {course.lessonNotes[0]}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {courseIdx >= 2 && (
              <div className="space-y-2 border-t border-[#e3ece8] pt-3">
                <label className="grid gap-1 text-sm font-medium text-[#183638]">
                  <span>Practical assignment</span>
                  <textarea
                    rows={3}
                    value={assignmentDraft}
                    onChange={(e) => setAssignmentDraft(e.target.value)}
                    placeholder="Describe how you applied this lesson"
                    className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!assignmentDraft.trim()) {
                        onNotify("Enter your assignment");
                        return;
                      }
                      onUpdateRecord(courseIdx, effectivePref, (prev) => ({
                        ...prev,
                        project: assignmentDraft.trim(),
                      }));
                      onNotify("Assignment submitted for review");
                    }}
                    className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840]"
                  >
                    Submit for manual review
                  </button>
                  {record.project && (
                    <span className="text-xs font-medium text-[#087d68]">
                      Assignment submitted · awaiting evaluation
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  onOpenModal({ type: "detail", courseIndex: courseIdx })
                }
                className="cursor-pointer rounded-xl border border-[#cad8d3] bg-white px-4 py-2 text-sm font-semibold text-[#183638]"
              >
                Back to course
              </button>
            </div>
          </div>
        )}

        {/* 8. Course Certificate Eligibility */}
        {modal.type === "certificate" && (
          <div className="space-y-4">
            {(() => {
              const eligible = isCertificateEligible(courseIdx, record);
              return (
                <>
                  <MetaGrid
                    rows={[
                      ["Type", "Completion certificate"],
                      ["Issuer", "Vista Learning"],
                      ["Expiry", "No expiry"],
                      [
                        "Completion rule",
                        courseIdx < 2
                          ? "Watch both official videos and attempt the chapter assessment."
                          : "Watch both lessons and pass the course assessment.",
                      ],
                      [
                        "Other certificate types",
                        "Competency requires assessed proficiency. Partner certificates require the named partner’s approval.",
                      ],
                      ["Status", eligible ? "Eligible" : "In progress"],
                    ]}
                  />
                  <div className="flex flex-wrap gap-2">
                    {eligible && (
                      <button
                        type="button"
                        onClick={() => {
                          const existingCert = record.cert;
                          const newCertId =
                            existingCert ||
                            `VL-${Math.random()
                              .toString(36)
                              .slice(2, 10)
                              .toUpperCase()}`;
                          onUpdateRecord(courseIdx, effectivePref, (prev) => ({
                            ...prev,
                            cert: newCertId,
                            courseName: courseDisplayName,
                          }));
                          onOpenModal({
                            type: "issued-certificate",
                            courseIndex: courseIdx,
                          });
                        }}
                        className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
                      >
                        {record.cert
                          ? "Open certificate"
                          : courseIdx < 3
                            ? "Issue certificate"
                            : "Issue certificate · ₹49 simulated"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModal({ type: "detail", courseIndex: courseIdx })
                      }
                      className="cursor-pointer rounded-xl border border-[#cad8d3] bg-white px-4 py-2 text-sm font-semibold text-[#183638]"
                    >
                      Back to course
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* 9. Issued Certificate */}
        {modal.type === "issued-certificate" && (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-[#087d68]/30 bg-gradient-to-br from-[#f8fcfa] to-[#edf7f3] p-6 text-center">
              <div className="text-xs font-extrabold uppercase tracking-widest text-[#087d68]">
                Vista Learning · Certificate of Completion
              </div>
              <h3 className="mt-2 text-2xl font-bold text-[#142e32]">
                {learnerName || "Individual learner"}
              </h3>
              <p className="mt-1 text-sm font-semibold text-[#2d5852]">
                {courseDisplayName}
              </p>
              <p className="mt-3 text-xs text-[#546e69]">
                Certificate ID: <b>{record.cert || "Not issued"}</b> · Signed by{" "}
                {course.instructor} · No expiry
              </p>
            </div>

            <MetaGrid
              rows={[
                ["Course", courseDisplayName],
                ["Learner", learnerName || "Individual learner"],
                ["Certificate ID", String(record.cert || "")],
                ["Issuer", "Vista Learning"],
                ["Signed by", course.instructor],
                ["Expiry", "No expiry"],
              ]}
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!record.cert) return;
                  const summary = [
                    "VISTA LEARNING - CERTIFICATE OF COMPLETION",
                    `Learner: ${learnerName || "Individual learner"}`,
                    `Course: ${courseDisplayName}`,
                    `Certificate ID: ${record.cert}`,
                    `Signed by: ${course.instructor}`,
                    "Expiry: No expiry",
                  ].join("\n");
                  downloadTextBlob(summary, "text/plain", `${record.cert}.txt`);
                }}
                className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
              >
                Download certificate
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
              >
                Print certificate
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateRecord(courseIdx, effectivePref, (prev) => ({
                    ...prev,
                    linked: !prev.linked,
                  }))
                }
                className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
              >
                {record.linked
                  ? "Remove from profile"
                  : "Associate with my profile"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#e3ece8] pt-3">
              <input
                type="text"
                value={verifyInput}
                onChange={(e) => setVerifyInput(e.target.value)}
                placeholder="Enter certificate ID to verify..."
                className="flex-1 rounded-lg border border-[#cad8d3] px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (!verifyInput.trim()) return;
                  setVerifyMessage(
                    verifyInput.trim() === record.cert
                      ? "Verified in this mockup"
                      : "Unknown certificate ID"
                  );
                }}
                className="cursor-pointer rounded-lg bg-[#172c42] px-4 py-2 text-xs font-semibold text-white"
              >
                Verify certificate ID
              </button>
              {verifyMessage && (
                <span className="w-full text-xs font-semibold text-[#087d68]">
                  {verifyMessage}
                </span>
              )}
            </div>
          </div>
        )}

        {/* 10. Academic Preference Picker */}
        {modal.type === "syllabus" && (
          <div className="space-y-4">
            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Syllabus and medium</span>
              <select
                value={syllabusChoice}
                onChange={(e) => setSyllabusChoice(e.target.value)}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              >
                {SYLLABUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Class</span>
              <select
                value={classChoice}
                onChange={(e) => setClassChoice(e.target.value)}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              >
                {Array.from(
                  { length: COURSE_POLICY.maxClass },
                  (_, idx) => String(idx + 1)
                ).map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onApplyBrowse([syllabusChoice, classChoice], false);
                  onClose();
                }}
                className="cursor-pointer rounded-xl border border-[#dce8e2] bg-white px-4 py-2 text-sm font-semibold text-[#183638]"
              >
                Browse
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyBrowse([syllabusChoice, classChoice], true);
                  onClose();
                }}
                className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
              >
                Save preference
              </button>
            </div>
          </div>
        )}

        {/* 11. Filter Professional Courses */}
        {modal.type === "filters" && (
          <div className="space-y-4">
            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Category</span>
              <select
                value={filterCat}
                onChange={(e) => {
                  setFilterCat(e.target.value);
                  setFilterSub("All");
                }}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              >
                {[
                  "All",
                  ...Array.from(
                    new Set(COURSE_CATALOG.slice(2).map((c) => c.category))
                  ),
                ].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Subcategory</span>
              <select
                value={filterSub}
                onChange={(e) => setFilterSub(e.target.value)}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              >
                {[
                  "All",
                  ...COURSE_CATALOG.slice(2)
                    .filter(
                      (c) => filterCat === "All" || c.category === filterCat
                    )
                    .map((c) => c.subcategory),
                ].map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => {
                onApplyFilters(filterCat, filterSub);
                onClose();
              }}
              className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
            >
              Apply filters
            </button>
          </div>
        )}

        {/* 12. Customize Sections */}
        {modal.type === "layout" && (
          <div className="space-y-4">
            <p className="text-sm text-[#546e69]">
              Drag a section to change its position. With the handle focused,
              use the up and down arrow keys.
            </p>
            <div className="divide-y divide-[#e3ece8] rounded-xl border border-[#dce8e2] px-3">
              {studio.order.map((secName, index) => {
                const isHidden = studio.hidden.includes(secName);
                return (
                  <div
                    key={secName}
                    draggable
                    onDragStart={() => setDragSection(secName)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (!dragSection || dragSection === secName) return;
                      onUpdateStorage((prev) => {
                        const filtered = prev.myCoursesStudio.order.filter(
                          (item) => item !== dragSection
                        );
                        const at = filtered.indexOf(secName);
                        if (at < 0) return prev;
                        filtered.splice(at, 0, dragSection);
                        return {
                          ...prev,
                          myCoursesStudio: {
                            ...prev.myCoursesStudio,
                            order: filtered,
                          },
                        };
                      });
                      setDragSection(null);
                    }}
                    className={`flex items-center gap-3 py-2.5 ${
                      dragSection === secName ? "opacity-50" : ""
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`Move ${secName}`}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") {
                          return;
                        }
                        e.preventDefault();
                        const delta = e.key === "ArrowDown" ? 1 : -1;
                        const targetIdx = index + delta;
                        if (targetIdx < 0 || targetIdx >= studio.order.length) {
                          return;
                        }
                        onUpdateStorage((prev) => {
                          const nextOrder = [...prev.myCoursesStudio.order];
                          [nextOrder[index], nextOrder[targetIdx]] = [
                            nextOrder[targetIdx],
                            nextOrder[index],
                          ];
                          return {
                            ...prev,
                            myCoursesStudio: {
                              ...prev.myCoursesStudio,
                              order: nextOrder,
                            },
                          };
                        });
                      }}
                      className="cursor-grab rounded px-2 py-1 text-lg leading-none text-[#546e69] hover:bg-[#eef4f2]"
                    >
                      ⠿
                    </button>
                    <span className="flex-1 text-sm font-medium text-[#142e32]">
                      {secName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          COURSE_POLICY.lockedSections.includes(
                            secName as "My Learning"
                          )
                        ) {
                          onNotify("My Library is required");
                          return;
                        }
                        onUpdateStorage((prev) => {
                          const hidden = prev.myCoursesStudio.hidden;
                          const nextHidden = hidden.includes(secName)
                            ? hidden.filter((h) => h !== secName)
                            : [...hidden, secName];
                          return {
                            ...prev,
                            myCoursesStudio: {
                              ...prev.myCoursesStudio,
                              hidden: nextHidden,
                            },
                          };
                        });
                      }}
                      className="cursor-pointer rounded-lg bg-[#e9edf4] px-3 py-1.5 text-xs font-semibold text-[#182840]"
                    >
                      {isHidden ? "Show" : "Hide"}
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                onUpdateStorage((prev) => ({
                  ...prev,
                  myCoursesStudio: {
                    ...prev.myCoursesStudio,
                    order: [
                      "Academics",
                      "Professional",
                      "My Learning",
                      "My Videos",
                      "Continue watching",
                      "Recommended for you",
                      "New releases",
                      "Language",
                      "Life skills",
                      "Technology",
                      "Music",
                      "Exams",
                      "Vocational",
                      "Live classes",
                      "My Course Contributions",
                    ],
                    hidden: [],
                  },
                }));
                onNotify("Default section layout restored");
              }}
              className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2 text-sm font-semibold text-[#182840]"
            >
              Restore default layout
            </button>
          </div>
        )}

        {/* 13. Live Class */}
        {modal.type === "live" && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#142e32]">
              Mathematics revision clinic
            </h3>
            <p className="text-sm text-[#546e69]">
              External live classroom · sample session
            </p>
            <button
              type="button"
              onClick={() => {
                onUpdateStorage((prev) => ({
                  ...prev,
                  myCoursesStudio: {
                    ...prev.myCoursesStudio,
                    live: !prev.myCoursesStudio.live,
                  },
                }));
                onNotify(
                  studio.live ? "Reservation cancelled" : "Place reserved"
                );
              }}
              className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
            >
              {studio.live ? "Cancel reservation" : "Reserve a place"}
            </button>
          </div>
        )}

        {/* 14. My Videos */}
        {modal.type === "videos" && (
          <div className="space-y-5">
            <div>
              <h3 className="mb-2.5 text-sm font-bold text-[#142e32]">
                Profile Videos (Synced with My Profile)
              </h3>
              <div className="grid gap-3">
                {getProfileVideoSlots(profile).map((slotItem) => (
                  <ProfileVideoCard
                    key={slotItem.slot}
                    item={slotItem}
                    compact
                    avatarUrl={profile.photoDataUrl}
                    speakerName={profile.fullName || "Aarav Menon"}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3 border-t border-[#e3ece8] pt-4">
              <h3 className="text-sm font-bold text-[#142e32]">
                Upload a New Video
              </h3>
              <p className="text-sm text-[#546e69]">
                Publication requires Vista review. Target 24–48 hours.
              </p>
              <label className="grid gap-1 text-sm font-medium text-[#183638]">
                <span>Video title</span>
                <input
                  type="text"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
                />
              </label>
              <label className="grid gap-1 text-sm font-medium text-[#183638]">
                <span>Video file</span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) =>
                    setVideoFile(e.target.files?.[0]?.name ?? "")
                  }
                  className="rounded-lg border border-[#cad8d3] p-2 text-sm"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  if (!videoTitle.trim() || !videoFile) {
                    onNotify("Enter a title and choose a video");
                    return;
                  }
                  onUpdateStorage((prev) => ({
                    ...prev,
                    myCoursesStudio: {
                      ...prev.myCoursesStudio,
                      videos: [videoTitle.trim(), ...prev.myCoursesStudio.videos],
                    },
                  }));
                  setVideoTitle("");
                  setVideoFile("");
                  onNotify("Video submitted for review");
                }}
                className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
              >
                Submit for review
              </button>

              {(storage.uploads.length > 0 || studio.videos.length > 0) && (
                <div className="divide-y divide-[#dbe6e3] rounded-xl border border-[#dce8e2] px-3">
                  {[...storage.uploads, ...studio.videos].map((v, idx) => (
                    <div key={`${v}-${idx}`} className="py-2.5 text-sm text-[#142e32]">
                      {v} · Pending review
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 15. My Course Contributions */}
        {modal.type === "proposals" && (
          <div className="space-y-4">
            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Course title</span>
              <input
                type="text"
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Audience and outcomes</span>
              <textarea
                rows={3}
                value={propOut}
                onChange={(e) => setPropOut(e.target.value)}
                className="rounded-lg border border-[#cad8d3] p-2.5 text-sm"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-[#183638]">
              <span>Course sample</span>
              <input
                type="file"
                onChange={(e) =>
                  setPropFile(e.target.files?.[0]?.name ?? "")
                }
                className="rounded-lg border border-[#cad8d3] p-2 text-sm"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                if (!propTitle.trim() || !propOut.trim() || !propFile) {
                  onNotify(
                    "Enter title, audience and outcomes, and select a sample"
                  );
                  return;
                }
                onUpdateStorage((prev) => ({
                  ...prev,
                  myCoursesStudio: {
                    ...prev.myCoursesStudio,
                    proposals: [
                      {
                        title: propTitle.trim(),
                        out: propOut.trim(),
                        sample: propFile,
                      },
                      ...prev.myCoursesStudio.proposals,
                    ],
                  },
                }));
                setPropTitle("");
                setPropOut("");
                setPropFile("");
                onNotify("Proposal submitted for review");
              }}
              className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
            >
              Submit proposal
            </button>

            <div>
              <h3 className="mb-2 text-sm font-bold text-[#142e32]">
                Submitted proposals
              </h3>
              {studio.proposals.length === 0 ? (
                <p className="text-xs text-[#647b77]">
                  No submitted proposals yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {studio.proposals.map((p, idx) => (
                    <div
                      key={`${p.title}-${idx}`}
                      className="rounded-xl border border-[#dce8e2] bg-[#f8fbfa] p-4"
                    >
                      <b className="text-sm text-[#142e32]">{p.title}</b>
                      <p className="mt-1 text-xs text-[#183638]">
                        {p.sample} · Submitted for Vista review
                      </p>
                      <p className="mt-1 text-xs text-[#546e69]">
                        Vista review → contributor contact → terms, rights and
                        deliverables → content delivery → QA and corrections →
                        publication. Terms may be a fixed fee, licence, revenue
                        share or custom agreement.
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
