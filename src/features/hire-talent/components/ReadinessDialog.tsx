"use client";

import { useState } from "react";
import type { HireTalentApi } from "../hooks/useHireTalent";
import { errorMessage } from "../services/errors";
import { READINESS_LABELS } from "../services/ownerAdapters";
import { saveReadinessItems } from "../services/profileService";
import { HIRER_DESIGNATIONS, LIMITS, PREFERRED_LOCATIONS } from "../data/options";
import type { ReadinessItem } from "../types";
import { btnPrimary, btnSecondary, Dialog, ErrorBanner, Field, inputClass, SuggestInput } from "./ui";

/** Inline prompt for ONLY the missing RE-01 items needed by the current action. */
export function ReadinessDialog({
  api,
  missing,
  onClose,
  onSaved,
}: {
  api: HireTalentApi;
  missing: ReadinessItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { facts, commit } = api;
  const [values, setValues] = useState({
    fullName: facts.fullName,
    location: facts.location,
    designation: facts.designation,
    isAdultConfirmed: facts.isAdultConfirmed,
  });
  const [error, setError] = useState("");

  function save() {
    setError("");
    try {
      commit((s) => saveReadinessItems(s, facts, values));
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Dialog
      title="A few details first"
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Not now
          </button>
          <button type="button" className={btnPrimary} onClick={save}>
            Save &amp; continue
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-[#3d5856]">This action needs: {missing.map((m) => READINESS_LABELS[m]).join(", ")}.</p>
        {error && <ErrorBanner message={error} />}
        {missing.includes("fullName") && (
          <Field id="rd-name" label="Full name">
            <input id="rd-name" className={inputClass()} maxLength={LIMITS.fullName} value={values.fullName} onChange={(e) => setValues({ ...values, fullName: e.target.value })} />
          </Field>
        )}
        {missing.includes("location") && (
          <Field id="rd-loc" label="PIN code or location">
            <SuggestInput id="rd-loc" value={values.location} onChange={(v) => setValues({ ...values, location: v })} options={PREFERRED_LOCATIONS} placeholder="e.g. 560068 or Bengaluru" maxLength={LIMITS.location} />
          </Field>
        )}
        {missing.includes("designation") && (
          <Field id="rd-role" label="Current designation / role">
            <SuggestInput id="rd-role" value={values.designation} onChange={(v) => setValues({ ...values, designation: v })} options={HIRER_DESIGNATIONS} placeholder="e.g. Founder" maxLength={LIMITS.designation} />
          </Field>
        )}
        {missing.includes("age") && (
          <label className="flex cursor-pointer items-start gap-2 text-sm font-semibold text-[#183638]">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#176b5b]" checked={values.isAdultConfirmed} onChange={(e) => setValues({ ...values, isAdultConfirmed: e.target.checked })} />I confirm that I am 18 years of age or older.
          </label>
        )}
        <p className="text-[11px] text-[#657d7b]">Saved to your hiring profile’s professional details.</p>
      </div>
    </Dialog>
  );
}
