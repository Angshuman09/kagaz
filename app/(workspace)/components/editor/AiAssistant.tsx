'use client'

import { useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useAction, useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { Loader2, Sparkle, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import {
  AI_ACTIONS,
  aiActionQuery,
  buildAiPrompt,
  findAiAction,
  type AiActionId,
  type AiInsertionMode,
} from "./ai-actions";
import { markdownToHtml } from "./markdownToHtml";

const MAX_DOCUMENT_CONTEXT_CHARS = 48_000;
const SELECTION_PREVIEW_CHARS = 240;

export interface AiSelectionCapture {
  from: number;
  to: number;
  hadSelection: boolean;
  selectedText: string;
}

function captureEditorSelection(editor: Editor): AiSelectionCapture {
  const { from, to } = editor.state.selection;
  return {
    from,
    to,
    hadSelection: from !== to,
    selectedText: editor.state.doc.textBetween(from, to, " "),
  };
}

function clampPosition(position: number, max: number): number {
  return Math.max(0, Math.min(position, max));
}

export function insertGeneratedContent(
  editor: Editor,
  markdown: string,
  mode: AiInsertionMode,
  selection?: AiSelectionCapture | null,
): boolean {
  if (!markdown.trim()) return false;

  const content = markdownToHtml(markdown.trim());
  const chain = editor.chain().focus();
  const docSize = editor.state.doc.content.size;

  if (mode === "insert-at-end") {
    chain.insertContentAt(docSize, content).run();
    return true;
  }

  if (mode === "insert-at-selection-end") {
    const position = clampPosition(
      selection?.to ?? editor.state.selection.to,
      docSize,
    );
    chain.insertContentAt(position, content).run();
    return true;
  }

  if (mode === "replace-selection" && selection?.hadSelection) {
    const from = clampPosition(selection.from, docSize);
    const to = clampPosition(selection.to, docSize);
    chain
      .insertContentAt({ from: Math.min(from, to), to: Math.max(from, to) }, content)
      .run();
    return true;
  }

  if (mode === "replace-selection") {
    chain.insertContent(content).run();
    return true;
  }

  // insert-at-cursor
  const position = clampPosition(
    editor.state.selection.from,
    editor.state.doc.content.size,
  );
  chain.insertContentAt(position, content).run();
  return true;
}

export async function callAiStream(
  prompt: string,
  onUpdate: (value: string) => void = () => {},
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch("/api/ai-stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `API request failed: ${response.status}${errorText ? ` — ${errorText.slice(0, 300)}` : ""}`,
    );
  }
  if (!response.body) throw new Error("No response body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let lineBuffer = "";
  let streamedAnswer = "";

  const handleLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || !line.startsWith("data: ")) return;

    const data = line.slice(6).trim();
    if (data === "[DONE]") return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(data);
    } catch {
      throw new Error("Received malformed streaming response.");
    }

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "text" in parsed &&
      typeof parsed.text === "string" &&
      parsed.text.length > 0
    ) {
      streamedAnswer += parsed.text;
      onUpdate(streamedAnswer);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    lineBuffer += decoder.decode(value, { stream: true });
    const lines = lineBuffer.split("\n");
    lineBuffer = lines.pop() ?? "";
    for (const line of lines) handleLine(line);
  }

  lineBuffer += decoder.decode();
  if (lineBuffer.trim()) handleLine(lineBuffer);
  return streamedAnswer;
}

const selectionActions = AI_ACTIONS.filter((action) => action.requiresSelection);
const documentActions = AI_ACTIONS.filter(
  (action) => action.retrieval === "document",
);

export function AiAssistant({
  editor,
  onSave,
}: {
  editor: Editor;
  onSave: () => Promise<void>;
}) {
  const { fileId } = useParams();
  const SearchAI = useAction(api.myAction.search);

  const [open, setOpen] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [result, setResult] = useState("");
  const [resultAction, setResultAction] = useState<AiActionId>("ask-pdf");
  const [resultCapture, setResultCapture] = useState<AiSelectionCapture | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hasSelection, setHasSelection] = useState(false);
  const [selectedPreview, setSelectedPreview] = useState("");
  const savedSelectionRef = useRef<AiSelectionCapture | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const loadingRef = useRef(false);
  const contentInsertedRef = useRef(false);

  const fileIdString = fileId as string;
  const files = useQuery(
    api.fileStorage.getFileData,
    fileId ? { fileId: fileIdString } : "skip",
  );
  const documentChunks = useQuery(
    api.fileStorage.getFileChunks,
    fileId ? { fileId: fileIdString } : "skip",
  );
  const documentTitle = files?.[0]?.fileName ?? "Uploaded PDF";

  const fullDocumentContext = (documentChunks ?? [])
    .map((chunk) => chunk.text.trim())
    .filter(Boolean)
    .join("\n\n---\n\n");
  const documentContext = fullDocumentContext.slice(0, MAX_DOCUMENT_CONTEXT_CHARS);
  const documentContextTruncated =
    fullDocumentContext.length > MAX_DOCUMENT_CONTEXT_CHARS;

  const persistEditorContent = async () => {
    await onSave();
  };

  const openAssistant = () => {
    const selection = captureEditorSelection(editor);
    savedSelectionRef.current = selection;
    setHasSelection(selection.hadSelection);
    setSelectedPreview(selection.selectedText.slice(0, SELECTION_PREVIEW_CHARS));
    setError(null);
    setProgress("");
    setOpen(true);
  };

  const closeAssistant = () => {
    abortRef.current?.abort();
    setOpen(false);
    triggerRef.current?.focus();
  };

  const runAi = async (actionId: AiActionId) => {
    if (loadingRef.current) return;

    const action = findAiAction(actionId);
    const capture = savedSelectionRef.current ?? captureEditorSelection(editor);
    const selectedText = capture.selectedText;
    const trimmedInstruction = instruction.trim();

    if (action.requiresSelection && !selectedText.trim()) {
      setError("Select some text in your document first.");
      return;
    }
    if (actionId === "ask-pdf" && !trimmedInstruction && !selectedText.trim()) {
      setError("Type a question or select text in your document.");
      return;
    }
    if (actionId === "explain" && !trimmedInstruction && !selectedText.trim()) {
      setError("Type a concept to explain or select relevant text.");
      return;
    }
    if (action.retrieval === "document") {
      if (documentChunks === undefined) {
        setError("Document content is still loading. Please try again.");
        return;
      }
      if (!documentContext.trim()) {
        setError(
          "No indexed content was found for this PDF. Try re-ingesting it.",
        );
        return;
      }
    }

    const query = aiActionQuery(actionId, selectedText, trimmedInstruction);
    let retrievedContext = "";

    if (action.retrieval === "document") {
      retrievedContext = documentContextTruncated
        ? `${documentContext}\n\n[Document context truncated for length; full document not included.]`
        : documentContext;
    } else if (action.retrieval === "relevant" && query.trim()) {
      retrievedContext = await SearchAI({
        query,
        fileId: fileIdString,
      });

      if (!retrievedContext.trim()) {
        if (actionId === "ask-pdf") {
          // Preserve the existing Ask workflow's general-knowledge fallback,
          // while the prompt explicitly forbids inventing document-specific facts.
          setProgress("No matching PDF content; answering cautiously.");
        } else {
          setProgress("No matching PDF content; using general explanation.");
        }
      }
    }

    const prompt = buildAiPrompt({
      actionId,
      selectedText,
      retrievedContext,
      instruction: trimmedInstruction,
      documentTitle,
    });

    const controller = new AbortController();
    abortRef.current = controller;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    setResult("");
    contentInsertedRef.current = false;
    setResultAction(actionId);
    setResultCapture(capture);
    setProgress(action.retrieval === "document" ? "Reading document…" : "Generating…");

    try {
      const generated = await callAiStream(
        prompt,
        setResult,
        controller.signal,
      );
      setResult(generated);
      setProgress("Ready to insert.");
    } catch (caughtError) {
      if (caughtError instanceof Error && caughtError.name === "AbortError") {
        setProgress("Stopped.");
      } else {
        const message =
          caughtError instanceof Error
            ? caughtError.message
            : "Something went wrong while generating content.";
        setError(message);
        setProgress("");
        toast.error("Something went wrong while generating content.");
      }
    } finally {
      loadingRef.current = false;
      setLoading(false);
      abortRef.current = null;
    }
  };

  const insertResult = async (
    mode: AiInsertionMode = findAiAction(resultAction).insertion,
  ) => {
    if (!result.trim()) return;

    try {
      if (!contentInsertedRef.current) {
        insertGeneratedContent(editor, result, mode, resultCapture);
        contentInsertedRef.current = true;
      }
      await persistEditorContent();
      contentInsertedRef.current = false;
      setOpen(false);
      setResult("");
      setProgress("");
      setError(null);
    } catch {
      // Content was inserted locally, but persistence did not complete.
      setError("Content inserted, but saving failed. You can retry saving.");
      toast.error("AI content inserted, but saving failed.");
    }
  };

  const copyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      toast.success("Copied");
    } catch {
      toast.error("Couldn't copy content.");
    }
  };

  const renderAction = (actionId: AiActionId, title: string, description: string) => (
    <button
      key={actionId}
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => void runAi(actionId)}
      disabled={loading}
      className="rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-left transition-colors duration-200 hover:bg-[var(--bg)] hover:border-[#D5D2CA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
    >
      <span className="block text-xs font-medium text-[var(--ink)]">{title}</span>
      <span className="mt-0.5 block text-[11px] leading-4 text-[var(--ink-muted)]">
        {description}
      </span>
    </button>
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        id="kagaz-ai-trigger"
        type="button"
        aria-label="Open AI assistant"
        aria-expanded={open}
        aria-controls="kagaz-ai-assistant"
        title="AI Assistant"
        onMouseDown={(event) => event.preventDefault()}
        onClick={openAssistant}
        disabled={loading}
        className="flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 text-xs font-medium text-[var(--ink)] transition-colors duration-200 hover:bg-[var(--brand)] hover:text-white disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <Sparkle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        )}
        <span>{loading ? "Thinking..." : "Ask"}</span>
      </button>

      {open && (
        <div
          id="kagaz-ai-assistant"
          role="dialog"
          aria-label="AI writing assistant"
          onKeyDown={(event) => {
            if (event.key === "Escape") closeAssistant();
          }}
          className="absolute right-0 top-10 z-50 flex max-h-[min(78vh,42rem)] w-[min(92vw,30rem)] flex-col overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--hairline)] px-4 py-3">
            <div>
              <h2 className="font-serif text-base font-medium text-[var(--ink)]">
                AI writing
              </h2>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                Contextual help for this document
              </p>
            </div>
            <button
              type="button"
              aria-label="Close AI assistant"
              onClick={closeAssistant}
              className="grid h-8 w-8 place-items-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {hasSelection && selectedPreview && (
              <div className="mb-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                  Selected text
                </p>
                <p className="mt-1 line-clamp-3 text-xs leading-5 text-[var(--ink)]">
                  {selectedPreview}
                  {(savedSelectionRef.current?.selectedText.length ?? 0) >
                  SELECTION_PREVIEW_CHARS
                    ? "…"
                    : ""}
                </p>
              </div>
            )}

            <label
              htmlFor="kagaz-ai-instruction"
              className="mb-1.5 block text-xs font-medium text-[var(--ink)]"
            >
              What would you like to do?
            </label>
            <textarea
              id="kagaz-ai-instruction"
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  void runAi(hasSelection ? "rewrite" : "ask-pdf");
                }
              }}
              placeholder={
                hasSelection
                  ? "Ask about selection, or instruct improve/rewrite…"
                  : "Ask your PDF a question…"
              }
              rows={3}
              className="w-full resize-none rounded-[10px] border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2 text-sm leading-5 text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]/70 focus-visible:border-[var(--brand)] focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30"
            />

            <div className="mt-3">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                Ask your document
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {renderAction(
                  "ask-pdf",
                  "Ask PDF",
                  "Answer from uploaded content",
                )}
                {renderAction(
                  "explain",
                  "Explain concept",
                  "Simple explanation + example",
                )}
              </div>
            </div>

            {hasSelection && (
              <div className="mt-4">
                <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                  Selected text
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectionActions.map((action) => {
                    // These two have clearer standalone document cards above
                    // when no selection exists; all are shown for selections.
                    return renderAction(
                      action.id,
                      action.title,
                      action.description,
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-4">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
                Whole document
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {documentActions.map((action) =>
                  renderAction(
                    action.id,
                    action.title,
                    action.description,
                  ),
                )}
              </div>
              {documentContextTruncated && (
                <p className="mt-2 text-[11px] leading-4 text-[var(--ink-muted)]">
                  Long document context is truncated to the first{" "}
                  {MAX_DOCUMENT_CONTEXT_CHARS.toLocaleString()} characters for
                  this action.
                </p>
              )}
              {documentChunks !== undefined && documentChunks.length === 0 && (
                <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                  No indexed PDF content found.
                </p>
              )}
            </div>

            {(progress || error || result || loading) && (
              <div className="mt-4 border-t border-[var(--hairline)] pt-4">
                {loading && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="mb-3 rounded-[10px] border border-[var(--hairline)] px-2.5 py-1 text-xs text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    Stop
                  </button>
                )}

                {progress && !error && (
                  <p aria-live="polite" className="text-xs text-[var(--ink-muted)]">
                    {progress}
                  </p>
                )}
                {error && (
                  <p role="alert" className="text-xs leading-5 text-destructive">
                    {error}
                  </p>
                )}

                {result && (
                  <>
                    <div className="mt-3 max-h-64 overflow-y-auto rounded-[10px] border border-[var(--hairline)] bg-[var(--bg)] p-3">
                      <p className="whitespace-pre-wrap text-xs leading-5 text-[var(--ink)]">
                        {result}
                      </p>
                    </div>

                    {!loading && (
                      <div className="mt-3 space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 text-xs"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() =>
                              void insertResult(
                                findAiAction(resultAction).insertion,
                              )
                            }
                          >
                            {findAiAction(resultAction).insertion ===
                            "replace-selection"
                              ? "Replace selection"
                              : findAiAction(resultAction).insertion ===
                                  "insert-at-selection-end"
                                ? "Insert after selection"
                                : findAiAction(resultAction).insertion ===
                                    "insert-at-cursor"
                                  ? "Insert at cursor"
                                  : "Insert at end"}
                          </Button>
                          {resultCapture?.hadSelection && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => void insertResult("replace-selection")}
                            >
                              Replace selection
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => void insertResult("insert-at-cursor")}
                          >
                            Insert at cursor
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => void insertResult("insert-at-end")}
                          >
                            Insert at end
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs"
                            onClick={() => void copyResult()}
                          >
                            Copy
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

