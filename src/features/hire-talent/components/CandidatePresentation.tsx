"use client";

import { useState } from "react";
import { AiResumePreview, RESUME_TEMPLATES } from "@/components/AiResumeTemplates";
import { PortfolioView } from "@/components/PortfolioView";
import { EMPTY_PROFILE_DATA } from "@/lib/sample-profile";
import type { ProfileData } from "@/types/profile";
import type { TalentCandidate } from "../data/mockCandidates";
import { btnSmall } from "./ui";

const ignoreChanges = () => {};

export function CandidatePresentation({ candidate }: { candidate: TalentCandidate }) {
  const [preview, setPreview] = useState<"portfolio" | "resume" | null>(null);
  const { portfolio, resume: resumeTemplate } = candidate.sharedPresentation ?? {};
  const details = candidate.details;
  const resume = candidate.resume;
  // Whitelist the same professional data already available in this candidate view.
  // Direct-contact fields, social links, and private My Profile records stay separate.
  const profile: ProfileData = {
    ...EMPTY_PROFILE_DATA,
    fullName: details.fullName,
    designation: details.designation,
    location: details.location,
    qualification: resume.education || details.qualification,
    workExperienceType: details.workExperienceType,
    totalExperience: details.totalExperience,
    currentCompany: details.currentCompany,
    yearsCount: candidate.years,
    skills: resume.skills,
    summary: resume.summary,
    journey: resume.experience.map(entry => ({
      id: entry.id, period: entry.period, title: entry.title,
      organization: entry.organization, description: entry.bullets.join("\n"),
    })),
  };

  return <section className="rounded-2xl border border-[#dce6e3] p-4">
    <h3 className="text-sm font-bold text-[#1e3a5f]">Portfolio and résumé</h3>
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {portfolio ? <button type="button" className={btnSmall} aria-expanded={preview === "portfolio"}
        onClick={() => setPreview(preview === "portfolio" ? null : "portfolio")}>View portfolio</button>
        : <p className="text-xs text-[#657d7b]">No portfolio shared.</p>}
      {resumeTemplate ? <button type="button" className={btnSmall} aria-expanded={preview === "resume"}
        onClick={() => setPreview(preview === "resume" ? null : "resume")}>View résumé</button>
        : <p className="text-xs text-[#657d7b]">No résumé template shared.</p>}
    </div>
    {preview === "portfolio" && portfolio && (
      <div aria-label="Candidate portfolio preview"
        className="relative mt-4 max-h-[65vh] overflow-auto rounded-xl border border-slate-200 [&_button]:hidden [&_a]:pointer-events-none">
        <PortfolioView profile={profile} template={portfolio} theme="light" readOnly
          onTemplateChange={ignoreChanges} onThemeChange={ignoreChanges} onEditProfile={ignoreChanges} onOpenResume={ignoreChanges} />
      </div>
    )}
    {preview === "resume" && resumeTemplate && (
      <div aria-label="Candidate résumé preview" className="mt-4 max-h-[65vh] overflow-auto rounded-xl border border-slate-200 p-3">
        <p className="mb-2 text-xs font-semibold text-[#3d5856]">{RESUME_TEMPLATES.find(template => template.id === resumeTemplate)?.name}</p>
        <AiResumePreview profile={profile} template={resumeTemplate} />
      </div>
    )}
  </section>;
}
