import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { EditorLink } from "./EditorLink";
import { BlockId } from "./BlockId";
import { BlockKeymap } from "./BlockKeymap";

/**
 * Single source of truth for the editor schema. Extracted from the workspace
 * page so the exact production schema can be built headlessly in tests.
 */
export function createEditorExtensions() {
  return [
    StarterKit.configure({
      underline: false,
      link: false,
    }),
    Placeholder.configure({
      placeholder: "Start writing your amazing document...",
    }),
    TextAlign.configure({
      types: ["heading", "paragraph"],
    }),
    Underline,
    EditorLink.configure({
      openOnClick: false,
    }),
    Image,
    Highlight,
    TaskList,
    TaskItem.configure({
      nested: true,
    }),
    BlockId,
    BlockKeymap,
  ];
}
