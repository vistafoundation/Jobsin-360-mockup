import type { ProfileData, VideoEntry } from "@/types/profile";

export const SAMPLE_PRIMARY_VIDEO: VideoEntry = {
  id: "sample-primary",
  slot: "primary",
  title: "Get to Know Me — Professional Introduction",
  caption: "My journey, product philosophy, and teaching & engineering impact",
  durationSeconds: 156,
  maxDurationSeconds: 180,
  isSample: true,
};

export const SAMPLE_SECONDARY_VIDEOS: [VideoEntry, VideoEntry] = [
  {
    id: "sample-sec-1",
    slot: "secondary1",
    title: "Architecture & Live Teaching Demo",
    caption: "Deep dive into scalable web architecture and interactive mentoring",
    durationSeconds: 252,
    maxDurationSeconds: 300,
    isSample: true,
  },
  {
    id: "sample-sec-2",
    slot: "secondary2",
    title: "Product Walkthrough & Case Studies",
    caption: "Building accessible learning platforms and developer tooling",
    durationSeconds: 208,
    maxDurationSeconds: 300,
    isSample: true,
  },
];

export const SAMPLE_PROFILE_DATA: ProfileData = {
  fullName: "Aarav Menon",
  country: "India",
  state: "Karnataka",
  city: "Bengaluru",
  pinCode: "560068",
  location: "Bengaluru, Karnataka",
  isAdultConfirmed: true,
  designation: "Full Stack Product Engineer & Educator",
  qualification: "M.Tech Computer Science",
  workExperienceType: "Experienced",
  totalExperience: "6–8 years",
  yearsCount: 7,
  currentCompany: "Horizon Learning Labs",
  skills: [
    "TypeScript",
    "React & Next.js",
    "Node.js",
    "Tailwind CSS",
    "System Design",
    "Cloud & Docker",
    "Technical Mentoring",
    "Curriculum Design",
  ],
  summary:
    "Full stack engineer and educator from Bengaluru building high-trust digital learning tools, scalable web platforms, and developer workflows that turn complex problems into simple experiences.",
  photoDataUrl: "/sample-avatar.jpg",
  email: "aarav.menon@example.com",
  phone: "+91 98450 12340",
  website: "https://aaravmenon.dev",
  github: "https://github.com/aarav-menon",
  linkedin: "https://linkedin.com/in/aarav-menon",

  desiredRole: "Staff Frontend / Full Stack Architect",
  preferredIndustry: "Technology & EdTech",
  preferredLocation: "Bengaluru / Remote",
  jobType: "Full-time",
  workMode: "Hybrid",
  expectedSalary: "₹32 LPA",
  availability: "30 days notice",

  aboutExtended:
    "Over the past seven years, I have designed and shipped full stack applications across education technology, developer tooling, and workforce platforms. My work spans TypeScript and Next.js frontends, resilient backend APIs, and automated cloud deployments.\n\nOutside of shipping production systems, I enjoy mentoring emerging engineers, crafting hands-on curriculum modules, and helping organizations bridge product engineering with clear user-centered design.",

  journey: [
    {
      id: "j1",
      period: "2024 – Now",
      title: "Lead Product Engineer",
      organization: "Horizon Learning Labs",
      description:
        "Leading frontend architecture and real-time assessment tools serving over 120,000 active learners across India.",
      active: true,
    },
    {
      id: "j2",
      period: "2021 – 2024",
      title: "Senior Full Stack Developer",
      organization: "Northstar Digital Systems",
      description:
        "Built modular Next.js dashboards, multi-tenant hiring workflows, and high-throughput notification pipelines.",
      active: false,
    },
    {
      id: "j3",
      period: "2019 – 2021",
      title: "Software Engineer & Mentor",
      organization: "CodeCraft Academy",
      description:
        "Developed interactive coding sandboxes and mentored 400+ university graduates into full stack product roles.",
      active: false,
    },
    {
      id: "j4",
      period: "2017 – 2019",
      title: "M.Tech in Computer Science",
      organization: "National Institute of Technology",
      description:
        "Focused on distributed systems, human-computer interaction, and automated educational tooling.",
      active: false,
    },
  ],

  companies: [
    "Horizon Learning Labs",
    "Northstar Digital Systems",
    "CodeCraft Academy",
    "NIT Alumni Network",
  ],

  projects: [
    {
      id: "p1",
      title: "SkillPulse Workspace",
      subtitle: "Unified career & skill verification platform",
      description:
        "End-to-end professional identity portal with ATS resume generation, video resume screening, and recruiter matching.",
      tags: ["Next.js", "TypeScript", "Tailwind CSS"],
      link: "https://example.com/skillpulse",
    },
    {
      id: "p2",
      title: "CloudStudio Classroom",
      subtitle: "Real-time collaborative coding & live lesson platform",
      description:
        "Low-latency interactive classroom supporting live code walkthroughs, chapter milestones, and instant assessments.",
      tags: ["React", "WebRTC", "Node.js"],
      link: "https://example.com/cloudstudio",
    },
    {
      id: "p3",
      title: "HireFlow Analytics",
      subtitle: "Recruitment pipeline & candidate shortlist manager",
      description:
        "Automated candidate scoring, structured interview scheduling, and role-based organization workspaces.",
      tags: ["PostgreSQL", "Docker", "REST API"],
    },
    {
      id: "p4",
      title: "DocuCraft ATS",
      subtitle: "Instant structured resume & portfolio builder",
      description:
        "Transforms structured profile updates directly into a live public portfolio and printable ATS-friendly CV.",
      tags: ["TypeScript", "PDF Engine", "Design Systems"],
    },
  ],

  achievements: [
    "Scaled live learning portal to 120K+ monthly active students",
    "Mentored 400+ learners in modern React & Full Stack engineering",
    "Speaker at Bengaluru Web Architecture Meetup 2025",
    "Reduced recruitment screening turnaround by 45% via video resumes",
  ],

  testimonials: [
    {
      id: "t1",
      author: "Priya Deshmukh",
      role: "VP of Engineering, Horizon Learning Labs",
      quote:
        "Aarav combines deep architectural clarity with rare empathy for learners and end users. He consistently turns ambiguous product ideas into clean, reliable software.",
    },
    {
      id: "t2",
      author: "Rohan Kulkarni",
      role: "Product Lead, Northstar Digital Systems",
      quote:
        "Having Aarav on the team brings instant calm and momentum. His frontend craft and attention to user workflows raised our entire engineering bar.",
    },
  ],

  primaryVideo: SAMPLE_PRIMARY_VIDEO,
  secondaryVideos: [SAMPLE_SECONDARY_VIDEOS[0], SAMPLE_SECONDARY_VIDEOS[1]],
};

export const EMPTY_PROFILE_DATA: ProfileData = {
  fullName: "",
  country: "",
  state: "",
  city: "",
  pinCode: "",
  location: "",
  isAdultConfirmed: false,
  designation: "",
  qualification: "",
  workExperienceType: "",
  totalExperience: "",
  yearsCount: 0,
  currentCompany: "",
  skills: [],
  summary: "",
  photoDataUrl: "",
  email: "",
  phone: "",
  website: "",
  github: "",
  linkedin: "",

  desiredRole: "",
  preferredIndustry: "",
  preferredLocation: "",
  jobType: "Full-time",
  workMode: "Onsite / Remote / Hybrid",
  expectedSalary: "",
  availability: "",

  aboutExtended: "",
  journey: [],
  companies: [],
  projects: [],
  achievements: [],
  testimonials: [],

  primaryVideo: null,
  secondaryVideos: [null, null],
};

export function calculateProfileCompletion(profile: ProfileData): {
  percent: number;
  isComplete: boolean;
} {
  const mandatoryChecks = [
    Boolean(profile.fullName.trim()),
    Boolean(profile.country.trim()),
    Boolean(profile.state.trim()),
    Boolean(profile.city.trim()),
    Boolean(profile.pinCode.trim()),
    profile.isAdultConfirmed,
    Boolean(profile.designation.trim()),
    Boolean(profile.qualification.trim()),
    profile.workExperienceType === "Fresher" ||
      profile.workExperienceType === "Experienced",
    profile.skills.length > 0,
    Boolean(profile.primaryVideo),
    profile.secondaryVideos.some(Boolean),
  ];
  const filled = mandatoryChecks.filter(Boolean).length;
  const percent = Math.round((filled / mandatoryChecks.length) * 100);
  const mandatoryComplete = mandatoryChecks.every(Boolean);
  return { percent, isComplete: mandatoryComplete };
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
