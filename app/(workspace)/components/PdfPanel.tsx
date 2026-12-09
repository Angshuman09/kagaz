"use client";

import { Columns2, FileText, Maximize2, Minimize2, X } from "lucide-react";
import { PdfViewer } from "./PdfViewer";

export type PdfMode = "editor" | "split" | "focus";

export function PdfPanel({
  fileUrl,
  mode,
  onModeChange,
}: {
  fileUrl: string;
  mode: PdfMode;
  onModeChange: (mode: PdfMode) => void;
}) {
  const focusMode = mode === "focus";

  return (
    <section
      aria-label="PDF viewer"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--hairline)] px-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileText
            size={14}
            strokeWidth={1.5}
            className="shrink-0 text-[var(--ink-muted)]"
          />
          <span className="truncate text-xs font-medium text-[var(--ink-muted)]">
            PDF
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Split editor and PDF"
            aria-pressed={mode === "split"}
            title="Split editor and PDF"
            onClick={() => onModeChange("split")}
            className={`grid h-8 w-8 place-items-center rounded-[8px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer ${
              mode === "split"
                ? "bg-[var(--brand-soft)] text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
            }`}
          >
            <Columns2 size={14} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            aria-label={focusMode ? "Return to editor" : "Expand PDF"}
            aria-pressed={focusMode}
            title={focusMode ? "Return to editor" : "PDF Focus"}
            onClick={() => onModeChange(focusMode ? "editor" : "focus")}
            className={`grid h-8 w-8 place-items-center rounded-[8px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer ${
              focusMode
                ? "bg-[var(--brand-soft)] text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
            }`}
          >
            {focusMode ? (
              <Minimize2 size={14} strokeWidth={1.5} />
            ) : (
              <Maximize2 size={14} strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            aria-label="Close PDF"
            title="Close PDF"
            onClick={() => onModeChange("editor")}
            className="grid h-8 w-8 place-items-center rounded-[8px] text-[var(--ink-muted)] transition-colors duration-200 hover:bg-red-50 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 cursor-pointer"
          >
            <X size={15} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <PdfViewer fileUrl={fileUrl} />
      </div>
    </section>
  );
}
