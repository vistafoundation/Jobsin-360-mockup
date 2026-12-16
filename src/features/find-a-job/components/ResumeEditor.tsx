"use client";

import { useState } from "react";
import type { ResumeData, ResumeExperienceEntry } from "../types";
import { linesToList, makeId } from "../utils/format";
import { SkillsInput } from "./SkillsInput";
import { Field, inputClass } from "./ui";

interface ResumeEditorProps {
  resume: ResumeData;
  /** Called on every change — edits are auto-saved. */
  onChange: (resume: ResumeData) => void;
}

export function ResumeEditor({ resume, onChange }: ResumeEditorProps) {
  function patch(fields: Partial<ResumeData>) {
    onChange({ ...resume, ...fields, edited: true, updatedAt: new Date().toISOString() });
  }

  function patchExperience(id: string, fields: Partial<ResumeExperienceEntry>) {
    patch({
      experience: resume.experience.map((e) => (e.id === id ? { ...e, ...fields } : e)),
    });
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#dce6e3] bg-white p-4 sm:p-5">
      <p className="rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3.5 py-2 text-xs text-[#566e6b]">
        ✏️ Edit any section below. Changes are saved automatically.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="reName" label="Full Name">
          <input
            id="reName"
            className={inputClass()}
            value={resume.fullName}
            maxLength={60}
            onChange={(e) => patch({ fullName: e.target.value })}
          />
        </Field>
        <Field id="reHeadline" label="Headline / Role">
          <input
            id="reHeadline"
            className={inputClass()}
            value={resume.headline}
            maxLength={80}
            onChange={(e) => patch({ headline: e.target.value })}
          />
        </Field>
        <Field id="reLocation" label="Location">
          <input
            id="reLocation"
            className={inputClass()}
            value={resume.location}
            maxLength={80}
            onChange={(e) => patch({ location: e.target.value })}
          />
        </Field>
        <Field id="rePhone" label="Phone">
          <input
            id="rePhone"
            type="tel"
            className={inputClass()}
            value={resume.phone}
            maxLength={20}
            placeholder="+91 98765 43210"
            onChange={(e) => patch({ phone: e.target.value })}
          />
        </Field>
        <Field id="reEmail" label="Email" className="md:col-span-2">
          <input
            id="reEmail"
            type="email"
            className={inputClass()}
            value={resume.email}
            maxLength={80}
            placeholder="you@example.com"
            onChange={(e) => patch({ email: e.target.value })}
          />
        </Field>
      </div>

      <Field id="reSummary" label="Professional Summary">
        <textarea
          id="reSummary"
          rows={4}
          maxLength={600}
          className={`${inputClass()} resize-y`}
          value={resume.summary}
          onChange={(e) => patch({ summary: e.target.value })}
        />
      </Field>

      <div>
        <label htmlFor="reSkills" className="mb-1 block text-xs font-bold text-[#183638]">
          Key Skills
        </label>
        <SkillsInput id="reSkills" skills={resume.skills} onChange={(skills) => patch({ skills })} />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-[#183638]">Experience</span>
          <button
            type="button"
            onClick={() =>
              patch({
                experience: [
                  ...resume.experience,
                  { id: makeId("exp"), title: "", organization: "", period: "", bullets: [] },
                ],
              })
            }
            className="cursor-pointer rounded-lg border border-[#cbdad7] bg-white px-2.5 py-1 text-xs font-semibold text-[#176b5b] hover:bg-[#eaf5f1]"
          >
            + Add entry
          </button>
        </div>
        <div className="space-y-3">
          {resume.experience.map((exp, index) => (
            <div key={exp.id} className="rounded-xl border border-[#e3ece9] p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field id={`${exp.id}-title`} label="Title">
                  <input
                    id={`${exp.id}-title`}
                    className={inputClass()}
                    value={exp.title}
                    onChange={(e) => patchExperience(exp.id, { title: e.target.value })}
                  />
                </Field>
                <Field id={`${exp.id}-org`} label="Organization">
                  <input
                    id={`${exp.id}-org`}
                    className={inputClass()}
                    value={exp.organization}
                    onChange={(e) => patchExperience(exp.id, { organization: e.target.value })}
                  />
                </Field>
                <Field id={`${exp.id}-period`} label="Period">
                  <input
                    id={`${exp.id}-period`}
                    className={inputClass()}
                    value={exp.period}
                    placeholder="e.g. 2022 – Present"
                    onChange={(e) => patchExperience(exp.id, { period: e.target.value })}
                  />
                </Field>
              </div>
              <BulletsTextarea
                id={`${exp.id}-bullets`}
                initial={exp.bullets}
                onChange={(bullets) => patchExperience(exp.id, { bullets })}
              />
              <button
                type="button"
                onClick={() =>
                  patch({ experience: resume.experience.filter((e) => e.id !== exp.id) })
                }
                className="mt-2 cursor-pointer text-[11px] font-semibold text-[#a52b2b] hover:underline"
                aria-label={`Remove experience entry ${index + 1}`}
              >
                Remove entry
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="reEducation" label="Education">
          <input
            id="reEducation"
            className={inputClass()}
            value={resume.education}
            maxLength={120}
            onChange={(e) => patch({ education: e.target.value })}
          />
        </Field>
        <Field id="reObjective" label="Job Preferences line">
          <input
            id="reObjective"
            className={inputClass()}
            value={resume.careerObjective}
            maxLength={300}
            onChange={(e) => patch({ careerObjective: e.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}

/** Keeps raw text locally so blank lines can be typed; stores clean bullets. */
function BulletsTextarea({
  id,
  initial,
  onChange,
}: {
  id: string;
  initial: string[];
  onChange: (bullets: string[]) => void;
}) {
  const [text, setText] = useState(() => initial.join("\n"));
  return (
    <Field id={id} label="Highlights (one per line)" className="mt-3">
      <textarea
        id={id}
        rows={3}
        className={`${inputClass()} resize-y`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(linesToList(e.target.value));
        }}
      />
    </Field>
  );
}
