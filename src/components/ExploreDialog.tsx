"use client";

import React, { useEffect, useRef } from "react";

interface ExploreDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirmSignIn: () => void;
}

export function ExploreDialog({
  open,
  onClose,
  onConfirmSignIn,
}: ExploreDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      cancelRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#103438]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exploreDialogTitle"
      aria-describedby="exploreDialogText"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(420px,calc(100%-36px))] rounded-[18px] border border-[#dce6e3] bg-white p-[26px] text-[#183638] shadow-xl">
        <h2 id="exploreDialogTitle" className="mb-2 text-[23px] font-bold">
          Sign in required
        </h2>
        <p id="exploreDialogText" className="text-[#183638]/90">
          Please sign in to continue.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[10px] border border-[#cbdad7] bg-white px-[18px] py-[13px] text-[#183638] hover:border-[#176b5b]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirmSignIn}
            className="cursor-pointer rounded-[10px] border-0 bg-[#176b5b] px-[18px] py-[13px] font-medium text-white hover:bg-[#115447]"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
