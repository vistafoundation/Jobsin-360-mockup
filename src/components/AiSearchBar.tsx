"use client";

import { useId, useState } from "react";

export interface AiSearchBarProps {
  placeholder: string;
  /** Clickable example prompts shown under the box. */
  examples?: string[];
  /** Runs the search and returns what was understood (shown as chips). */
  onSearch: (text: string) => string[];
  onClear?: () => void;
  /** Extra content on the right of the hint row, e.g. "Use my hiring requirements". */
  aside?: React.ReactNode;
  /** Small links under the box, e.g. "Jobs near Bengaluru". */
  footer?: React.ReactNode;
}

/** One natural-language search box: type what you want, press Enter, filters apply immediately. */
export function AiSearchBar({ placeholder, examples = [], onSearch, onClear, aside, footer }: AiSearchBarProps) {
  const id = useId();
  const [text, setText] = useState("");
  const [understood, setUnderstood] = useState<string[] | null>(null);

  function run(q: string) {
    const query = q.trim().slice(0, 300);
    if (!query) return;
    setText(query);
    setUnderstood(onSearch(query));
  }

  function clear() {
    setText("");
    setUnderstood(null);
    onClear?.();
  }

  return (
    <section aria-label="AI search" className="rounded-[22px] bg-linear-to-r from-[#7c3aed]/40 via-[#2563eb]/30 to-[#14b8a6]/40 p-px shadow-sm">
      <div className="rounded-[21px] bg-white p-3 sm:p-4">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            run(text);
          }}
          className="flex items-center gap-2 rounded-2xl border border-[#e5e7eb] bg-[#fafafa] py-1.5 pr-1.5 pl-3 transition focus-within:border-[#7c3aed] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#7c3aed]/10"
        >
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#7c3aed] to-[#2563eb] text-sm text-white">
            ✦
          </span>
          <label htmlFor={id} className="sr-only">
            AI search
          </label>
          <input
            id={id}
            type="search"
            value={text}
            maxLength={300}
            onChange={(e) => {
              setText(e.target.value);
              if (!e.target.value) clear();
            }}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#111827] outline-none placeholder:text-[#9ca3af]"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-linear-to-r from-[#7c3aed] to-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true">✦</span> AI search
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          {understood ? (
            <div className="flex flex-wrap items-center gap-1.5" aria-live="polite">
              <span className="text-xs font-semibold text-[#4b5563]">{understood.length ? "Understood:" : "Searching for your words"}</span>
              {understood.map((c) => (
                <span key={c} className="rounded-full bg-[#f5f3ff] px-2.5 py-1 text-[11px] font-semibold text-[#5b21b6] ring-1 ring-[#ddd6fe]">
                  {c}
                </span>
              ))}
              <button type="button" onClick={clear} className="cursor-pointer rounded-full px-2 py-1 text-[11px] font-semibold text-[#6b7280] hover:bg-[#f3f4f6]">
                Clear
              </button>
            </div>
          ) : examples.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#6b7280]">Try:</span>
              {examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => run(ex)}
                  className="cursor-pointer rounded-full bg-[#f9fafb] px-2.5 py-1 text-[11px] font-medium text-[#374151] ring-1 ring-[#e5e7eb] transition hover:bg-[#f5f3ff] hover:text-[#5b21b6] hover:ring-[#ddd6fe]"
                >
                  {ex}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          {aside}
        </div>
        {footer && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">{footer}</div>}
      </div>
    </section>
  );
}
