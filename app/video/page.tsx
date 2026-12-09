"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

const VideoPage = () => {
  const router = useRouter();
  const [videoError, setVideoError] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <div className="mx-auto max-w-[1100px] px-6 py-8 sm:py-12">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--brand-soft)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back
        </button>

        <div className="mt-10 sm:mt-14">
          <h1 className="font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
            See how Kagaz works
          </h1>
          <p className="mt-3 max-w-[60ch] text-[16px] leading-[1.7] text-[var(--ink-muted)] sm:text-[17px]">
            A quick walkthrough of uploading a PDF, writing notes beside the
            page, and asking questions grounded in your document.
          </p>

          <div className="mt-8 rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
            {videoError ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <p className="text-base font-medium text-[var(--ink)]">
                  Unable to load the walkthrough video
                </p>
                <p className="mt-2 text-sm text-[var(--ink-muted)]">
                  Please refresh the page and try again.
                </p>
              </div>
            ) : (
              <video
                src="/how-to-use.mp4"
                autoPlay
                loop
                muted
                controls
                onError={() => setVideoError(true)}
                className="max-h-[620px] w-full rounded-[12px] bg-[var(--bg)] object-contain"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPage;
