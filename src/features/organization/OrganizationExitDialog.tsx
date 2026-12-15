"use client";

import { useEffect, useId, useRef, useState } from "react";

export function OrganizationExitDialog({ name, action, onCancel, onConfirm }: {
  name: string;
  action: "leave" | "delete";
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const hintId = useId();
  const [error, setError] = useState("");
  const deleting = action === "delete";
  const buttonLabel = deleting ? "Delete organization" : "Leave organization";

  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    element?.showModal();
    cancel.current?.focus();
    return () => {
      element?.close();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  return <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={hintId}
    className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/55"
    onCancel={event => { event.preventDefault(); onCancel(); }}>
    <h2 id={titleId} className="mb-3 text-xl font-bold">{deleting ? "Delete" : "Leave"} {name}?</h2>
    <p id={hintId} className="text-sm leading-6 text-slate-700">
      {deleting
        ? "Everyone, including you, will lose access to this workspace, its tasks, messages, and work credits."
        : "You’ll lose access to this workspace, its tasks, messages, and work credits. You’ll need to rejoin to regain access."}
    </p>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      <button ref={cancel} type="button" onClick={onCancel}
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Cancel</button>
      <button type="button" className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
        onClick={() => {
          try { onConfirm(); }
          catch (err) { setError(err instanceof Error ? err.message : "Could not update organization access."); }
        }}>{buttonLabel}</button>
    </div>
  </dialog>;
}
