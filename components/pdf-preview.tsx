"use client";

import { FileText } from "lucide-react";

export const PdfPreview = ({ fileUrl }: { fileUrl: string }) => {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--surface)]">
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--hairline)]">
        <FileText size={36} strokeWidth={1.5} />
        <span className="text-[11px] font-medium uppercase tracking-widest text-[var(--ink-muted)]/60">
          PDF
        </span>
      </div>

      <iframe
        src={`${fileUrl}#page=1&toolbar=0&navpanes=0&statusbar=0`}
        title="PDF preview"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full origin-center scale-[0.75] border-0 bg-transparent"
      />
    </div>
  );
};
