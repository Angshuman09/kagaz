"use client";

import { EditorExtension } from "./Editor-extension";
import { BlockActions } from "./editor/BlockActions";
import { EditorContent, Editor } from "@tiptap/react";

interface EditorExtensionProps {
  editor: Editor | null;
  onSave: () => Promise<void>;
}

export const TextEditor = ({ editor, onSave }: EditorExtensionProps) => {
  if (!editor) {
    return null;
  }

  return (
    <div
      data-kagaz-editor-card
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      {/* Toolbar */}
      <div className="sticky top-0 z-10 shrink-0 border-b border-[var(--hairline)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <EditorExtension editor={editor} onSave={onSave} />
      </div>

      {/* Editor Area */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto min-h-full w-full max-w-[680px] px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
          {/* Relative anchor for the block hover handle overlay. */}
          <div className="relative min-h-full">
            <BlockActions editor={editor} />
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </div>
  );
};
