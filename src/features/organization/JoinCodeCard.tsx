"use client";

import { useState } from "react";
import { ensureJoinCode, regenerateJoinCode } from "./model";
import { CopyIcon, RefreshIcon } from "./ui";

/**
 * Owner-only card on the People tab: the organization's join code, with Copy and
 * "Make new code". People who enter the code send a join request; the owner still
 * approves it and sets the role under Member requests.
 */
export function JoinCodeCard({ id }: { id: string }) {
  // This card only renders in the browser (inside a loaded workspace), so it can read storage on first render.
  const [initial] = useState(() => {
    try {
      return { code: ensureJoinCode(id), error: "" };
    } catch (err) {
      return { code: "", error: err instanceof Error ? err.message : "The join code could not be loaded." };
    }
  });
  const [code, setCode] = useState(initial.code);
  const [status, setStatus] = useState(initial.error);
  const [confirming, setConfirming] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Code copied.");
    } catch {
      setStatus("Copy didn't work here. Select the code and copy it.");
    }
  }

  function makeNew() {
    try {
      setCode(regenerateJoinCode(id));
      setConfirming(false);
      setStatus("New code ready. The old code no longer works.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Please try again.");
    }
  }

  if (!code) return status ? <p role="alert">{status}</p> : null;

  return (
    <section className="my-4 rounded-2xl border border-[#D3E8DD] bg-[#F3FAF6] p-4 text-[#13201C]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-bold">Join code</div>
          <p className="m-0 mt-0.5 text-[13px] text-[#5B6A65]">
            Share it with your team. Entering it sends you a join request, and you choose their role in Member requests.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <code className="select-all rounded-lg border border-[#D3E8DD] bg-white px-3 py-2 font-mono text-base font-bold tracking-[2px]">{code}</code>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border-0 bg-[#1C6B53] px-3.5 text-sm font-semibold text-white hover:bg-[#165A45]"
          >
            <CopyIcon />Copy
          </button>
          {confirming ? (
            <>
              <button
                type="button"
                onClick={makeNew}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E7B9B9] bg-white px-3.5 text-sm font-semibold text-[#8E2424] hover:bg-[#FDECEC]"
              >
                Replace code
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="min-h-10 cursor-pointer rounded-[10px] border-0 bg-transparent px-2 text-sm font-semibold text-[#5B6A65]"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => { setConfirming(true); setStatus("The current code will stop working. Requests already sent stay pending."); }}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#E3E9E6] bg-white px-3.5 text-sm font-semibold hover:border-[#1C6B53]"
            >
              <RefreshIcon />Make new code
            </button>
          )}
        </div>
      </div>
      {status && <p role="status" className="m-0 mt-2.5 text-[13px] text-[#3F5550]">{status}</p>}
    </section>
  );
}
