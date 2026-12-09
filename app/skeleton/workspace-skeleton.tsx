import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export const WorkspaceSkeleton = () => {
    return (
        <div className="flex h-dvh flex-col bg-slate-50/70">
            {/* Header Skeleton */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-4 w-36 sm:w-48" />
                </div>
                <div className="flex items-center gap-2">
                    <Skeleton className="hidden h-8 w-14 sm:block" />
                    <Skeleton className="h-8 w-12" />
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-8 w-8" />
                </div>
            </div>

            {/* Editor-first content */}
            <div className="min-h-0 flex-1 p-3 sm:p-4">
                <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-white">
                    <div className="h-12 shrink-0 border-b border-slate-200 px-4 py-3">
                        <Skeleton className="h-5 w-64 max-w-full" />
                    </div>

                    <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
                        <Skeleton className="h-9 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-4/5" />
                        <div className="space-y-3 pt-4">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                        </div>
                        <div className="space-y-3 pt-4">
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-2/3" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
