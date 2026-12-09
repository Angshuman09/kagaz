"use client";

import { Button } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Editor } from "@tiptap/react";
import {
  Ellipsis,
  FileText,
  Save,
  Sparkle,
  Trash2,
  Undo2,
} from "lucide-react";
import { DeleteFileDialog } from "@/components/delete-file-dialog";
import type { EditorSaveState } from "./editor/useEditorAutosave";

const saveStateLabel: Record<EditorSaveState, string> = {
  idle: "Ready",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  saved: "Saved",
  error: "Save failed",
};

export const WorkspaceHeader = ({
  fileName,
  editor,
  saveState,
  errorMessage,
  lastSavedAt,
  onSave,
  pdfVisible,
  onTogglePdf,
  onOpenAi,
}: {
  fileName: string;
  editor: Editor | null;
  saveState: EditorSaveState;
  errorMessage: string | null;
  lastSavedAt: number | null;
  onSave: () => Promise<void>;
  pdfVisible: boolean;
  onTogglePdf: () => void;
  onOpenAi: () => void;
}) => {
  const router = useRouter();
  const { fileId } = useParams();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!moreOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !moreButtonRef.current?.contains(target) &&
        !moreMenuRef.current?.contains(target)
      ) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [moreOpen]);

  const HandleSave = async () => {
    if (!editor || saveState === "saving") return;
    try {
      await onSave();
    } catch {
      // The shared hook exposes Save failed + Retry.
    }
  };

  const handleBack = async () => {
    try {
      await onSave();
    } catch {
      // Don't block navigation because of an already-visible save failure.
    }
    router.back();
  };

  return (
    <header className="relative z-[60] flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--surface)]/95 px-3 backdrop-blur-md sm:px-4 lg:px-5">
      {/* Left: back + document title */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => void handleBack()}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--bg)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer"
        >
          <Undo2 size={17} strokeWidth={1.5} />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <FileText
            size={15}
            strokeWidth={1.5}
            className="hidden shrink-0 text-[var(--ink-muted)] sm:block"
          />
          <h1
            className="max-w-[35vw] truncate font-serif text-base font-medium text-[var(--ink)] sm:max-w-[28vw] lg:max-w-md"
            title={fileName}
          >
            {fileName}
          </h1>
        </div>

        <span
          aria-live="polite"
          title={errorMessage ?? undefined}
          className={`hidden shrink-0 text-xs md:inline ${
            saveState === "error"
              ? "text-destructive"
              : "text-[var(--ink-muted)]"
          }`}
        >
          {saveStateLabel[saveState]}
          {saveState === "saved" && lastSavedAt ? (
            <span className="ml-1 opacity-75">
              ·{" "}
              {new Date(lastSavedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          ) : null}
        </span>

        {saveState === "error" && (
          <button
            type="button"
            onClick={() => void HandleSave()}
            className="hidden rounded-[10px] border border-red-200 px-2.5 py-1 text-xs text-destructive hover:bg-red-50 md:inline-flex cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>

      {/* Right: PDF, AI, save, more */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label={pdfVisible ? "Hide PDF" : "Show PDF"}
          aria-expanded={pdfVisible}
          aria-controls="pdf-panel"
          onClick={onTogglePdf}
          className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer ${
            pdfVisible
              ? "bg-[var(--brand-soft)] text-[var(--ink)]"
              : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
          }`}
        >
          <FileText size={15} strokeWidth={1.5} />
          <span className="hidden sm:inline">PDF</span>
        </button>

        <button
          type="button"
          aria-label="Open AI assistant"
          onClick={onOpenAi}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--bg)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer"
        >
          <Sparkle size={15} strokeWidth={1.5} />
          <span className="hidden lg:inline">AI</span>
        </button>

        <Button
          onClick={() => void HandleSave()}
          disabled={saveState === "saving" || !editor}
          size="sm"
          className="h-9 rounded-[10px] px-3.5 text-xs"
          aria-label="Save document"
        >
          <Save size={14} strokeWidth={1.5} />
          <span className="hidden sm:inline">
            {saveState === "saving" ? "Saving…" : "Save"}
          </span>
        </Button>

        <div
          className="relative"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setMoreOpen(false);
              moreButtonRef.current?.focus();
            }
          }}
        >
          <button
            ref={moreButtonRef}
            type="button"
            aria-label="More actions"
            aria-expanded={moreOpen}
            aria-controls="kagaz-more-actions"
            onClick={() => setMoreOpen((current) => !current)}
            className="grid h-9 w-9 place-items-center rounded-[10px] text-[var(--ink-muted)] transition-colors duration-200 hover:bg-[var(--bg)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer"
          >
            <Ellipsis size={17} strokeWidth={1.5} />
          </button>

          {moreOpen && (
            <div
              ref={moreMenuRef}
              id="kagaz-more-actions"
              role="menu"
              className="absolute right-0 top-11 z-[60] w-44 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  void HandleSave();
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-sm text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer"
              >
                <Save size={14} strokeWidth={1.5} />
                Save
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  setDeleteOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-sm text-[var(--ink-muted)] transition-colors hover:bg-red-50 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 cursor-pointer"
              >
                <Trash2 size={14} strokeWidth={1.5} />
                Delete file
              </button>
            </div>
          )}
        </div>

        <UserButton
          appearance={{
            elements: {
              userButtonAvatar: "w-7 h-7",
              userButtonTrigger: "p-0.5",
            },
          }}
        />
      </div>

      <DeleteFileDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        fileId={fileId as string}
        fileName={fileName}
        onBeforeDelete={async () => {
          try {
            await onSave();
          } catch {
            // Deletion can proceed even if a pending note save failed.
          }
        }}
        onDeleted={() => router.push("/dashboard")}
      />
    </header>
  );
};
