import { Button } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import { useParams } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useState } from "react";
import { Editor } from "@tiptap/react";
import {
  Ellipsis,
  FileText,
  Save,
  Sparkle,
  Trash2,
  Undo2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { DeleteFileDialog } from "@/components/delete-file-dialog";
import { toast } from "sonner";

type SaveState = "idle" | "saving" | "saved" | "error";

const saveStateLabel: Record<SaveState, string> = {
  idle: "Manual save",
  saving: "Saving…",
  saved: "Saved",
  error: "Save failed",
};

export const WorkspaceHeader = ({
  fileName,
  editor,
  pdfVisible,
  onTogglePdf,
  onOpenAi,
}: {
  fileName: string;
  editor: Editor | null;
  pdfVisible: boolean;
  onTogglePdf: () => void;
  onOpenAi: () => void;
}) => {
  const router = useRouter();
  const { fileId } = useParams();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const { user } = useUser();
  const saveNote = useMutation(api.notes.saveNote);

  const HandleSave = async () => {
    if (!editor || saveState === "saving") return;

    setSaveState("saving");
    try {
      await saveNote({
        fileId: fileId as string,
        note: editor.getHTML(),
        createBy: user?.primaryEmailAddress?.emailAddress as string,
      });
      setSaveState("saved");
    } catch {
      setSaveState("error");
      toast.error("Failed to save. Please try again.");
    }
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-3 backdrop-blur-md sm:px-4 lg:px-5">
      {/* Left: back + document title */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Go back"
          onClick={handleBack}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer"
        >
          <Undo2 size={17} />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <FileText size={14} className="hidden shrink-0 text-slate-400 sm:block" />
          <h1
            className="max-w-[35vw] truncate text-sm font-medium text-slate-800 sm:max-w-[28vw] lg:max-w-md"
            title={fileName}
          >
            {fileName}
          </h1>
        </div>

        <span
          aria-live="polite"
          className="hidden shrink-0 text-xs text-slate-400 md:inline"
        >
          {saveStateLabel[saveState]}
        </span>
      </div>

      {/* Right: PDF, AI, save, more */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label={pdfVisible ? "Hide PDF" : "Show PDF"}
          aria-expanded={pdfVisible}
          aria-controls="pdf-panel"
          onClick={onTogglePdf}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer ${
            pdfVisible
              ? "bg-slate-100 text-slate-900"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <FileText size={15} />
          <span className="hidden sm:inline">PDF</span>
        </button>

        <button
          type="button"
          aria-label="Open AI assistant"
          onClick={onOpenAi}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer"
        >
          <Sparkle size={15} />
          <span className="hidden lg:inline">AI</span>
        </button>

        <Button
          onClick={HandleSave}
          disabled={saveState === "saving" || !editor}
          className="h-8 rounded-md px-3 text-xs shadow-none"
          aria-label="Save document"
        >
          <Save size={14} />
          <span className="hidden sm:inline">
            {saveState === "saving" ? "Saving…" : "Save"}
          </span>
        </Button>

        <div
          className="relative"
          onKeyDown={(event) => {
            if (event.key === "Escape") setMoreOpen(false);
          }}
        >
          <button
            type="button"
            aria-label="More actions"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((current) => !current)}
            className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 cursor-pointer"
          >
            <Ellipsis size={17} />
          </button>

          {moreOpen && (
            <div
              role="menu"
              className="absolute right-0 top-10 z-50 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  void HandleSave();
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-200 cursor-pointer"
              >
                <Save size={14} />
                Save
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false);
                  setDeleteOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 cursor-pointer"
              >
                <Trash2 size={14} />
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
        onDeleted={() => router.push("/dashboard")}
      />
    </header>
  );
};
