'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { useMutation, useQuery } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "@/convex/_generated/api";

export type EditorSaveState =
  | "idle"
  | "unsaved"
  | "saving"
  | "saved"
  | "error";

export const AUTOSAVE_DELAY_MS = 1_200;

export function useEditorAutosave(
  editor: Editor | null,
  fileId: string | null,
) {
  const [saveState, setSaveStateValue] = useState<EditorSaveState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  const saveNote = useMutation(api.notes.saveNote);
  const { user } = useUser();
  const createBy = user?.primaryEmailAddress?.emailAddress ?? "";

  const notes = useQuery(
    api.notes.getNotes,
    fileId ? { fileId } : "skip",
  );
  const savedNote = notes?.[0]?.note;

  const editorRef = useRef<Editor | null>(editor);
  const fileIdRef = useRef<string | null>(fileId);
  const createByRef = useRef(createBy);
  const lastSavedSnapshotRef = useRef("");
  const dirtyRef = useRef(false);
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const activeSaveCountRef = useRef(0);
  const savingRef = useRef(false);
  const loadedFileRef = useRef<string | null>(null);
  const remoteApplyingRef = useRef(false);
  const requestSaveRef = useRef<(() => Promise<void>) | null>(null);
  const scheduleSaveRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  editorRef.current = editor;
  createByRef.current = createBy;

  const updateSaveState = useCallback((value: EditorSaveState) => {
    setSaveStateValue((current) => (current === value ? current : value));
  }, []);

  const clearPendingSave = useCallback(() => {
    if (pendingTimerRef.current !== null) {
      clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
  }, []);

  const requestSave = useCallback(async (): Promise<void> => {
    const currentEditor = editorRef.current;
    const targetFileId = fileIdRef.current;
    if (!currentEditor || !targetFileId) return;

    clearPendingSave();

    const snapshot = currentEditor.getHTML();
    if (snapshot === lastSavedSnapshotRef.current && !savingRef.current) {
      dirtyRef.current = false;
      updateSaveState("saved");
      setErrorMessage(null);
      return;
    }

    const createBySnapshot = createByRef.current;

    const operation = async () => {
      let failed = false;
      try {
        // A later queued request may have already persisted this snapshot.
        if (
          fileIdRef.current === targetFileId &&
          snapshot === lastSavedSnapshotRef.current
        ) {
          return;
        }

        await saveNote({
          fileId: targetFileId,
          note: snapshot,
          createBy: createBySnapshot,
        });

        if (fileIdRef.current === targetFileId) {
          lastSavedSnapshotRef.current = snapshot;
          const currentHtml = editorRef.current?.getHTML() ?? snapshot;
          dirtyRef.current = currentHtml !== snapshot;
        }
      } catch (caughtError) {
        failed = true;
        if (fileIdRef.current === targetFileId) {
          dirtyRef.current = true;
          if (mountedRef.current) {
            updateSaveState("error");
            setErrorMessage(
              caughtError instanceof Error
                ? caughtError.message
                : "Couldn't save. Please try again.",
            );
          }
        }
        throw caughtError;
      } finally {
        activeSaveCountRef.current = Math.max(0, activeSaveCountRef.current - 1);
        savingRef.current = activeSaveCountRef.current > 0;

        if (!mountedRef.current || fileIdRef.current !== targetFileId) return;

        if (failed) {
          // Keep dirty + error; require explicit Retry or a newer queued save.
          return;
        }

        if (activeSaveCountRef.current > 0) {
          updateSaveState("saving");
          return;
        }

        const currentHtml = editorRef.current?.getHTML() ?? snapshot;
        if (currentHtml === lastSavedSnapshotRef.current) {
          dirtyRef.current = false;
          updateSaveState("saved");
          setErrorMessage(null);
          if (mountedRef.current) setLastSavedAt(Date.now());
        } else {
          dirtyRef.current = true;
          updateSaveState("unsaved");
          // Normally an edit event already scheduled this. Flush if needed.
          if (pendingTimerRef.current === null) scheduleSaveRef.current?.();
        }
      }
    };

    activeSaveCountRef.current += 1;
    savingRef.current = true;
    if (mountedRef.current && fileIdRef.current === targetFileId) {
      updateSaveState("saving");
      setErrorMessage(null);
    }

    const run = saveChainRef.current.then(operation, operation);
    saveChainRef.current = run.then(
      () => undefined,
      () => undefined,
    );
    await run;
  }, [clearPendingSave, saveNote, updateSaveState]);

  const scheduleSave = useCallback(() => {
    clearPendingSave();
    pendingTimerRef.current = setTimeout(() => {
      pendingTimerRef.current = null;
      void requestSave().catch(() => undefined);
    }, AUTOSAVE_DELAY_MS);
  }, [clearPendingSave, requestSave]);

  useEffect(() => {
    requestSaveRef.current = async () => {
      try {
        await requestSave();
      } catch {
        // Request state already exposes error.
      }
    };
    scheduleSaveRef.current = scheduleSave;
  }, [requestSave, scheduleSave]);

  // Reset per-file state; flush changed content before switching or unmounting.
  useEffect(() => {
    if (!fileId) {
      clearPendingSave();
      fileIdRef.current = null;
      return;
    }

    clearPendingSave();
    lastSavedSnapshotRef.current = "";
    dirtyRef.current = false;
    loadedFileRef.current = null;
    fileIdRef.current = fileId;
    updateSaveState("idle");
    setErrorMessage(null);

    return () => {
      const currentEditor = editorRef.current;
      const targetFileId = fileIdRef.current;
      const snapshot = currentEditor?.getHTML() ?? "";

      if (
        targetFileId === fileId &&
        currentEditor &&
        (dirtyRef.current ||
          pendingTimerRef.current !== null ||
          snapshot !== lastSavedSnapshotRef.current)
      ) {
        // requestSave reads target + snapshot synchronously before hydration.
        void requestSaveRef.current?.();
      }
      clearPendingSave();
    };
  }, [clearPendingSave, editor, fileId, updateSaveState]);

  // Hydrate per file; only replace clean remote changes, never local work.
  useEffect(() => {
    if (!editor || !fileId || notes === undefined) return;

    const savedContent = savedNote ?? "";
    const fileChanged = loadedFileRef.current !== fileId;

    if (fileChanged) {
      remoteApplyingRef.current = true;
      editor.commands.setContent(savedContent, { emitUpdate: false });
      remoteApplyingRef.current = false;

      lastSavedSnapshotRef.current = editor.getHTML();
      dirtyRef.current = false;
      clearPendingSave();
      loadedFileRef.current = fileId;
      updateSaveState(savedContent ? "saved" : "idle");
      setErrorMessage(null);
      return;
    }

    if (dirtyRef.current || savingRef.current || pendingTimerRef.current) return;
    if (savedContent === lastSavedSnapshotRef.current) return;

    if (savedContent === editor.getHTML()) {
      lastSavedSnapshotRef.current = savedContent;
      dirtyRef.current = false;
      updateSaveState("saved");
      return;
    }

    remoteApplyingRef.current = true;
    editor.commands.setContent(savedContent, { emitUpdate: false });
    remoteApplyingRef.current = false;
    lastSavedSnapshotRef.current = editor.getHTML();
    dirtyRef.current = false;
    updateSaveState("saved");
  }, [clearPendingSave, editor, fileId, notes, savedNote, updateSaveState]);

  // Ordinary edits share the same serialized save path as manual/AI saves.
  useEffect(() => {
    if (!editor || !fileId) return;

    const onUpdate = () => {
      if (remoteApplyingRef.current) return;

      const currentHtml = editor.getHTML();
      if (currentHtml === lastSavedSnapshotRef.current) {
        dirtyRef.current = false;
        clearPendingSave();
        if (!savingRef.current) updateSaveState("saved");
        return;
      }

      dirtyRef.current = true;
      updateSaveState(savingRef.current ? "saving" : "unsaved");
      scheduleSave();
    };

    editor.on("update", onUpdate);
    return () => {
      editor.off("update", onUpdate);
    };
  }, [clearPendingSave, editor, fileId, scheduleSave, updateSaveState]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearPendingSave();
    };
  }, [clearPendingSave]);

  // Keyboard saving uses the same serialized queue.
  useEffect(() => {
    if (!editor || !fileId) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void requestSave().catch(() => undefined);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, fileId, requestSave]);

  // Browser-level accidental navigation safeguard. App-controlled flushes
  // still await Convex before changing routes.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current && pendingTimerRef.current === null) return;
      void requestSave().catch(() => undefined);
      event.preventDefault();
      event.returnValue = "";
    };
    const onPageHide = () => {
      if (dirtyRef.current || pendingTimerRef.current !== null) {
        void requestSave().catch(() => undefined);
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [requestSave]);

  const saveNow = useCallback(async () => {
    await requestSave();
  }, [requestSave]);

  return {
    saveState,
    errorMessage,
    lastSavedAt,
    saveNow,
    flushPendingSave: saveNow,
  };
}
