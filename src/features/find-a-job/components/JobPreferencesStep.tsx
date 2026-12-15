"use client";

import {
  AVAILABILITY_OPTIONS,
  INDUSTRIES,
  JOB_TYPES,
  LIMITS,
  PREFERRED_LOCATIONS,
  WORK_MODES,
} from "../data/options";
import type { FieldErrors, JobPreferences } from "../types";
import { Field, inputClass, SectionCard, SelectInput, SuggestInput } from "./ui";

interface JobPreferencesStepProps {
  preferences: JobPreferences;
  errors: FieldErrors<JobPreferences>;
  onPatch: (fields: Partial<JobPreferences>) => void;
}

export function JobPreferencesStep({ preferences, errors, onPatch }: JobPreferencesStepProps) {
  return (
    <SectionCard
      icon="🎯"
      title="2. Job Preferences"
      badge="optional"
      description="Tell us what you are looking for so we can tailor your resume and job matches. You can skip this step."
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field id="fjDesiredRole" label="What job are you looking for?">
          <SuggestInput
            id="fjDesiredRole"
            icon="🔍"
            value={preferences.desiredRole}
            maxLength={LIMITS.desiredRole}
            onChange={(v) => onPatch({ desiredRole: v })}
            options={[
              "Teacher",
              "Video Editor",
              "Accountant",
              "Software Engineer",
              "Content Writer",
              "Sales Executive",
              "Customer Support",
              "Data Analyst",
            ]}
            placeholder="e.g. Teacher, Video Editor, Accountant"
          />
        </Field>

        <Field id="fjIndustry" label="Preferred Industry">
          <SelectInput
            id="fjIndustry"
            value={preferences.preferredIndustry}
            onChange={(v) => onPatch({ preferredIndustry: v })}
            options={INDUSTRIES}
            placeholder="Select industry"
          />
        </Field>

        <Field id="fjPrefLocation" label="Preferred Location">
          <SuggestInput
            id="fjPrefLocation"
            icon="📍"
            value={preferences.preferredLocation}
            maxLength={LIMITS.location}
            onChange={(v) => onPatch({ preferredLocation: v })}
            options={PREFERRED_LOCATIONS}
            placeholder="Select location"
          />
        </Field>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field id="fjJobType" label="Job Type">
          <SelectInput
            id="fjJobType"
            value={preferences.jobType}
            onChange={(v) => onPatch({ jobType: v })}
            options={JOB_TYPES}
            placeholder="Select job type"
          />
        </Field>

        <Field id="fjWorkMode" label="Work Mode">
          <SelectInput
            id="fjWorkMode"
            value={preferences.workMode}
            onChange={(v) => onPatch({ workMode: v })}
            options={WORK_MODES}
            placeholder="Select work mode"
          />
        </Field>

        <Field id="fjSalary" label="Expected Salary" error={errors.expectedSalary}>
          <div className="relative">
            <span
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#657d7b]"
              aria-hidden="true"
            >
              ₹
            </span>
            <input
              id="fjSalary"
              type="text"
              inputMode="text"
              maxLength={LIMITS.expectedSalary}
              placeholder="e.g. 30,000 per month"
              value={preferences.expectedSalary}
              aria-invalid={Boolean(errors.expectedSalary) || undefined}
              aria-describedby={errors.expectedSalary ? "fjSalary-error" : undefined}
              onChange={(e) => onPatch({ expectedSalary: e.target.value })}
              className={`${inputClass(Boolean(errors.expectedSalary))} pl-7`}
            />
          </div>
        </Field>

        <Field id="fjAvailability" label="Availability">
          <SuggestInput
            id="fjAvailability"
            icon="📅"
            value={preferences.availability}
            maxLength={LIMITS.availability}
            onChange={(v) => onPatch({ availability: v })}
            options={AVAILABILITY_OPTIONS}
            placeholder="Select or enter notice period"
          />
        </Field>
      </div>
    </SectionCard>
  );
}
