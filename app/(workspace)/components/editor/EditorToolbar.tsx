'use client'

import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  SquareCode,
  Strikethrough,
  Underline,
  Unlink,
} from "lucide-react";
import { ToolbarButton, ToolbarDivider } from "./ToolbarButton";
import { insertLink, unsetLink } from "./links";

export function EditorToolbar({ editor }: { editor: Editor }) {
  const setAlign = (alignment: "left" | "center" | "right") => {
    editor.chain().focus().setTextAlign(alignment).run();
  };

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="flex min-w-0 flex-wrap items-center gap-1"
    >
      {/* Block structure */}
      <ToolbarButton
        icon={Heading1}
        label="Heading 1"
        shortcut="Mod-Alt-1"
        active={editor.isActive("heading", { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
      />
      <ToolbarButton
        icon={Heading2}
        label="Heading 2"
        shortcut="Mod-Alt-2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      />
      <ToolbarButton
        icon={Heading3}
        label="Heading 3"
        shortcut="Mod-Alt-3"
        active={editor.isActive("heading", { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      />

      <ToolbarDivider />

      {/* Inline formatting */}
      <ToolbarButton
        icon={Bold}
        label="Bold"
        shortcut="Mod-B"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        icon={Italic}
        label="Italic"
        shortcut="Mod-I"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        icon={Underline}
        label="Underline"
        shortcut="Mod-U"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      />
      <ToolbarButton
        icon={Strikethrough}
        label="Strikethrough"
        shortcut="Mod-Shift-S"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      />
      <ToolbarButton
        icon={Code}
        label="Inline code"
        shortcut="Mod-E"
        active={editor.isActive("code")}
        onClick={() => editor.chain().focus().toggleCode().run()}
      />
      <ToolbarButton
        icon={Link2}
        label={editor.isActive("link") ? "Edit link" : "Add link"}
        shortcut="Mod-K"
        active={editor.isActive("link")}
        onClick={() => insertLink(editor)}
      />
      <ToolbarButton
        icon={Unlink}
        label="Remove link"
        disabled={!editor.isActive("link")}
        onClick={() => unsetLink(editor)}
      />
      <ToolbarButton
        icon={Highlighter}
        label="Highlight"
        active={editor.isActive("highlight")}
        onClick={() => editor.chain().focus().toggleHighlight().run()}
      />

      <ToolbarDivider />

      {/* Alignment */}
      <ToolbarButton
        icon={AlignLeft}
        label="Align left"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => setAlign("left")}
      />
      <ToolbarButton
        icon={AlignCenter}
        label="Align center"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => setAlign("center")}
      />
      <ToolbarButton
        icon={AlignRight}
        label="Align right"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => setAlign("right")}
      />

      <ToolbarDivider />

      {/* Lists and blocks */}
      <ToolbarButton
        icon={List}
        label="Bullet list"
        shortcut="Mod-Shift-8"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolbarButton
        icon={ListOrdered}
        label="Numbered list"
        shortcut="Mod-Shift-7"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
      <ToolbarButton
        icon={Quote}
        label="Blockquote"
        shortcut="Mod-Shift-B"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      />
      <ToolbarButton
        icon={SquareCode}
        label="Code block"
        shortcut="Mod-Alt-C"
        active={editor.isActive("codeBlock")}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
      />
    </div>
  );
}
