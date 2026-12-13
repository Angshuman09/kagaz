'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import type { LucideIcon } from "lucide-react";
import {
  CheckSquare,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  SquareCode,
} from "lucide-react";
import type { EditorRange } from "./links";
import {
  findBlockAtPosition,
  focusBlockById,
  getBlocks,
  turnBlockTypeById,
} from "./blocks";

export interface SlashState {
  range: EditorRange;
  query: string;
}

export interface SlashCommandDefinition {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  icon: LucideIcon;
  run: (editor: Editor, range: EditorRange) => void;
}

/**
 * Block commands only (BUILD.md Phase 3). Inline-mark commands were
 * removed: formatting belongs to the toolbar / floating menu.
 */
export const slashCommands: SlashCommandDefinition[] = [
  {
    id: "paragraph",
    title: "Paragraph",
    description: "Plain text block",
    keywords: ["p", "text", "paragraph"],
    icon: Pilcrow,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    id: "h1",
    title: "Heading 1",
    description: "Large section heading",
    keywords: ["heading1", "title", "h1"],
    icon: Heading1,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run(),
  },
  {
    id: "h2",
    title: "Heading 2",
    description: "Medium section heading",
    keywords: ["heading2", "subtitle", "h2"],
    icon: Heading2,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    id: "h3",
    title: "Heading 3",
    description: "Small section heading",
    keywords: ["heading3", "h3"],
    icon: Heading3,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run(),
  },
  {
    id: "bullet",
    title: "Bullet list",
    description: "Create a simple list",
    keywords: ["ul", "unordered", "list", "bullets"],
    icon: List,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    id: "numbered",
    title: "Numbered list",
    description: "Create an ordered list",
    keywords: ["ol", "ordered", "number", "numbers", "list"],
    icon: ListOrdered,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    id: "todo",
    title: "Todo",
    description: "Track a task with a checkbox",
    keywords: ["todo", "check", "task", "checkbox", "checklist"],
    icon: CheckSquare,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleTaskList().run(),
  },
  {
    id: "quote",
    title: "Blockquote",
    description: "Capture a quotation",
    keywords: ["blockquote", "quote"],
    icon: Quote,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
  },
  {
    id: "code",
    title: "Code block",
    description: "Preformatted code",
    keywords: ["codeblock", "code-block", "pre", "snippet"],
    icon: SquareCode,
    run: (editor, range) =>
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    id: "divider",
    title: "Divider",
    description: "Visual separator",
    keywords: ["divider", "hr", "rule", "separator", "line"],
    icon: Minus,
    run: (editor, range) => {
      // Replace the (empty) slash block with a divider, then move focus
      // to the block after it so typing continues in the right place.
      const block = findBlockAtPosition(editor.state.doc, range.from);
      if (!block?.id || !turnBlockTypeById(editor, block.id, { type: "horizontalRule" })) {
        editor.chain().focus().deleteRange(range).setHorizontalRule().run();
        return;
      }
      const blocks = getBlocks(editor.state.doc);
      const index = blocks.findIndex((b) => b.id === block.id);
      const next = blocks[index + 1];
      if (next?.id) {
        focusBlockById(editor, next.id);
      } else {
        editor.commands.focus();
      }
    },
  },
];

export function filteredSlashCommands(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return slashCommands;

  return slashCommands.filter((command) =>
    [command.id, command.title, command.description, ...command.keywords]
      .join(" ")
      .toLowerCase()
      .includes(normalized),
  );
}

/**
 * Slash commands trigger only in an empty block: the cursor's parent must
 * contain nothing but the "/query" being typed (nothing before the slash,
 * nothing after the cursor). Typing "/" mid-sentence stays plain text.
 */
export function findSlashQuery(editor: Editor): SlashState | null {
  const { selection } = editor.state;
  if (!selection.empty || !editor.isFocused) return null;

  const { $from } = selection;
  if ($from.parent.type.name === "codeBlock") return null;

  const textBeforeCursor = $from.parent.textBetween(
    0,
    $from.parentOffset,
    "\0",
    "\0",
  );
  const match = textBeforeCursor.match(/^\/([\w-]*)$/);
  if (!match) return null;

  // Nothing may follow the cursor in this block either.
  if ($from.parent.textContent !== textBeforeCursor) return null;

  const from = selection.from - match[0].length;
  if (from < 0) return null;

  return {
    range: { from, to: selection.from },
    query: (match[1] ?? "").toLowerCase(),
  };
}

export function SlashCommand({ editor }: { editor: Editor }) {
  const [slashState, setSlashState] = useState<SlashState | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const queryRef = useRef("");
  // Set on Escape: don't reopen for the identical "/query" at the same
  // position (e.g. on the next arrow-key selection update). Typing more
  // (query changes) or deleting the slash reopens/clears normally.
  const dismissedRef = useRef<{ from: number; query: string } | null>(null);

  const closeSlash = useCallback(() => {
    setSlashState(null);
    queryRef.current = "";
  }, []);

  const dismissSlash = useCallback(() => {
    if (slashState) {
      dismissedRef.current = { from: slashState.range.from, query: slashState.query };
    }
    closeSlash();
  }, [closeSlash, slashState]);

  useEffect(() => {
    const syncSlash = () => {
      const next = findSlashQuery(editor);
      if (!next) {
        dismissedRef.current = null;
        setSlashState(null);
        queryRef.current = "";
        return;
      }

      const dismissed = dismissedRef.current;
      if (
        dismissed &&
        dismissed.from === next.range.from &&
        dismissed.query === next.query
      ) {
        setSlashState(null);
        return;
      }

      if (queryRef.current !== next.query) {
        queryRef.current = next.query;
        setActiveIndex(0);
      }
      setSlashState(next);
    };

    editor.on("update", syncSlash);
    editor.on("selectionUpdate", syncSlash);
    editor.on("blur", closeSlash);

    return () => {
      editor.off("update", syncSlash);
      editor.off("selectionUpdate", syncSlash);
      editor.off("blur", closeSlash);
    };
  }, [closeSlash, editor]);

  const filteredCommands = useMemo(
    () => filteredSlashCommands(slashState?.query ?? ""),
    [slashState?.query],
  );
  const selectedIndex =
    filteredCommands.length === 0
      ? 0
      : Math.min(activeIndex, filteredCommands.length - 1);

  const runCommand = useCallback(
    (command: SlashCommandDefinition) => {
      if (!slashState) return;
      const range = slashState.range;
      closeSlash();
      command.run(editor, range);
    },
    [closeSlash, editor, slashState],
  );

  useEffect(() => {
    if (!slashState) return;

    const dom = editor.view.dom;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismissSlash();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        event.stopPropagation();
        if (filteredCommands.length > 0) {
          setActiveIndex(
            (current) => (current + 1) % filteredCommands.length,
          );
        }
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        if (filteredCommands.length > 0) {
          setActiveIndex(
            (current) =>
              (current - 1 + filteredCommands.length) % filteredCommands.length,
          );
        }
        return;
      }

      if (
        (event.key === "Enter" && !event.shiftKey) ||
        (event.key === "Tab" && !event.shiftKey)
      ) {
        event.preventDefault();
        event.stopPropagation();
        const command = filteredCommands[selectedIndex];
        if (command) runCommand(command);
        return;
      }

      // Keep slash-command keyboard handling from leaking into editor shortcuts.
      if (event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    dom.addEventListener("keydown", handleKeyDown, true);
    return () => dom.removeEventListener("keydown", handleKeyDown, true);
  }, [dismissSlash, editor, filteredCommands, runCommand, selectedIndex, slashState]);

  useEffect(() => {
    if (!slashState) return;
    const selected = document.getElementById(
      `kagaz-slash-command-${filteredCommands[selectedIndex]?.id ?? ""}`,
    );
    selected?.scrollIntoView({ block: "nearest" });
  }, [filteredCommands, selectedIndex, slashState]);

  if (!slashState) return null;

  let left = 16;
  let top = 16;
  const menuWidth = 292;
  try {
    const coordinates = editor.view.coordsAtPos(slashState.range.from);
    left = Math.max(12, Math.min(coordinates.left, window.innerWidth - menuWidth - 12));
    top = Math.max(
      12,
      Math.min(coordinates.bottom + 8, window.innerHeight - 280),
    );
  } catch {
    // Keep the menu usable if a transient ProseMirror position is no longer valid.
  }

  return (
    <div
      ref={menuRef}
      role="listbox"
      aria-label="Slash commands"
      aria-activedescendant={
        filteredCommands[selectedIndex]
          ? `kagaz-slash-command-${filteredCommands[selectedIndex].id}`
          : undefined
      }
      className="fixed z-50 max-h-72 w-[292px] overflow-y-auto rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      style={{ left, top }}
    >
      <div className="px-2 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wide text-[var(--ink-muted)]">
        Commands
      </div>

      {filteredCommands.length === 0 ? (
        <div className="px-3 py-4 text-center text-sm text-[var(--ink-muted)]">
          No matching commands
        </div>
      ) : (
        filteredCommands.map((command, index) => {
          const Icon = command.icon;
          const selected = index === selectedIndex;
          return (
            <button
              key={command.id}
              id={`kagaz-slash-command-${command.id}`}
              type="button"
              role="option"
              aria-selected={selected}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => runCommand(command)}
              className={`flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors cursor-pointer ${
                selected
                  ? "bg-[var(--brand-soft)] text-[var(--ink)]"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
              }`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)]">
                <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-[var(--ink)]">
                  {command.title}
                </span>
                <span className="block truncate text-xs text-[var(--ink-muted)]">
                  {command.description}
                </span>
              </span>
            </button>
          );
        })
      )}

      <div className="mt-1 border-t border-[var(--hairline)] px-2 pb-1 pt-2 text-[10px] text-[var(--ink-muted)]">
        ↑↓ navigate · Enter select · Esc close
      </div>
    </div>
  );
}
