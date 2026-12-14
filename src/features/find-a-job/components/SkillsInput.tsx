"use client";

import { useState } from "react";
import { LIMITS, SKILL_SUGGESTIONS } from "../data/options";
import { validateNewSkill } from "../utils/validation";

interface SkillsInputProps {
  id: string;
  skills: string[];
  onChange: (skills: string[]) => void;
  hasError?: boolean;
  onBlur?: () => void;
}

export function SkillsInput({ id, skills, onChange, hasError, onBlur }: SkillsInputProps) {
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState("");

  function addSkill(raw: string) {
    const value = raw.trim().replace(/,$/, "").trim();
    if (!value) return;
    const error = validateNewSkill(value, skills);
    if (error) {
      setLocalError(error);
      return;
    }
    onChange([...skills, value]);
    setDraft("");
    setLocalError("");
  }

  function removeSkill(skill: string) {
    onChange(skills.filter((s) => s !== skill));
    setLocalError("");
  }

  const suggestions = SKILL_SUGGESTIONS.filter(
    (s) => !skills.some((k) => k.toLowerCase() === s.toLowerCase())
  );

  return (
    <div>
      <div
        className={`flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-[9px] border bg-white p-2 focus-within:border-[#176b5b] ${
          hasError ? "border-[#c63636]" : "border-[#cbdad7]"
        }`}
      >
        <span className="text-sm" aria-hidden="true">
          🏷️
        </span>
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1 rounded-md border border-[#cbdad7] bg-[#f4f8f7] px-2 py-0.5 text-xs font-semibold text-[#183638]"
          >
            <span>{skill}</span>
            <button
              type="button"
              onClick={() => removeSkill(skill)}
              className="cursor-pointer text-[#657d7b] hover:text-[#a52b2b]"
              aria-label={`Remove ${skill}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          list={`${id}-options`}
          value={draft}
          maxLength={LIMITS.skill + 1}
          disabled={skills.length >= LIMITS.maxSkills}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? `${id}-error` : undefined}
          onChange={(e) => {
            const value = e.target.value;
            setLocalError("");
            // Picking a datalist option or typing a comma commits the skill.
            if (value.endsWith(",")) {
              addSkill(value);
            } else if (SKILL_SUGGESTIONS.includes(value)) {
              addSkill(value);
            } else {
              setDraft(value);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill(draft);
            } else if (e.key === "Backspace" && !draft && skills.length) {
              removeSkill(skills[skills.length - 1]);
            }
          }}
          onBlur={() => {
            if (draft.trim()) addSkill(draft);
            onBlur?.();
          }}
          placeholder={
            skills.length >= LIMITS.maxSkills
              ? "Skill limit reached"
              : skills.length
                ? "Add more…"
                : "Type a skill and press Enter"
          }
          className="min-w-[140px] flex-1 border-0 bg-transparent px-1 py-0.5 text-sm text-[#183638] placeholder:text-[#8ca09d] focus:outline-none"
        />
        <datalist id={`${id}-options`}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <div className="mt-1 flex justify-between gap-2 text-[11px]">
        <span className={localError ? "font-semibold text-[#c63636]" : "text-[#657d7b]"}>
          {localError || "Press Enter or comma to add a skill."}
        </span>
        <span className="shrink-0 text-[#657d7b]">
          {skills.length} / {LIMITS.maxSkills}
        </span>
      </div>
    </div>
  );
}
