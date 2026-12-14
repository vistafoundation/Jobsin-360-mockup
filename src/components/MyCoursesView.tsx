"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProfileData } from "@/types/profile";
import {
  COURSE_CATALOG,
  COURSE_STORAGE_KEY,
  HERO_BANNERS,
  NATIVE_COURSE_COUNT,
  courseMatchesQuery,
  createDefaultCoursesStorage,
  getCourseName,
  getCourseRecord,
  getEffectiveCardProgress,
  getProfileVideoSlots,
  getRecordKey,
  getSectionCourseIds,
  type CourseRecord,
  type MyCoursesStorage,
} from "@/lib/courses-data";
import {
  MyCoursesModals,
  ProfileVideoCard,
  type CourseModalState,
} from "@/components/MyCoursesModals";

interface MyCoursesViewProps {
  profile: ProfileData;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const SECTION_SUBTITLES: Record<string, string> = {
  Academics: "Your syllabus, subjects and chapters",
  Professional: "Build practical skills for your career",
  "My Learning": "Your enrolled and in-progress courses",
  "My Videos": "Manage your uploads and review status.",
};

const QUICK_NAV_ITEMS = [
  { label: "All", key: "All" },
  { label: "Academics", key: "Academics" },
  { label: "Professional", key: "Professional" },
  { label: "My Library", key: "My Learning" },
  { label: "My Videos", key: "My Videos" },
] as const;

export function MyCoursesView({
  profile,
  searchQuery,
  onSearchChange,
}: MyCoursesViewProps) {
  const learnerName = profile.fullName?.trim() || "Arjun";

  const [storage, setStorage] = useState<MyCoursesStorage>(() =>
    createDefaultCoursesStorage(learnerName)
  );
  const [hydrated, setHydrated] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [activeNav, setActiveNav] = useState("All");
  const [modal, setModal] = useState<CourseModalState>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [browsePref, setBrowsePref] = useState<[string, string]>(() => [
    ...storage.myCoursesStudio.pref,
  ]);
  const [activeContext, setActiveContext] = useState<[string, string] | null>(
    null
  );
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [subcategoryFilter, setSubcategoryFilter] = useState("All");

  const [draggedSection, setDraggedSection] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    section: string;
    after: boolean;
  } | null>(null);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const gripRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate persisted progress after mount to avoid SSR hydration mismatches.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(COURSE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<MyCoursesStorage>;
        const defaults = createDefaultCoursesStorage(learnerName);
        const merged: MyCoursesStorage = {
          profile: parsed.profile ?? defaults.profile,
          progress: parsed.progress ?? {},
          uploads: parsed.uploads ?? [],
          myCoursesStudio: {
            ...defaults.myCoursesStudio,
            ...(parsed.myCoursesStudio ?? {}),
            order:
              parsed.myCoursesStudio?.order?.length
                ? parsed.myCoursesStudio.order
                : defaults.myCoursesStudio.order,
            pref:
              parsed.myCoursesStudio?.pref?.length === 2
                ? parsed.myCoursesStudio.pref
                : defaults.myCoursesStudio.pref,
          },
        };
        setStorage(merged);
        setBrowsePref([...merged.myCoursesStudio.pref]);
      }
    } catch {
      // Fall back silently to defaults if storage cannot be parsed.
    } finally {
      setHydrated(true);
    }
  }, [learnerName]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(COURSE_STORAGE_KEY, JSON.stringify(storage));
    } catch {
      // Storage quota or private browsing restriction.
    }
  }, [storage, hydrated]);

  // Auto-advance top hero banner every 6.5 seconds while unpaused and no modal open.
  useEffect(() => {
    if (bannerPaused || modal !== null) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_BANNERS.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [bannerPaused, modal]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const updateStorage = useCallback(
    (updater: (prev: MyCoursesStorage) => MyCoursesStorage) => {
      setStorage((prev) => updater(prev));
    },
    []
  );

  const updateRecord = useCallback(
    (
      courseIndex: number,
      pref: [string, string],
      updater: (prev: CourseRecord) => CourseRecord
    ) => {
      setStorage((prev) => {
        const key = getRecordKey(courseIndex, pref);
        const current = getCourseRecord(prev, courseIndex, pref);
        return {
          ...prev,
          myCoursesStudio: {
            ...prev.myCoursesStudio,
            records: {
              ...prev.myCoursesStudio.records,
              [key]: updater(current),
            },
          },
        };
      });
    },
    []
  );

  const jumpToSection = (navLabel: string, sectionKey: string) => {
    setActiveNav(navLabel);
    if (sectionKey === "All") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    sectionRefs.current[sectionKey]?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const openCourseDetail = (courseIndex: number) => {
    setActiveContext(courseIndex < 2 ? [...browsePref] : null);
    setModal({ type: "detail", courseIndex });
  };

  const openQuickLesson = (courseIndex: number) => {
    const ctx = courseIndex < 2 ? [...browsePref] as [string, string] : null;
    setActiveContext(ctx);
    const rec = getCourseRecord(storage, courseIndex, ctx ?? browsePref);
    if (!rec.access || (rec.until && Date.now() >= rec.until)) {
      setModal({ type: "access", courseIndex });
      return;
    }
    setModal({
      type: "player",
      courseIndex,
      lessonIndex: rec.lastLesson ?? 0,
    });
  };

  const reorderSection = (
    sourceName: string,
    targetName: string,
    insertAfter: boolean
  ) => {
    if (!sourceName || !targetName || sourceName === targetName) return;
    updateStorage((prev) => {
      const order = prev.myCoursesStudio.order.filter((k) => k !== sourceName);
      const targetIndex = order.indexOf(targetName);
      if (targetIndex < 0) return prev;
      order.splice(targetIndex + Number(insertAfter), 0, sourceName);
      return {
        ...prev,
        myCoursesStudio: {
          ...prev.myCoursesStudio,
          order,
        },
      };
    });
  };

  const studio = storage.myCoursesStudio;
  const currentBanner = HERO_BANNERS[slideIndex];

  const handleBannerAction = () => {
    if (currentBanner.action === "course-0") {
      openCourseDetail(0);
    } else if (currentBanner.action === "lesson-0") {
      openQuickLesson(0);
    } else {
      jumpToSection("Professional", "Professional");
    }
  };

  const visibleSections = studio.order.filter(
    (name) => !studio.hidden.includes(name)
  );

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8 pb-16">
      {/* Studio Utility Header Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142e32] sm:text-3xl">
            My Courses
          </h1>
          <p className="text-xs text-[#647b77]">
            Learn Grow Connect · Sample data · No real transactions
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="cursor-pointer rounded-lg border border-[#dce8e2] bg-[#eaf5f1] px-3 py-1.5 text-xs font-semibold text-[#176b5b] hover:bg-[#dceee8]"
            >
              Clear search: “{searchQuery}” ✕
            </button>
          )}
          <button
            type="button"
            onClick={() => setModal({ type: "videos" })}
            className="cursor-pointer rounded-lg border border-[#dce8e2] bg-white px-3.5 py-2 text-xs font-semibold text-[#142e32] hover:border-[#087d68]"
          >
            My Videos
          </button>
          <button
            type="button"
            onClick={() => setModal({ type: "proposals" })}
            className="cursor-pointer rounded-lg border border-[#dce8e2] bg-white px-3.5 py-2 text-xs font-semibold text-[#142e32] hover:border-[#087d68]"
          >
            My Contributions
          </button>
          <button
            type="button"
            onClick={() => setModal({ type: "layout" })}
            className="cursor-pointer rounded-lg border border-[#dce8e2] bg-white px-3.5 py-2 text-xs font-semibold text-[#142e32] hover:border-[#087d68]"
          >
            Customize sections
          </button>
        </div>
      </div>

      {/* Hero Carousel Banner */}
      <div className="overflow-hidden rounded-[24px] bg-gradient-to-br from-[#123e40] to-[#087d68] p-6 text-white shadow-sm sm:p-8">
        <div className="flex min-h-[168px] items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="mb-2 text-[11px] font-extrabold uppercase tracking-[2px] text-[#76e3bb]">
              {currentBanner.kicker}
            </div>
            <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-[42px]">
              {currentBanner.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#d1eee4] sm:text-base">
              {currentBanner.description}
            </p>
            <button
              type="button"
              onClick={handleBannerAction}
              className="mt-4 cursor-pointer rounded-xl bg-[#b5f0d5] px-4 py-2.5 text-sm font-bold text-[#143c32] transition hover:brightness-95"
            >
              {currentBanner.buttonLabel} →
            </button>
          </div>
          <div
            aria-hidden="true"
            className="hidden select-none pr-6 text-[90px] text-[#a6e8d2]/80 md:block"
          >
            {currentBanner.icon}
          </div>
        </div>
      </div>

      {/* Carousel Controls */}
      <div className="my-3 flex items-center justify-center gap-2">
        <button
          type="button"
          aria-label="Previous banner"
          onClick={() =>
            setSlideIndex(
              (prev) => (prev - 1 + HERO_BANNERS.length) % HERO_BANNERS.length
            )
          }
          className="cursor-pointer rounded-lg bg-[#e9edf4] px-3 py-1.5 text-sm font-bold text-[#182840] hover:bg-[#dce3ed]"
        >
          ‹
        </button>
        {HERO_BANNERS.map((slide, idx) => (
          <button
            key={slide.kicker}
            type="button"
            aria-label={`Banner ${idx + 1}`}
            onClick={() => setSlideIndex(idx)}
            className={`h-2.5 w-2.5 cursor-pointer rounded-full transition ${
              idx === slideIndex ? "bg-[#087d68]" : "bg-[#b6c3cb]"
            }`}
          />
        ))}
        <button
          type="button"
          aria-label="Next banner"
          onClick={() =>
            setSlideIndex((prev) => (prev + 1) % HERO_BANNERS.length)
          }
          className="cursor-pointer rounded-lg bg-[#e9edf4] px-3 py-1.5 text-sm font-bold text-[#182840] hover:bg-[#dce3ed]"
        >
          ›
        </button>
        <button
          type="button"
          onClick={() => setBannerPaused((p) => !p)}
          className="cursor-pointer rounded-lg bg-[#e9edf4] px-3 py-1.5 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
        >
          {bannerPaused ? "Play" : "Pause"}
        </button>
      </div>

      {/* Sticky Section Navigation */}
      <nav
        aria-label="Course sections"
        className="sticky top-[68px] z-10 my-3 flex gap-2 overflow-x-auto bg-[#f4f7f5]/95 py-2.5 backdrop-blur-sm"
      >
        {QUICK_NAV_ITEMS.filter(
          (item) => item.key === "All" || !studio.hidden.includes(item.key)
        ).map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => jumpToSection(item.label, item.key)}
            className={`flex-none cursor-pointer whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeNav === item.label
                ? "bg-[#172c42] text-white"
                : "bg-[#e9edf4] text-[#182840] hover:bg-[#dce3ed]"
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setModal({ type: "layout" })}
          className="flex-none cursor-pointer whitespace-nowrap rounded-lg bg-[#e9edf4] px-4 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
        >
          Customize sections
        </button>
      </nav>

      {/* Course Sections Stack */}
      <div className="space-y-9 pt-2">
        {visibleSections.map((sectionName, visIdx) => {
          const isDropBefore =
            dropTarget?.section === sectionName && !dropTarget.after;
          const isDropAfter =
            dropTarget?.section === sectionName && dropTarget.after;

          const matchingIds = getSectionCourseIds(
            sectionName,
            storage,
            browsePref,
            categoryFilter,
            subcategoryFilter
          ).filter((id) => courseMatchesQuery(id, searchQuery, browsePref));

          return (
            <section
              key={sectionName}
              ref={(el) => {
                sectionRefs.current[sectionName] = el;
              }}
              onDragOver={(e) => {
                if (!draggedSection || draggedSection === sectionName) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const after = e.clientY >= rect.top + rect.height / 2;
                setDropTarget({ section: sectionName, after });
              }}
              onDrop={(e) => {
                if (!draggedSection) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const after = e.clientY >= rect.top + rect.height / 2;
                reorderSection(draggedSection, sectionName, after);
                setDraggedSection(null);
                setDropTarget(null);
              }}
              className={`scroll-mt-36 rounded-2xl transition ${
                draggedSection === sectionName ? "opacity-60" : ""
              } ${isDropBefore ? "border-t-[3px] border-[#087d68] pt-2" : ""} ${
                isDropAfter ? "border-b-[3px] border-[#087d68] pb-2" : ""
              }`}
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center text-xl font-bold tracking-tight text-[#142e32]">
                  <button
                    ref={(el) => {
                      gripRefs.current[sectionName] = el;
                    }}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      setDraggedSection(sectionName);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", sectionName);
                    }}
                    onDragEnd={() => {
                      setDraggedSection(null);
                      setDropTarget(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                      e.preventDefault();
                      const delta = e.key === "ArrowDown" ? 1 : -1;
                      const neighbor = visibleSections[visIdx + delta];
                      if (!neighbor) return;
                      reorderSection(sectionName, neighbor, delta > 0);
                      requestAnimationFrame(() =>
                        gripRefs.current[sectionName]?.focus()
                      );
                    }}
                    title="Drag to reorder, or use the up and down arrow keys"
                    aria-label={`Move ${sectionName} section`}
                    className="mr-2 inline-flex cursor-grab items-center justify-center rounded-md bg-[#e9edf4] px-2 py-1 text-base leading-none text-[#182840] hover:bg-[#dce3ed] active:cursor-grabbing"
                  >
                    ⠿
                  </button>
                  <span>{sectionName}</span>
                </h2>

                {sectionName === "Academics" && (
                  <button
                    type="button"
                    onClick={() => setModal({ type: "syllabus" })}
                    className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
                  >
                    Class {browsePref[1]} · {browsePref[0]}
                  </button>
                )}

                {sectionName === "Professional" && (
                  <button
                    type="button"
                    onClick={() => setModal({ type: "filters" })}
                    className="cursor-pointer rounded-lg bg-[#e9edf4] px-3.5 py-2 text-xs font-semibold text-[#182840] hover:bg-[#dce3ed]"
                  >
                    {categoryFilter === "All" && subcategoryFilter === "All"
                      ? "Filter courses"
                      : `Filter: ${categoryFilter}${
                          subcategoryFilter !== "All"
                            ? ` / ${subcategoryFilter}`
                            : ""
                        }`}
                  </button>
                )}
              </div>

              {SECTION_SUBTITLES[sectionName] && (
                <p className="mb-3 text-xs text-[#647b77]">
                  {SECTION_SUBTITLES[sectionName]}
                </p>
              )}

              {/* Special Section Bodies */}
              {sectionName === "My Videos" ? (
                <div className="space-y-4">
                  {(() => {
                    const q = searchQuery.trim().toLowerCase();
                    const slots = getProfileVideoSlots(profile).filter((item) => {
                      if (!q) return true;
                      return `${item.label} ${item.video?.title ?? ""} ${item.video?.caption ?? ""}`
                        .toLowerCase()
                        .includes(q);
                    });

                    if (slots.length === 0) {
                      return (
                        <div className="rounded-2xl border border-dashed border-[#cfdcd8] bg-white/70 p-7 text-center text-sm text-[#68778a]">
                          No matching profile videos.
                        </div>
                      );
                    }

                    return (
                      <div className="grid gap-4 md:grid-cols-3">
                        {slots.map((slotItem) => (
                          <ProfileVideoCard
                            key={slotItem.slot}
                            item={slotItem}
                            compact
                            avatarUrl={profile.photoDataUrl}
                            speakerName={profile.fullName || "Aarav Menon"}
                          />
                        ))}
                      </div>
                    );
                  })()}

                  <div className="rounded-[18px] border border-[#dce8e2] bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-bold text-[#142e32]">
                          Share your knowledge or showcase your skills
                        </h3>
                        <p className="mt-1 text-sm text-[#496863]">
                          Upload a video for Vista review. Review target: 24–48 hours.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setModal({ type: "videos" })}
                        className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066553]"
                      >
                        + Upload video
                      </button>
                    </div>

                    {(storage.uploads.length > 0 || studio.videos.length > 0) && (
                      <div className="mt-4 divide-y divide-[#dbe6e3] rounded-xl border border-[#dce8e2] px-3">
                        {[...storage.uploads, ...studio.videos].map((v, idx) => (
                          <div
                            key={`${v}-${idx}`}
                            className="py-2 text-sm text-[#142e32]"
                          >
                            {v} · Pending review
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : sectionName === "Live classes" ? (
                <div className="flex flex-wrap gap-3 pb-2">
                  <button
                    type="button"
                    onClick={() => setModal({ type: "live" })}
                    className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2.5 text-sm font-semibold text-[#182840] hover:bg-[#dce3ed]"
                  >
                    Mathematics revision clinic{" "}
                    {studio.live ? "· Reserved ✓" : ""}
                  </button>
                </div>
              ) : sectionName === "My Course Contributions" ? (
                <div className="flex flex-wrap gap-3 pb-2">
                  <button
                    type="button"
                    onClick={() => setModal({ type: "proposals" })}
                    className="cursor-pointer rounded-xl bg-[#e9edf4] px-4 py-2.5 text-sm font-semibold text-[#182840] hover:bg-[#dce3ed]"
                  >
                    View proposals ({studio.proposals.length})
                  </button>
                </div>
              ) : matchingIds.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#cfdcd8] bg-white/70 p-7 text-center text-sm text-[#68778a]">
                  No matching courses.
                </div>
              ) : (
                <div className="flex snap-x gap-4 overflow-x-auto pb-3">
                  {matchingIds.map((courseId) => {
                    const course = COURSE_CATALOG[courseId];
                    const isNative = courseId < NATIVE_COURSE_COUNT;
                    const displayTitle = getCourseName(courseId, browsePref);
                    const pct = getEffectiveCardProgress(
                      courseId,
                      storage,
                      browsePref
                    );

                    return (
                      <div
                        key={courseId}
                        className="flex w-[270px] flex-none snap-start flex-col rounded-[18px] border border-[#dce8e2] bg-white p-4 shadow-sm sm:w-[280px]"
                      >
                        <div
                          className="relative mb-3.5 flex h-[120px] items-center justify-center overflow-hidden rounded-[11px] text-5xl text-white"
                          style={{ backgroundColor: course.color }}
                        >
                          <span>{course.icon}</span>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-8 -top-14 h-40 w-40 rounded-full border border-white/25"
                          />
                        </div>

                        <div className="text-xs text-[#68778a]">
                          {isNative ? course.subtitle : course.category}
                        </div>
                        <h3 className="mt-0.5 text-base font-bold text-[#142e32]">
                          {displayTitle}
                        </h3>

                        <div className="mt-1.5">
                          <span className="inline-block rounded-md bg-[#e6f3ed] px-2.5 py-1 text-[11px] font-bold text-[#087d68]">
                            {course.badge}
                          </span>
                        </div>

                        <div className="my-3 h-1.5 overflow-hidden rounded-full bg-[#e7ecef]">
                          <div
                            className="h-full bg-[#27a481] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="mt-auto flex items-center justify-between gap-2">
                          <span className="text-xs text-[#68778a]">
                            {pct}% complete
                          </span>
                          <button
                            type="button"
                            onClick={() => openCourseDetail(courseId)}
                            className="cursor-pointer rounded-xl bg-[#087d68] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066553]"
                          >
                            {pct > 0 ? "Continue" : "Explore"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Active Course Studio Modal */}
      <MyCoursesModals
        modal={modal}
        storage={storage}
        profile={profile}
        learnerName={learnerName}
        browsePref={browsePref}
        activeContext={activeContext}
        categoryFilter={categoryFilter}
        subcategoryFilter={subcategoryFilter}
        onClose={() => {
          setModal(null);
          setActiveContext(null);
        }}
        onOpenModal={setModal}
        onNotify={notify}
        onUpdateStorage={updateStorage}
        onUpdateRecord={updateRecord}
        onApplyBrowse={(nextPref, saveAsDefault) => {
          setBrowsePref(nextPref);
          if (saveAsDefault) {
            updateStorage((prev) => ({
              ...prev,
              myCoursesStudio: {
                ...prev.myCoursesStudio,
                pref: [...nextPref] as [string, string],
              },
            }));
          }
          notify(
            saveAsDefault
              ? "Academic preference saved"
              : `Browsing Class ${nextPref[1]}`
          );
        }}
        onApplyFilters={(cat, sub) => {
          setCategoryFilter(cat);
          setSubcategoryFilter(sub);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#14283b] px-5 py-3.5 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
