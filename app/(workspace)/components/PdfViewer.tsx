"use client";

import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

function PdfFrame({ fileUrl }: { fileUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const retry = () => {
    setLoading(true);
    setFailed(false);
    setRetryKey((value) => value + 1);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--surface)]">
      {loading && !failed && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-[var(--surface)] text-xs text-[var(--ink-muted)]"
          aria-live="polite"
        >
          <Loader2
            className="h-4 w-4 animate-spin text-[var(--brand)] motion-reduce:animate-none"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Loading PDF…
        </div>
      )}

      {failed && (
        <div
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--surface)] px-6 text-center"
        >
          <div>
            <p className="text-sm font-medium text-[var(--ink)]">
              Couldn&apos;t load PDF
            </p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-[var(--ink-muted)]">
              The document may be unavailable. Check your connection and try
              again.
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-3 inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer"
            >
              <RefreshCw
                className="h-3.5 w-3.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Try again
            </button>
          </div>
        </div>
      )}

      <iframe
        key={retryKey}
        src={fileUrl + "#toolbar=0"}
        title="PDF viewer"
        className={`h-full w-full border-0 ${failed ? "invisible" : ""}`}
        onLoad={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setFailed(true);
        }}
      />
    </div>
  );
}

export const PdfViewer = ({ fileUrl }: { fileUrl: string }) => {
  if (!fileUrl.trim()) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[var(--surface)] px-6 text-center">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">
            No PDF selected
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Choose a document to preview it here.
          </p>
        </div>
      </div>
    );
  }

  return <PdfFrame key={fileUrl} fileUrl={fileUrl} />;
};
