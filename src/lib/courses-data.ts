import type { ProfileData, VideoEntry } from "@/types/profile";

export interface CourseCatalogItem {
  id: number;
  title: string;
  category: string;
  subcategory: string;
  topic: string;
  lessonTitles: [string, string];
  lessonNotes: [string, string];
  instructor: string;
  audience: string;
  prerequisites: string;
  icon: string;
  color: string;
  defaultProgress: number;
  badge: string;
  subtitle: string;
}

export interface CourseAttempt {
  at: number;
  type: string;
  version: string;
  score: 0 | 1;
  date: string;
}

export interface CourseNote {
  j: 0 | 1;
  t: number;
  text: string;
}

export interface CourseRecord {
  access: string;
  until: number;
  seconds: [number[], number[]];
  coverage?: [Array<[number, number]>, Array<[number, number]>];
  qualified?: [boolean, boolean];
  position: [number, number];
  lastLesson?: 0 | 1;
  autoplay?: boolean;
  notes: CourseNote[];
  attempts: CourseAttempt[];
  material: boolean;
  project: string;
  cert: string | false;
  courseName?: string;
  linked?: boolean;
  offline: boolean;
}

export interface CourseProposal {
  title: string;
  out: string;
  sample: string;
}

export interface BannerSlide {
  kicker: string;
  title: string;
  description: string;
  buttonLabel: string;
  action: "course-0" | "lesson-0" | "jump-professional";
  icon: string;
}

export interface MyCoursesStudioState {
  order: string[];
  hidden: string[];
  pref: [string, string];
  records: Record<string, CourseRecord>;
  proposals: CourseProposal[];
  videos: string[];
  live: boolean;
  packageSpend?: number;
}

export interface MyCoursesStorage {
  profile: { name: string };
  progress: Record<number, number>;
  uploads: string[];
  myCoursesStudio: MyCoursesStudioState;
}

export const COURSE_STORAGE_KEY = "jobsin360_courses_v1";

export const DEFAULT_SECTION_ORDER: readonly string[] = [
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
];

export const SYLLABUS_OPTIONS: readonly string[] = [
  "Karnataka · English",
  "Karnataka · Kannada",
  "CBSE · English",
];

export const COURSE_POLICY = {
  liveUrl: "",
  maxClass: 12,
  completionCredits: [99, 249, 399, 599] as const,
  catalogVersion: "2026.1",
  lockedSections: ["My Learning"] as const,
};

export const HERO_BANNERS: readonly BannerSlide[] = [
  {
    kicker: "YOUR LEARNING SPACE",
    title: "Make today count.",
    description:
      "Build knowledge for school, work and everything in between.",
    buttonLabel: "Continue learning",
    action: "course-0",
    icon: "✳",
  },
  {
    kicker: "KEEP YOUR MOMENTUM",
    title: "Pick up where you left off.",
    description:
      "Continue Mathematics and make progress towards your next milestone.",
    buttonLabel: "Resume lesson",
    action: "lesson-0",
    icon: "▶",
  },
  {
    kicker: "BUILD YOUR FUTURE",
    title: "Learn skills that open doors.",
    description:
      "Explore professional courses and prepare for your next opportunity.",
    buttonLabel: "Explore courses",
    action: "jump-professional",
    icon: "↗",
  },
];

export const COURSE_CATALOG: readonly CourseCatalogItem[] = [
  {
    id: 0,
    title: "Mathematics",
    subtitle: "Karnataka State Board",
    category: "Academics",
    subcategory: "Algebra",
    topic: "Linear equations",
    lessonTitles: ["Isolate the unknown", "Check a solution"],
    lessonNotes: [
      "Subtract 3 from both sides of x + 3 = 8.",
      "Substitute x = 5 to check the result.",
    ],
    instructor: "Meera Rao",
    audience: "School learners",
    prerequisites: "Basic arithmetic",
    icon: "∑",
    color: "#315d83",
    defaultProgress: 62,
    badge: "12 chapters",
  },
  {
    id: 1,
    title: "Science",
    subtitle: "Karnataka State Board",
    category: "Academics",
    subcategory: "Physics",
    topic: "Electric circuits",
    lessonTitles: ["Build a closed circuit", "Apply Ohm's law"],
    lessonNotes: [
      "A battery, wire and bulb form a closed loop.",
      "At 6 volts and 3 ohms, current is 2 amps.",
    ],
    instructor: "Ravi Das",
    audience: "School learners",
    prerequisites: "Basic arithmetic",
    icon: "⚗",
    color: "#27776b",
    defaultProgress: 35,
    badge: "16 chapters",
  },
  {
    id: 2,
    title: "Spoken English Mastery",
    subtitle: "Language & communication",
    category: "Language",
    subcategory: "Communication",
    topic: "Workplace conversations",
    lessonTitles: ["Introduce yourself", "Ask a follow-up"],
    lessonNotes: [
      "Give your name, role and reason for speaking.",
      "Use an open question to invite a fuller answer.",
    ],
    instructor: "Sara Thomas",
    audience: "Early-career professionals",
    prerequisites: "Basic English",
    icon: "Aa",
    color: "#8c634a",
    defaultProgress: 18,
    badge: "24 lessons",
  },
  {
    id: 3,
    title: "Excel for Professionals",
    subtitle: "Business & technology",
    category: "Technology",
    subcategory: "Business tools",
    topic: "Working with data",
    lessonTitles: ["Filter a table", "Summarize a range"],
    lessonNotes: [
      "Filter the Region column to display matching rows.",
      "Use SUM to total the visible example range A1:A4.",
    ],
    instructor: "Neha Shah",
    audience: "Business professionals",
    prerequisites: "Basic spreadsheet use",
    icon: "▦",
    color: "#236b57",
    defaultProgress: 0,
    badge: "18 lessons",
  },
  {
    id: 4,
    title: "Digital Marketing Essentials",
    subtitle: "Career skills",
    category: "Professional",
    subcategory: "Marketing",
    topic: "Campaign planning",
    lessonTitles: ["Define an audience", "Measure conversion"],
    lessonNotes: [
      "Identify a group with a specific need.",
      "Divide conversions by visits to calculate the rate.",
    ],
    instructor: "Arun Kumar",
    audience: "Marketing beginners",
    prerequisites: "None",
    icon: "↗",
    color: "#62558d",
    defaultProgress: 0,
    badge: "20 lessons",
  },
  {
    id: 5,
    title: "Python from Scratch",
    subtitle: "Technology",
    category: "Technology",
    subcategory: "Programming",
    topic: "Python fundamentals",
    lessonTitles: ["Assign a variable", "Read a condition"],
    lessonNotes: [
      "Assign score = 8 before using the variable.",
      "The condition score > 5 evaluates to True.",
    ],
    instructor: "Asha Paul",
    audience: "First-time programmers",
    prerequisites: "None",
    icon: "⌘",
    color: "#345b89",
    defaultProgress: 0,
    badge: "32 lessons",
  },
  {
    id: 6,
    title: "Time Management",
    subtitle: "Life skills",
    category: "Life skills",
    subcategory: "Personal development",
    topic: "Planning a week",
    lessonTitles: ["List priorities", "Schedule focused time"],
    lessonNotes: [
      "Rank tasks by deadline and importance.",
      "Reserve a calendar block for your first priority.",
    ],
    instructor: "Sara Thomas",
    audience: "All learners",
    prerequisites: "None",
    icon: "◷",
    color: "#345b89",
    defaultProgress: 0,
    badge: "2 sample lessons",
  },
  {
    id: 7,
    title: "Rhythm Fundamentals",
    subtitle: "Music",
    category: "Music",
    subcategory: "Music theory",
    topic: "Counting beats",
    lessonTitles: ["Find the pulse", "Count a measure"],
    lessonNotes: [
      "Tap at a steady pace to identify the pulse.",
      "Count four steady beats in a 4/4 measure.",
    ],
    instructor: "Ravi Das",
    audience: "Music beginners",
    prerequisites: "None",
    icon: "♫",
    color: "#345b89",
    defaultProgress: 0,
    badge: "2 sample lessons",
  },
  {
    id: 8,
    title: "Quantitative Aptitude",
    subtitle: "Exams",
    category: "Exams",
    subcategory: "Test preparation",
    topic: "Percentages",
    lessonTitles: ["Find a percentage", "Compare quantities"],
    lessonNotes: [
      "Ten percent of 80 is 8.",
      "Compare quantities using the same denominator.",
    ],
    instructor: "Meera Rao",
    audience: "Exam candidates",
    prerequisites: "Basic arithmetic",
    icon: "∑",
    color: "#345b89",
    defaultProgress: 0,
    badge: "2 sample lessons",
  },
  {
    id: 9,
    title: "Workshop Safety",
    subtitle: "Vocational",
    category: "Vocational",
    subcategory: "Workshop practice",
    topic: "Safe work habits",
    lessonTitles: ["Inspect your workspace", "Report a hazard"],
    lessonNotes: [
      "Keep walkways clear and identify marked exits.",
      "Tell the supervisor when equipment is damaged.",
    ],
    instructor: "Arun Kumar",
    audience: "Vocational learners",
    prerequisites: "None",
    icon: "⚙",
    color: "#345b89",
    defaultProgress: 0,
    badge: "2 sample lessons",
  },
];

export const NATIVE_COURSE_COUNT = 6;

export const LEARNING_PACKAGES = [
  { name: "Subject package", label: "Subject", price: 99 },
  { name: "Class package", label: "Class", price: 249 },
  { name: "Multi-class package", label: "Multi-class", price: 399 },
  { name: "Whole-app package", label: "Whole app", price: 599 },
] as const;

export const LESSON_DURATION_SECONDS = 12;

/** Builds a clean default storage state for SSR and first mount. */
export function createDefaultCoursesStorage(
  learnerName = "Arjun"
): MyCoursesStorage {
  return {
    profile: { name: learnerName },
    progress: {},
    uploads: [],
    myCoursesStudio: {
      order: [...DEFAULT_SECTION_ORDER],
      hidden: [],
      pref: [SYLLABUS_OPTIONS[0], "10"],
      records: {},
      proposals: [],
      videos: [],
      live: false,
      packageSpend: 0,
    },
  };
}

/** Creates an empty course progress & entitlement record. */
export function createEmptyRecord(courseIndex: number): CourseRecord {
  return {
    access: courseIndex < 3 ? "Free" : "",
    until: 0,
    seconds: [[], []],
    coverage: [[], []],
    qualified: [false, false],
    position: [0, 0],
    lastLesson: 0,
    autoplay: false,
    notes: [],
    attempts: [],
    material: false,
    project: "",
    cert: false,
    linked: false,
    offline: false,
  };
}

/** Computes the storage lookup key for a course under a given academic context. */
export function getRecordKey(
  courseIndex: number,
  pref: [string, string]
): string {
  return courseIndex < 2 ? `${courseIndex}|${pref.join("|")}` : String(courseIndex);
}

/** Reads an existing course record or returns a fresh default without mutating state. */
export function getCourseRecord(
  storage: MyCoursesStorage,
  courseIndex: number,
  pref: [string, string]
): CourseRecord {
  const key = getRecordKey(courseIndex, pref);
  return storage.myCoursesStudio.records[key] ?? createEmptyRecord(courseIndex);
}

/** Returns the display title for a course, appending the active Class for Academics. */
export function getCourseName(
  courseIndex: number,
  pref: [string, string]
): string {
  const course = COURSE_CATALOG[courseIndex];
  if (!course) return "";
  return courseIndex < 2 ? `${course.title} · Class ${pref[1]}` : course.title;
}

/** Checks whether the learner currently holds an active non-expired entitlement. */
export function isEntitled(record: CourseRecord, now = Date.now()): boolean {
  return Boolean(record.access) && (!record.until || now < record.until);
}

/** Computes watched percentage across the two 12-second sample lessons. */
export function getVideoProgressPercent(record: CourseRecord): number {
  return Math.round(
    ((record.seconds[0].length + record.seconds[1].length) /
      (LESSON_DURATION_SECONDS * 2)) *
      100
  );
}

/** Computes effective card progress combining default progress, watched lessons, and passed/attempted exams. */
export function getEffectiveCardProgress(
  courseIndex: number,
  storage: MyCoursesStorage,
  pref: [string, string]
): number {
  const course = COURSE_CATALOG[courseIndex];
  const record = getCourseRecord(storage, courseIndex, pref);
  if (courseIndex >= NATIVE_COURSE_COUNT) {
    return getVideoProgressPercent(record);
  }
  const baseProgress = storage.progress[courseIndex] ?? course.defaultProgress;
  if (!record.seconds.some((a) => a.length > 0) && record.attempts.length === 0) {
    return baseProgress;
  }
  const assessed =
    courseIndex < 2
      ? record.attempts.some((a) => a.type === "Chapter")
      : record.attempts.some((a) => a.type === "Course" && a.score > 0);
  const completedParts =
    (record.qualified ?? []).filter(Boolean).length + Number(assessed);
  return Math.round((completedParts / 3) * 100);
}

/** Returns true when a course matches the current global search query. */
export function courseMatchesQuery(
  courseIndex: number,
  query: string,
  pref: [string, string]
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const course = COURSE_CATALOG[courseIndex];
  const searchable = [
    getCourseName(courseIndex, pref),
    course.subtitle,
    course.category,
    course.subcategory,
    course.topic,
    course.lessonTitles[0],
    course.lessonTitles[1],
    course.lessonNotes[0],
    course.lessonNotes[1],
    course.instructor,
    course.audience,
    course.prerequisites,
  ].join(" ");
  return searchable.toLowerCase().includes(q);
}

/** Resolves the course indices displayed inside each customizable section. */
export function getSectionCourseIds(
  section: string,
  storage: MyCoursesStorage,
  pref: [string, string],
  category: string,
  subcategory: string
): number[] {
  const allIds = COURSE_CATALOG.map((_, idx) => idx);
  switch (section) {
    case "Academics":
      return [0, 1];
    case "Professional":
      return allIds.filter((idx) => {
        const course = COURSE_CATALOG[idx];
        return (
          idx >= 2 &&
          (category === "All" || course.category === category) &&
          (subcategory === "All" || course.subcategory === subcategory)
        );
      });
    case "My Learning":
      return allIds.filter((idx) => {
        const rec = getCourseRecord(storage, idx, pref);
        const nativeStarted =
          idx < NATIVE_COURSE_COUNT &&
          (storage.progress[idx] ?? COURSE_CATALOG[idx].defaultProgress) > 0;
        return Boolean(rec.access) || nativeStarted;
      });
    case "Continue watching":
      return allIds.filter((idx) => {
        const rec = getCourseRecord(storage, idx, pref);
        const pct =
          storage.progress[idx] ?? COURSE_CATALOG[idx].defaultProgress;
        return (
          rec.seconds.some((arr) => arr.length > 0) ||
          (idx < NATIVE_COURSE_COUNT && pct > 0 && pct < 100)
        );
      });
    case "Recommended for you": {
      const interests = new Set(
        allIds
          .filter((idx) =>
            getCourseRecord(storage, idx, pref).seconds.some((a) => a.length > 0)
          )
          .map((idx) => COURSE_CATALOG[idx].category)
      );
      return interests.size > 0
        ? allIds.filter((idx) => interests.has(COURSE_CATALOG[idx].category))
        : [0, 2, 3];
    }
    case "New releases":
      return [9, 8, 7];
    default:
      return allIds.filter((idx) => COURSE_CATALOG[idx].category === section);
  }
}

/** Returns assessment policy limits, wait cooldowns, countdown duration, and fee for an assessment type. */
export function getAssessmentPolicy(courseIndex: number, type: string) {
  const formal = courseIndex >= 2 && type === "Certification";
  return {
    limit: formal ? 3 : Infinity,
    waitMs: formal ? 60_000 : 0,
    durationSeconds: formal ? 120 : 0,
    fee: formal ? 29 : 0,
  };
}

/** Checks whether certificate issuance criteria have been met for a course. */
export function isCertificateEligible(
  courseIndex: number,
  record: CourseRecord
): boolean {
  const videosComplete = Boolean(record.qualified?.every(Boolean));
  if (!videosComplete) return false;
  return courseIndex < 2
    ? record.attempts.some((a) => a.type === "Chapter")
    : record.attempts.some((a) => a.type === "Course" && a.score === 1);
}

export interface ProfileVideoSlot {
  slot: "primary" | "secondary1" | "secondary2";
  label: string;
  video: VideoEntry | null;
}

/** Collects the three video slots stored on the user's profile. */
export function getProfileVideoSlots(profile: ProfileData): ProfileVideoSlot[] {
  return [
    {
      slot: "primary",
      label: "Primary Introduction Video",
      video: profile.primaryVideo,
    },
    {
      slot: "secondary1",
      label: "Additional Section Video 1",
      video: profile.secondaryVideos[0],
    },
    {
      slot: "secondary2",
      label: "Additional Section Video 2",
      video: profile.secondaryVideos[1],
    },
  ];
}
