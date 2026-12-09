"use client";

import { Loader2 } from "lucide-react";

export default function LoadingPage() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-[var(--bg)]">
      <div className="flex flex-col items-center gap-4">
        <Loader2
          className="h-6 w-6 animate-spin text-[var(--brand)] motion-reduce:animate-none"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="text-sm text-[var(--ink-muted)]">Loading…</p>
      </div>
    </div>
  );
}
