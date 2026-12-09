'use client'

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
        <div className="relative h-full w-full overflow-hidden rounded-xl bg-white">
            {loading && !failed && (
                <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-white text-xs text-slate-400" aria-live="polite">
                    <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    Loading PDF…
                </div>
            )}

            {failed && (
                <div role="alert" className="absolute inset-0 z-20 flex items-center justify-center bg-white px-6 text-center">
                    <div>
                        <p className="text-sm font-medium text-slate-700">Couldn&apos;t load PDF</p>
                        <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                            The document may be unavailable. Check your connection and try again.
                        </p>
                        <button
                            type="button"
                            onClick={retry}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer"
                        >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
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
            <div className="flex h-full w-full items-center justify-center rounded-xl bg-white px-6 text-center">
                <div>
                    <p className="text-sm font-medium text-slate-600">No PDF selected</p>
                    <p className="mt-1 text-xs text-slate-400">Choose a document to preview it here.</p>
                </div>
            </div>
        );
    }

    return <PdfFrame key={fileUrl} fileUrl={fileUrl} />;
};
