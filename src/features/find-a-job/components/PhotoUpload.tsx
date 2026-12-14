"use client";

import { useRef, useState } from "react";
import { photoFileToDataUrl, PhotoValidationError } from "../utils/image";

interface PhotoUploadProps {
  photoDataUrl: string;
  onChange: (dataUrl: string) => void;
  onMessage: (message: string) => void;
}

export function PhotoUpload({ photoDataUrl, onChange, onMessage }: PhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const dataUrl = await photoFileToDataUrl(file);
      onChange(dataUrl);
      onMessage("Profile photo updated.");
    } catch (err) {
      setError(
        err instanceof PhotoValidationError ? err.message : "Could not process this image."
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1 block text-xs font-bold text-[#183638]">
        Profile Photo <span className="font-semibold text-[#176b5b]">(Optional)</span>
      </span>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex min-h-[118px] cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-dashed bg-[#f8fafc] p-3 text-center transition hover:border-[#176b5b] focus-within:border-[#176b5b] ${
          error ? "border-[#c63636]" : "border-[#cbd5e1]"
        }`}
      >
        {photoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local data URL preview
          <img
            src={photoDataUrl}
            alt="Profile photo preview"
            className="mb-1.5 h-14 w-14 rounded-full object-cover"
          />
        ) : (
          <span className="text-2xl" aria-hidden="true">
            📷
          </span>
        )}
        <span className="text-xs font-bold text-[#183638]">
          {busy ? "Processing…" : photoDataUrl ? "Change Photo" : "Upload Photo"}
        </span>
        <span className="text-[11px] text-[#657d7b]">JPG, PNG (Max 5 MB)</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="sr-only"
          aria-label="Upload profile photo"
        />
      </label>
      {error && (
        <p role="alert" className="mt-1 text-[11px] font-semibold text-[#c63636]">
          {error}
        </p>
      )}
      {photoDataUrl && !error && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            onMessage("Profile photo removed.");
          }}
          className="mt-1 cursor-pointer text-[11px] font-semibold text-[#a52b2b] hover:underline"
        >
          Remove photo
        </button>
      )}
    </div>
  );
}
