import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import { AllSelection, NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  findBlockAtPosition,
  getBlocks,
  type BlockInfo,
  type BlockMoveDirection,
} from "./blocks";

/**
 * Block-level keyboard behavior (Phase 4).
 *
 * Enter/Backspace merging and arrow navigation are native
 * ProseMirror/TipTap behavior and are left untouched. This
 * extension adds:
 *  - Mod+Shift+ArrowUp/Down moves the current block (keeping the caret).
 *  - Backspace on an empty block removes a preceding divider/image, or
 *    turns an empty heading/code block back into a paragraph.
 *  - Mod+A (Notion-style): the first press selects only the current
 *    top-level block; pressing it again while that block is fully
 *    selected expands the selection to the whole document.
 */

function selectionInside(
  editor: Editor,
  block: BlockInfo,
): { fromOffset: number; toOffset: number } {
  const { from, to } = editor.state.selection;
  const clamp = (value: number) =>
    Math.max(0, Math.min(block.node.nodeSize - 1, value - block.from));
  return { fromOffset: clamp(from), toOffset: clamp(to) };
}

/**
 * Move the block containing the selection one step, preserving the caret.
 * Done in a single transaction so the selection survives atomic dispatch
 * (e.g. when invoked through editor.commands.keyboardShortcut, which captures
 * transactions) as well as normal key handling.
 */
export function moveSelectedBlock(
  editor: Editor,
  direction: BlockMoveDirection,
): boolean {
  const { state } = editor;
  const block = findBlockAtPosition(state.doc, state.selection.from);
  if (!block?.id) return false;

  const blocks = getBlocks(state.doc);
  const index = blocks.findIndex((b) => b.id === block.id);
  const neighbour =
    direction === "up" ? blocks[index - 1] : blocks[index + 1];
  if (!neighbour) return false;

  const offsets = selectionInside(editor, block);
  const newFrom =
    direction === "up"
      ? block.from - neighbour.node.nodeSize
      : block.from + neighbour.node.nodeSize;

  const tr = state.tr;
  if (direction === "up") {
    tr.delete(block.from, block.to);
    tr.insert(neighbour.from, block.node);
  } else {
    tr.insert(neighbour.to, block.node);
    tr.delete(block.from, block.to);
  }

  if (block.node.isLeaf) {
    tr.setSelection(NodeSelection.create(tr.doc, newFrom));
  } else {
    const maxOffset = block.node.nodeSize - 1;
    const from = newFrom + Math.max(1, Math.min(offsets.fromOffset, maxOffset));
    const to = newFrom + Math.max(1, Math.min(offsets.toOffset, maxOffset));
    tr.setSelection(
      from === to
        ? TextSelection.create(tr.doc, from)
        : TextSelection.create(tr.doc, from, to),
    );
  }

  editor.view.dispatch(tr);
  editor.view.focus();
  return true;
}

/**
 * Backspace on an empty text block: remove the preceding divider/image
 * (undoing its insertion), else downgrade an empty heading/code block to a
 * paragraph. Everything else is left to ProseMirror (merge/lift/no-op).
 */
export function handleEmptyBlockBackspace(editor: Editor): boolean {
  const { state } = editor;
  const { selection } = state;
  if (!selection.empty) return false;

  const block = findBlockAtPosition(state.doc, selection.from);
  if (!block?.id || !block.node.isTextblock) return false;
  // Caret must be at the very start of the block, and the block must be empty.
  if (selection.from !== block.from + 1) return false;
  if (block.node.content.size !== 0) return false;

  const previous = getBlocks(state.doc)[block.index - 1];
  if (previous && (previous.type === "horizontalRule" || previous.type === "image")) {
    const tr = state.tr.delete(previous.from, previous.to);
    const pos = tr.mapping.map(selection.from);
    tr.setSelection(TextSelection.create(tr.doc, pos));
    editor.view.dispatch(tr);
    return true;
  }

  if (block.type === "heading" || block.type === "codeBlock") {
    const tr = state.tr.setBlockType(
      block.from,
      block.to,
      editor.schema.nodes.paragraph,
      { blockId: block.id },
    );
    editor.view.dispatch(tr);
    return true;
  }

  return false;
}

/**
 * Content range of a top-level block: the positions a selection must span
 * to cover the whole block. Text blocks span their inline content;
 * container blocks (lists, blockquotes) span from the first inner text
 * position to the last, because a TextSelection endpoint must point into
 * a node with inline content — `block.from + 1` / `block.to - 1` would
 * land on the container itself. Leaf blocks span the node itself.
 */
export function getBlockContentRange(block: BlockInfo): {
  from: number;
  to: number;
} {
  const { node, from, to } = block;
  if (node.isLeaf) return { from, to };

  let firstPos = from;
  let firstNode = node;
  while (!firstNode.isTextblock && !firstNode.isLeaf) {
    firstPos += 1;
    firstNode = firstNode.firstChild!;
  }
  const contentFrom = firstNode.isTextblock ? firstPos + 1 : firstPos;

  let lastPos = to;
  let lastNode = node;
  while (!lastNode.isTextblock && !lastNode.isLeaf) {
    lastPos -= 1;
    lastNode = lastNode.lastChild!;
  }
  const contentTo = lastNode.isTextblock ? lastPos - 1 : lastPos;

  return { from: contentFrom, to: contentTo };
}

/**
 * Remembers the empty-block range selected by a previous Mod+A. An empty
 * block's content range is a single caret position, so range equality
 * alone cannot tell "caret there" from "block already selected" — the
 * second press must still expand to select-all.
 */
const lastEmptyBlockSelectAll = new WeakMap<
  Editor,
  { from: number; to: number }
>();

/**
 * Notion-style select-all. If the current selection does not already cover
 * the block containing it, select that block only; if it does (or already
 * spans beyond one block), select the whole document. Returns whether
 * the shortcut was handled.
 */
export function handleSelectAll(editor: Editor): boolean {
  const { doc, selection } = editor.state;
  const docTo = doc.content.size;
  if (
    selection instanceof AllSelection ||
    (selection.from === 0 && selection.to === docTo)
  ) {
    return true;
  }

  const block =
    findBlockAtPosition(doc, selection.from) ??
    findBlockAtPosition(doc, Math.max(0, selection.to - 1)) ??
    (selection.from >= docTo ? getBlocks(doc).at(-1) ?? null : null);
  if (!block) return false;

  const range = getBlockContentRange(block);
  const coversBlock = selection.from <= range.from && selection.to >= range.to;
  const expandToDocument = () => new AllSelection(doc);
  // Container blocks can produce an edge range (e.g. an empty list item)
  // that TextSelection rejects; fall back to selecting the whole node.
  const selectBlock = () => {
    if (block.node.isLeaf || range.from > range.to) {
      return NodeSelection.create(doc, block.from);
    }
    try {
      return TextSelection.create(doc, range.from, range.to);
    } catch {
      return NodeSelection.create(doc, block.from);
    }
  };

  let next: AllSelection | NodeSelection | TextSelection;
  if (coversBlock && range.from !== range.to) {
    // Block already fully selected (or selection spans past it): expand.
    lastEmptyBlockSelectAll.delete(editor);
    next = expandToDocument();
  } else if (coversBlock) {
    // Empty block: the first press selects it (a caret is all there is to
    // select); only a consecutive press expands to the whole document.
    const last = lastEmptyBlockSelectAll.get(editor);
    if (last?.from === selection.from && last?.to === selection.to) {
      lastEmptyBlockSelectAll.delete(editor);
      next = expandToDocument();
    } else {
      lastEmptyBlockSelectAll.set(editor, { from: range.from, to: range.to });
      next = selectBlock();
    }
  } else {
    lastEmptyBlockSelectAll.delete(editor);
    next = selectBlock();
  }

  try {
    editor.view.dispatch(editor.state.tr.setSelection(next));
    return true;
  } catch {
    return false;
  }
}

export const BlockKeymap = Extension.create({
  name: "blockKeymap",

  addKeyboardShortcuts() {
    return {
      // "Mod" is Cmd on macOS and Ctrl elsewhere. TapTap's core keymap also
      // binds "Mod-a" (select all) and, on macOS, "Ctrl-a" (line start), so
      // all three spellings are claimed to guarantee block-first select-all.
      "Mod-a": () => handleSelectAll(this.editor),
      "Ctrl-a": () => handleSelectAll(this.editor),
      "Meta-a": () => handleSelectAll(this.editor),
      "Mod-Shift-ArrowUp": () => moveSelectedBlock(this.editor, "up"),
      "Mod-Shift-ArrowDown": () => moveSelectedBlock(this.editor, "down"),
      Backspace: () => handleEmptyBlockBackspace(this.editor),
    };
  },
});
