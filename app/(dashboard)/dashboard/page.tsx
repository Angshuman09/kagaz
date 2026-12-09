"use client";

import { ArrowUpRight, FileText, Trash2, Upload } from "lucide-react";
import React, { useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Header from "../components/header";
import { DeleteFileDialog } from "@/components/delete-file-dialog";
import { FileUpload } from "../components/file-upload";
import { PdfPreview } from "@/components/pdf-preview";

const formatDate = (timestamp: number) =>
  new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export default function Dashboard() {
  const { user } = useUser();

  const [fileToDelete, setFileToDelete] = useState<{
    fileId: string;
    fileName: string;
  } | null>(null);

  const getAllFiles = useQuery(api.fileStorage.getUserFiles, {
    userEmail: user?.primaryEmailAddress?.emailAddress as string,
  });

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col bg-[var(--bg)]">
        <Header name="Documents" />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-[1100px]">
            {getAllFiles === undefined ? (
              <div>
                <div className="mb-6">
                  <Skeleton className="mb-2 h-7 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((_, index) => (
                    <div
                      key={index}
                      className="overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)]"
                    >
                      <Skeleton className="h-48 w-full rounded-none" />
                      <div className="p-5">
                        <Skeleton className="mb-3 h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : getAllFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-[16px] border border-[var(--hairline)] bg-[var(--brand-soft)] text-[var(--brand)]">
                  <FileText size={24} strokeWidth={1.5} />
                </div>
                <h2 className="font-serif text-2xl font-medium text-[var(--ink)]">
                  No documents yet
                </h2>
                <p className="mt-2 mb-6 max-w-sm text-sm leading-relaxed text-[var(--ink-muted)]">
                  Upload a PDF to start writing notes beside the page, with AI
                  answers grounded in your document.
                </p>
                <FileUpload>
                  <Button className="min-h-[44px] gap-2 px-[22px]">
                    <Upload size={16} strokeWidth={1.5} />
                    Upload your first PDF
                  </Button>
                </FileUpload>
              </div>
            ) : (
              <div>
                <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-2xl font-medium tracking-tight text-[var(--ink)] sm:text-[28px]">
                      Recent documents
                    </h2>
                    <p className="mt-1 text-sm text-[var(--ink-muted)]">
                      {getAllFiles.length} document
                      {getAllFiles.length !== 1 ? "s" : ""} in your library
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {getAllFiles.map((pdf) => (
                    <div
                      key={pdf.fileId}
                      className="group relative overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4D1CA]"
                    >
                      <button
                        type="button"
                        aria-label={`Delete ${pdf?.fileName}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setFileToDelete({
                            fileId: pdf.fileId,
                            fileName: pdf.fileName,
                          });
                        }}
                        className="absolute top-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)]/95 text-[var(--ink-muted)] opacity-100 backdrop-blur transition-all duration-200 hover:border-red-200 hover:bg-red-50 hover:text-destructive focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>

                      <Link href={`/workspace/${pdf.fileId}`} className="block">
                        <div className="relative h-48 border-b border-[var(--hairline)] bg-[var(--bg)]">
                          <PdfPreview fileUrl={pdf.fileUrl} />
                        </div>

                        <div className="p-5">
                          <h3 className="truncate text-sm font-medium text-[var(--ink)]">
                            {pdf?.fileName}
                          </h3>
                          <div className="mt-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
                            <span>{formatDate(pdf._creationTime)}</span>
                            <span className="inline-flex items-center gap-1 font-medium text-[var(--ink)] transition-colors group-hover:text-[var(--brand)]">
                              Open
                              <ArrowUpRight
                                size={13}
                                strokeWidth={1.5}
                                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <DeleteFileDialog
        open={fileToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setFileToDelete(null);
        }}
        fileId={fileToDelete?.fileId ?? null}
        fileName={fileToDelete?.fileName ?? null}
      />
    </>
  );
}
