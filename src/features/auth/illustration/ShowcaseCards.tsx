import React from "react";
import { BuildingIcon, PlayIcon, SparkleIcon } from "../components/icons";

/**
 * The six product cards around the emblem. They sit on a fixed 640 × 392 stage
 * in two aligned columns (left edge 0, right edge 640) and three rows, so they
 * never overlap the centre however the stage is scaled.
 *
 * The content mirrors real platform data so the panel reads like the product:
 * the course is "Python from Scratch" (src/lib/courses-data.ts), the job is
 * vacancy 1004 and the hiring card is vacancy 1001 (find-a-job vacancies), and
 * the shortlisted people are candidates from hire-talent mockCandidates.
 */
export const STAGE = { width: 640, height: 404, centerY: 222 } as const;
const COLUMN_WIDTH = 208;
const ROWS = [
  { top: 0, height: 146 },
  { top: 170, height: 104 },
  { top: 300, height: 104 },
] as const;

const MUTED = "text-[#5F6E68]";

function Card({
  side,
  row,
  className = "",
  children,
}: {
  side: "left" | "right";
  row: 0 | 1 | 2;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`absolute box-border flex flex-col rounded-2xl bg-white p-3 text-[#13201C] shadow-[0_18px_40px_rgba(4,30,22,0.4)] ${className}`}
      style={{
        width: COLUMN_WIDTH,
        top: ROWS[row].top,
        height: ROWS[row].height,
        [side]: 0,
      }}
    >
      {children}
    </div>
  );
}

function CourseCard() {
  return (
    <Card side="left" row={0} className="justify-between">
      {/* Course cover: the course colour with a line of code from its first lesson */}
      <div className="relative flex h-[58px] items-center overflow-hidden rounded-[10px] bg-[#345B89] px-3">
        <pre className="m-0 font-mono text-[10px] leading-[1.45] text-[#DCE7F5]">
          <span className="text-[#9FC2EC]">score</span> = <span className="text-[#FFC56E]">8</span>
          {"\n"}
          <span className="text-[#F2A7C3]">if</span> score &gt; <span className="text-[#FFC56E]">5</span>:{"\n"}
          {"  "}print(<span className="text-[#A8E0C2]">&quot;Pass&quot;</span>)
        </pre>
        <span className="absolute right-2 top-2 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.4px] text-white">
          PYTHON
        </span>
        <span className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-white">
          <PlayIcon size={10} color="#345B89" />
        </span>
      </div>
      <div>
        <div className="text-[13px] font-bold leading-tight">Python from Scratch</div>
        <div className={`mt-0.5 text-[11px] ${MUTED}`}>Asha Paul · 32 lessons</div>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-[5px] flex-1 overflow-hidden rounded-[3px] bg-[#E6EFEA]">
            <div className="h-full w-[34%] bg-[#1F6F52]" />
          </div>
          <span className="text-[11px] font-bold text-[#1F6F52]">34%</span>
        </div>
      </div>
    </Card>
  );
}

function AiResumeCard() {
  return (
    <Card side="right" row={0} className="justify-between">
      <div className="flex items-center gap-2">
        <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#FFF1D6]">
          <SparkleIcon />
        </div>
        <div className="flex-1 text-[13px] font-bold">AI Resume</div>
        <div className="rounded-full bg-[#E3F1EA] px-2 py-[3px] text-[10px] font-bold text-[#1F6F52]">Ready</div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="h-1.5 w-[70%] rounded-[3px] bg-[#13201C] opacity-75" />
        <div className="h-[5px] w-full rounded-[3px] bg-[#E1E7E3]" />
        <div className="h-[5px] w-[88%] rounded-[3px] bg-[#E1E7E3]" />
        <div className="h-[5px] w-[62%] rounded-[3px] bg-[#E1E7E3]" />
      </div>
      <div className={`text-[11px] ${MUTED}`}>Generated from your profile</div>
    </Card>
  );
}

function ProfileCard() {
  return (
    <Card side="left" row={1} className="justify-center gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#FFC56E] text-[13px] font-extrabold text-[#3A2A08]">
          PS
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">Priya S.</div>
          <div className={`text-[11px] ${MUTED}`}>Product Designer</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-[5px]">
        {["Figma", "React", "UX research"].map((skill) => (
          <span key={skill} className="rounded-md bg-[#F1F4F2] px-[7px] py-[3px] text-[10px] font-semibold">
            {skill}
          </span>
        ))}
      </div>
    </Card>
  );
}

function JobCard() {
  return (
    <Card side="right" row={1} className="justify-center gap-2.5">
      <div className="flex items-center gap-2.5">
        {/* Company logo (Northstar Labs) */}
        <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-[#1E3A5F] font-[family-name:var(--font-auth-heading)] text-[12px] font-extrabold tracking-[0.3px] text-white">
          NL
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-bold">Frontend Developer</div>
          <div className={`truncate text-[11px] ${MUTED}`}>Northstar Labs · Bengaluru</div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="whitespace-nowrap text-[11px] text-[#44544D]">
          <span className="font-bold text-[#13201C]">₹6–9 LPA</span> · Hybrid
        </div>
        <div className="rounded-lg bg-[#1F6F52] px-3 py-1.5 text-[11px] font-bold text-white">Apply</div>
      </div>
    </Card>
  );
}

function VideoResumeCard() {
  return (
    <Card side="left" row={2} className="flex-row items-center gap-2.5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#0C3A2E]">
        <PlayIcon color="#FFC56E" />
      </div>
      <div>
        <div className="text-xs font-bold">Video resume</div>
        <div className={`text-[11px] ${MUTED}`}>1:24 · on your profile</div>
      </div>
    </Card>
  );
}

/** Shortlisted candidates, shown as initials avatars the way an applicant tracker would. */
const SHORTLISTED = [
  { initials: "AR", bg: "#E7E1F7", fg: "#4A3B7A" },
  { initials: "MS", bg: "#FCE3D6", fg: "#8A4B1F" },
  { initials: "KP", bg: "#DCEBF6", fg: "#1F4E6B" },
];

function HiringCard() {
  return (
    <Card side="right" row={2} className="justify-center gap-2">
      <div className="flex items-center gap-2.5">
        <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[#E3F1EA]">
          <BuildingIcon size={15} color="#1F6F52" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-xs font-bold">Greenfield Academy</div>
          <div className={`truncate text-[11px] ${MUTED}`}>Hiring · Maths Teacher</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex">
          {SHORTLISTED.map((person, index) => (
            <span
              key={person.initials}
              className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold ${
                index > 0 ? "-ml-1.5" : ""
              }`}
              style={{ background: person.bg, color: person.fg }}
            >
              {person.initials}
            </span>
          ))}
        </div>
        <div className={`truncate text-[11px] ${MUTED}`}>
          <span className="font-semibold text-[#13201C]">6</span> shortlisted
        </div>
      </div>
    </Card>
  );
}

export function ShowcaseCards() {
  return (
    <>
      <CourseCard />
      <AiResumeCard />
      <ProfileCard />
      <JobCard />
      <VideoResumeCard />
      <HiringCard />
    </>
  );
}
