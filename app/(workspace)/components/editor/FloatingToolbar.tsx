'use client'

import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Strikethrough,
  Underline,
  Unlink,
} from "lucide-react";
import { ToolbarButton } from "./ToolbarButton";
import { insertLink, unsetLink } from "./links";

export function FloatingToolbar({ editor }: { editor: Editor }) {
  return (
    <BubbleMenu
      editor={editor}
      pluginKey="kagaz-floating-formatting"
      updateDelay={100}
      appendTo={() => document.body}
      options={{
        placement: "top",
        offset: 8,
        flip: true,
        shift: true,
      }}
      shouldShow={({ editor, from, to }) =>
        editor.isEditable &&
        from !== to &&
        editor.state.doc.textBetween(from, to, " ").trim().length > 0
      }
      className="z-50 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div
        role="toolbar"
        aria-label="Selected text formatting"
        className="flex max-w-[min(92vw,34rem)] flex-wrap items-center gap-0.5"
      >
        <ToolbarButton
          icon={Heading1}
          label="Heading 1"
          active={editor.isActive("heading", { level: 1 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        />
        <ToolbarButton
          icon={Heading2}
          label="Heading 2"
          active={editor.isActive("heading", { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        />
        <ToolbarButton
          icon={Bold}
          label="Bold"
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          icon={Italic}
          label="Italic"
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          icon={Underline}
          label="Underline"
          active={editor.isActive("underline")}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        />
        <ToolbarButton
          icon={Strikethrough}
          label="Strikethrough"
          active={editor.isActive("strike")}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        />
        <ToolbarButton
          icon={Link2}
          label={editor.isActive("link") ? "Edit link" : "Add link"}
          active={editor.isActive("link")}
          onClick={() => insertLink(editor)}
        />
        {editor.isActive("link") && (
          <ToolbarButton
            icon={Unlink}
            label="Remove link"
            onClick={() => unsetLink(editor)}
          />
        )}
        <ToolbarButton
          icon={List}
          label="Bullet list"
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          icon={ListOrdered}
          label="Numbered list"
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          icon={Quote}
          label="Blockquote"
          active={editor.isActive("blockquote")}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        />
      </div>
    </BubbleMenu>
  );
}
