'use client'

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";

import "@tiptap/extension-highlight";
import "@tiptap/extension-underline";
import "@tiptap/extension-text-align";

import { EditorToolbar } from "./editor/EditorToolbar";
import { FloatingToolbar } from "./editor/FloatingToolbar";
import { SlashCommand } from "./editor/SlashCommand";
import { AiAssistant } from "./editor/AiAssistant";
import { ToolbarDivider } from "./editor/ToolbarButton";

interface EditorExtensionProps {
  editor: Editor | null;
  onSave: () => Promise<void>;
}

export const EditorExtension = ({ editor, onSave }: EditorExtensionProps) => {
  const [, setIsActive] = useState(false);

  useEffect(() => {
    if (!editor) return;

    const updateActiveState = () => {
      setIsActive((prev) => !prev);
    };

    editor.on("update", updateActiveState);
    editor.on("selectionUpdate", updateActiveState);

    return () => {
      editor.off("update", updateActiveState);
      editor.off("selectionUpdate", updateActiveState);
    };
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <>
      <div className="bg-white px-3 py-2">
        <div className="flex items-center gap-2 flex-wrap">
          <EditorToolbar editor={editor} />

          <ToolbarDivider />

          {/* Contextual AI writing, not a separate chatbot workspace. */}
          <AiAssistant editor={editor} onSave={onSave} />

          <FloatingToolbar editor={editor} />
          <SlashCommand editor={editor} />
        </div>
      </div>
    </>
  );
};
