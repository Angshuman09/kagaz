'use client'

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
      className="flex h-full min-h-0 flex-col overflow-hidden bg-white"
    >
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileText size={14} className="shrink-0 text-slate-400" />
          <span className="truncate text-xs font-medium text-slate-600">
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
            className="grid h-7 w-7 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer"
          >
            <Columns2 size={14} />
          </button>

          <button
            type="button"
            aria-label={focusMode ? "Return to editor" : "Expand PDF"}
            aria-pressed={focusMode}
            title={focusMode ? "Return to editor" : "PDF Focus"}
            onClick={() => onModeChange(focusMode ? "editor" : "focus")}
            className="grid h-7 w-7 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer"
          >
            {focusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>

          <button
            type="button"
            aria-label="Close PDF"
            title="Close PDF"
            onClick={() => onModeChange("editor")}
            className="grid h-7 w-7 place-items-center rounded-md text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <PdfViewer fileUrl={fileUrl} />
      </div>
    </section>
  );
}
