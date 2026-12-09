"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 text-[var(--ink)]">
      <div className="max-w-md text-center">
        <p className="text-sm text-[var(--ink-muted)]">404</p>
        <h1 className="mt-2 font-serif text-[40px] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--ink)] sm:text-[52px]">
          Page not found
        </h1>
        <p className="mt-4 text-[16px] leading-[1.7] text-[var(--ink-muted)]">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>

        <div className="mx-auto my-8 h-px w-16 bg-[var(--hairline)]" />

        <button
          type="button"
          onClick={() => router.push("/")}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] px-[22px] py-3 text-sm font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--brand-soft)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back to home
        </button>
      </div>
    </div>
  );
}
