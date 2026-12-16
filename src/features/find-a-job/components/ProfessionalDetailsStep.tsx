"use client";

import { useState } from "react";
import {
  DESIGNATION_SUGGESTIONS,
  EXPERIENCE_RANGES,
  LIMITS,
  QUALIFICATIONS,
} from "../data/options";
import type { FieldErrors, ProfessionalDetails } from "../types";
import { PhotoUpload } from "./PhotoUpload";
import { SkillsInput } from "./SkillsInput";
import {
  Field,
  inputClass,
  OptionalMark,
  RequiredMark,
  SectionCard,
  SelectInput,
  SuggestInput,
} from "./ui";

interface ProfessionalDetailsStepProps {
  details: ProfessionalDetails;
  errors: FieldErrors<ProfessionalDetails>;
  /** Show every error (after the user pressed Next). */
  showAllErrors: boolean;
  onPatch: (fields: Partial<ProfessionalDetails>) => void;
  onMessage: (message: string) => void;
}

export function ProfessionalDetailsStep({
  details,
  errors,
  showAllErrors,
  onPatch,
  onMessage,
}: ProfessionalDetailsStepProps) {
  const [touched, setTouched] = useState<Partial<Record<keyof ProfessionalDetails, boolean>>>({});

  const touch = (key: keyof ProfessionalDetails) =>
    setTouched((t) => (t[key] ? t : { ...t, [key]: true }));

  const err = (key: keyof ProfessionalDetails) =>
    showAllErrors || touched[key] ? errors[key] : undefined;

  return (
    <SectionCard
      icon="💼"
      title="1. Professional Details"
      badge="mandatory"
      description="Fields marked * are required to generate your AI resume."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="fjFullName" label={<>Full Name <RequiredMark /></>} error={err("fullName")}>
          <input
            id="fjFullName"
            type="text"
            autoComplete="name"
            maxLength={LIMITS.fullName}
            placeholder="Enter your full name"
            value={details.fullName}
            aria-invalid={Boolean(err("fullName")) || undefined}
            aria-describedby={err("fullName") ? "fjFullName-error" : undefined}
            onChange={(e) => onPatch({ fullName: e.target.value })}
            onBlur={() => touch("fullName")}
            className={inputClass(Boolean(err("fullName")))}
          />
        </Field>

        <Field
          id="fjLocation"
          label={<>PIN Code or Location <RequiredMark /></>}
          error={err("location")}
        >
          <input
            id="fjLocation"
            type="text"
            autoComplete="postal-code"
            maxLength={LIMITS.location}
            placeholder="Enter PIN code or location (e.g. 560068, Bengaluru)"
            value={details.location}
            aria-invalid={Boolean(err("location")) || undefined}
            aria-describedby={err("location") ? "fjLocation-error" : undefined}
            onChange={(e) => onPatch({ location: e.target.value })}
            onBlur={() => touch("location")}
            className={inputClass(Boolean(err("location")))}
          />
        </Field>
      </div>

      <div className="mt-4">
        <label className="flex cursor-pointer items-start gap-2 text-sm font-semibold text-[#183638]">
          <input
            id="fjAdult"
            type="checkbox"
            checked={details.isAdultConfirmed}
            onChange={(e) => {
              onPatch({ isAdultConfirmed: e.target.checked });
              touch("isAdultConfirmed");
            }}
            aria-invalid={Boolean(err("isAdultConfirmed")) || undefined}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#2563eb]"
          />
          <span>
            I confirm that I am 18 years of age or older. <RequiredMark />
          </span>
        </label>
        {err("isAdultConfirmed") && (
          <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">
            {err("isAdultConfirmed")}
          </p>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          id="fjDesignation"
          label={<>What do you currently do? (Designation / Role) <RequiredMark /></>}
          error={err("designation")}
        >
          <div onBlur={() => touch("designation")}>
            <SuggestInput
              id="fjDesignation"
              icon="🧑‍💼"
              value={details.designation}
              maxLength={LIMITS.designation}
              onChange={(v) => onPatch({ designation: v })}
              options={DESIGNATION_SUGGESTIONS}
              placeholder="e.g. Software Engineer, Teacher, Freelancer"
              hasError={Boolean(err("designation"))}
            />
          </div>
        </Field>

        <Field
          id="fjQualification"
          label={<>Highest Educational Qualification <RequiredMark /></>}
          error={err("qualification")}
        >
          <div onBlur={() => touch("qualification")}>
            <SelectInput
              id="fjQualification"
              value={details.qualification}
              onChange={(v) => {
                onPatch({ qualification: v });
                touch("qualification");
              }}
              options={QUALIFICATIONS}
              placeholder="Select qualification"
              hasError={Boolean(err("qualification"))}
            />
          </div>
        </Field>

        <fieldset>
          <legend className="mb-1.5 block text-xs font-bold text-[#183638]">
            Work Experience <RequiredMark />
          </legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1.5 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                id="fjExpFresher"
                type="radio"
                name="fjWorkExp"
                checked={details.workExperienceType === "Fresher"}
                onChange={() => {
                  onPatch({ workExperienceType: "Fresher", totalExperience: "" });
                  touch("workExperienceType");
                }}
                className="h-4 w-4 cursor-pointer accent-[#2563eb]"
              />
              <span>
                <b>Fresher</b> (No work experience)
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="fjWorkExp"
                checked={details.workExperienceType === "Experienced"}
                onChange={() => {
                  onPatch({ workExperienceType: "Experienced" });
                  touch("workExperienceType");
                }}
                className="h-4 w-4 cursor-pointer accent-[#2563eb]"
              />
              <b>Experienced</b>
            </label>
          </div>
          {err("workExperienceType") && (
            <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">
              {err("workExperienceType")}
            </p>
          )}
        </fieldset>

        <Field
          id="fjTotalExp"
          label={
            <>
              Total Experience{" "}
              {details.workExperienceType === "Experienced" && <RequiredMark />}
            </>
          }
          error={err("totalExperience")}
          hint={
            details.workExperienceType === "Fresher"
              ? "Not required for freshers."
              : undefined
          }
        >
          <div onBlur={() => touch("totalExperience")}>
            <select
              id="fjTotalExp"
              value={details.totalExperience}
              disabled={details.workExperienceType === "Fresher"}
              aria-invalid={Boolean(err("totalExperience")) || undefined}
              onChange={(e) => {
                onPatch({ totalExperience: e.target.value });
                touch("totalExperience");
              }}
              className={`${inputClass(Boolean(err("totalExperience")))} cursor-pointer disabled:cursor-not-allowed disabled:bg-[#f4f8f7] ${
                details.totalExperience ? "" : "text-[#8ca09d]"
              }`}
            >
              <option value="">Select experience</option>
              {EXPERIENCE_RANGES.map((r) => (
                <option key={r} value={r} className="text-[#183638]">
                  {r}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <Field id="fjCompany" label={<>Current / Previous Company <OptionalMark /></>}>
          <input
            id="fjCompany"
            type="text"
            autoComplete="organization"
            maxLength={LIMITS.company}
            placeholder="Enter company or organization name"
            value={details.currentCompany}
            onChange={(e) => onPatch({ currentCompany: e.target.value })}
            className={inputClass()}
          />
        </Field>

        <div>
          <label htmlFor="fjSkills" className="mb-1 block text-xs font-bold text-[#183638]">
            Key Skills / Expertise <RequiredMark />
          </label>
          <SkillsInput
            id="fjSkills"
            skills={details.skills}
            onChange={(skills) => {
              onPatch({ skills });
              touch("skills");
            }}
            onBlur={() => touch("skills")}
            hasError={Boolean(err("skills"))}
          />
          {err("skills") && (
            <p id="fjSkills-error" role="alert" className="mt-0.5 text-[11px] font-semibold text-[#c63636]">
              {err("skills")}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="md:col-span-7">
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="fjSummary" className="text-xs font-bold text-[#183638]">
              Professional Summary <OptionalMark />
            </label>
          </div>
          <textarea
            id="fjSummary"
            maxLength={LIMITS.summary}
            rows={4}
            placeholder="A short summary about your professional background, skills and interests..."
            value={details.summary}
            onChange={(e) => onPatch({ summary: e.target.value })}
            className={`${inputClass(Boolean(err("summary")))} min-h-[118px] resize-y`}
          />
          <div className="mt-0.5 flex justify-between text-[11px] text-[#657d7b]">
            <span>Leave blank and AI will write one for you.</span>
            <span>
              {details.summary.length} / {LIMITS.summary}
            </span>
          </div>
        </div>

        <div className="md:col-span-5">
          <PhotoUpload
            photoDataUrl={details.photoDataUrl}
            onChange={(photoDataUrl) => onPatch({ photoDataUrl })}
            onMessage={onMessage}
          />
        </div>
      </div>
    </SectionCard>
  );
}
