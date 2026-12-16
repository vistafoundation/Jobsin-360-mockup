"use client";

import type { ResumeData } from "../types";
import { initialsOf } from "../utils/format";

/** Read-only, ATS-style resume preview. */
export function ResumeDocument({ resume }: { resume: ResumeData }) {
  const contact = [
    resume.location && `📍 ${resume.location}`,
    resume.phone && `📞 ${resume.phone}`,
    resume.email && `✉ ${resume.email}`,
  ].filter(Boolean);

  return (
    <article
      aria-label="Resume preview"
      className="rounded-2xl border border-[#dce6e3] bg-[#fafcfb] p-4 sm:p-6"
    >
      <header className="flex flex-col gap-4 border-b border-[#dce6e3] pb-4 sm:flex-row sm:items-center">
        {resume.photoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local data URL
          <img
            src={resume.photoDataUrl}
            alt={resume.fullName || "Profile photo"}
            className="h-20 w-20 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#d6ebe5] text-xl font-bold text-[#103438]">
            {initialsOf(resume.fullName)}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="break-words text-2xl font-bold text-[#183638]">
            {resume.fullName || "Your Name"}
          </h2>
          <p className="text-sm font-semibold text-[#176b5b]">{resume.headline}</p>
          {contact.length > 0 && (
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[#657d7b]">
              {contact.map((c) => (
                <span key={c as string} className="break-all">
                  {c}
                </span>
              ))}
            </p>
          )}
        </div>
      </header>

      <div className="mt-4 space-y-5 text-sm text-[#183638]">
        <ResumeSection title="Professional Summary">
          <p className="leading-relaxed">{resume.summary || "—"}</p>
        </ResumeSection>

        {resume.skills.length > 0 && (
          <ResumeSection title="Key Skills">
            <div className="flex flex-wrap gap-1.5">
              {resume.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-[#e8f5ef] px-2.5 py-0.5 text-xs font-semibold text-[#176b5b]"
                >
                  {s}
                </span>
              ))}
            </div>
          </ResumeSection>
        )}

        {resume.experience.length > 0 && (
          <ResumeSection title="Experience">
            <ul className="space-y-3">
              {resume.experience.map((exp) => (
                <li key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span>
                      <b>{exp.title}</b>
                      {exp.organization && <> · {exp.organization}</>}
                    </span>
                    {exp.period && <span className="text-xs text-[#657d7b]">{exp.period}</span>}
                  </div>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-[#38504d]">
                      {exp.bullets.map((b, i) => (
                        <li key={`${exp.id}-${i}`}>{b}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </ResumeSection>
        )}

        {resume.education && (
          <ResumeSection title="Education">
            <p>{resume.education}</p>
          </ResumeSection>
        )}

        {resume.careerObjective && (
          <ResumeSection title="Job Preferences">
            <p className="text-[13px] text-[#38504d]">{resume.careerObjective}</p>
          </ResumeSection>
        )}
      </div>
    </article>
  );
}

function ResumeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#657d7b]">{title}</h3>
      {children}
    </section>
  );
}
