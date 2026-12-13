import type { Editor } from "@tiptap/core";
import type {
  Fragment,
  Node as ProseMirrorNode,
  Schema,
} from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  BLOCK_ID_ATTR,
  generateBlockId,
  TOP_LEVEL_BLOCK_TYPES,
  type TopLevelBlockType,
} from "./BlockId";

/**
 * Block-level operations over the native ProseMirror document model.
 * A block is a top-level node (paragraph, heading, list, quote, ...);
 * see BlockId.ts. These helpers are the foundation for the Phase 2
 * block interaction UI and are covered by blocks.test.ts.
 */

export interface BlockInfo {
  /** Stable id (null only transiently before the BlockId plugin runs). */
  id: string | null;
  type: TopLevelBlockType;
  /** Zero-based position among top-level blocks. */
  index: number;
  /** Position of the node start in the document. */
  from: number;
  /** Position just after the node ends (from + node.nodeSize). */
  to: number;
  node: ProseMirrorNode;
}

export function getBlocks(doc: ProseMirrorNode): BlockInfo[] {
  const blocks: BlockInfo[] = [];
  doc.forEach((node, from, index) => {
    if (
      TOP_LEVEL_BLOCK_TYPES.includes(node.type.name as TopLevelBlockType)
    ) {
      blocks.push({
        id: (node.attrs[BLOCK_ID_ATTR] as string | null) ?? null,
        type: node.type.name as TopLevelBlockType,
        index,
        from,
        to: from + node.nodeSize,
        node,
      });
    }
  });
  return blocks;
}

export function findBlockById(
  doc: ProseMirrorNode,
  id: string,
): BlockInfo | null {
  if (!id) return null;
  return getBlocks(doc).find((block) => block.id === id) ?? null;
}

/** Top-level block containing `pos` (e.g. a selection/cursor position). */
export function findBlockAtPosition(
  doc: ProseMirrorNode,
  pos: number,
): BlockInfo | null {
  return (
    getBlocks(doc).find((block) => pos >= block.from && pos < block.to) ??
    null
  );
}

export function getBlockText(block: BlockInfo): string {
  return block.node.textContent;
}

export interface InsertBlockInput {
  type: TopLevelBlockType;
  /** Plain text for text blocks; first item text for lists. */
  text?: string;
  /** Heading level when type is "heading" (1–3 used by the toolbar/slash). */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Task checked state when type is "taskList". */
  checked?: boolean;
  /** Image src/alt when type is "image". */
  src?: string;
  alt?: string;
  /** Insert after this block id; null/omitted inserts at the end. */
  afterBlockId?: string | null;
  /** Insert before this block id (takes precedence over afterBlockId). */
  beforeBlockId?: string | null;
}

function textNode(schema: Schema, text?: string) {
  return text ? schema.text(text) : undefined;
}

export function createBlockNode(
  schema: Schema,
  input: InsertBlockInput,
  id: string = generateBlockId(),
): ProseMirrorNode {
  const attrs = { [BLOCK_ID_ATTR]: id };
  const text = textNode(schema, input.text);

  switch (input.type) {
    case "paragraph":
      return schema.nodes.paragraph.create(attrs, text);
    case "heading":
      return schema.nodes.heading.create(
        { ...attrs, level: input.level ?? 1 },
        text,
      );
    case "codeBlock":
      return schema.nodes.codeBlock.create(attrs, text);
    case "blockquote":
      return schema.nodes.blockquote.create(attrs, [
        schema.nodes.paragraph.create(null, text),
      ]);
    case "bulletList":
      return schema.nodes.bulletList.create(attrs, [
        schema.nodes.listItem.create(null, [
          schema.nodes.paragraph.create(null, text),
        ]),
      ]);
    case "orderedList":
      return schema.nodes.orderedList.create(attrs, [
        schema.nodes.listItem.create(null, [
          schema.nodes.paragraph.create(null, text),
        ]),
      ]);
    case "taskList":
      return schema.nodes.taskList.create(attrs, [
        schema.nodes.taskItem.create({ checked: input.checked ?? false }, [
          schema.nodes.paragraph.create(null, text),
        ]),
      ]);
    case "image":
      return schema.nodes.image.create({
        ...attrs,
        src: input.src ?? "",
        alt: input.alt ?? null,
      });
    case "horizontalRule":
      return schema.nodes.horizontalRule.create(attrs);
  }
}

/**
 * Insert a new block (before `beforeBlockId`, else after `afterBlockId`,
 * else at the end). Returns its id.
 */
export function insertBlock(editor: Editor, input: InsertBlockInput): string {
  const id = generateBlockId();
  const node = createBlockNode(editor.schema, input, id);
  const before = input.beforeBlockId
    ? findBlockById(editor.state.doc, input.beforeBlockId)
    : null;
  const after = input.afterBlockId
    ? findBlockById(editor.state.doc, input.afterBlockId)
    : null;
  const pos = before
    ? before.from
    : after
      ? after.to
      : editor.state.doc.content.size;
  editor.view.dispatch(editor.state.tr.insert(pos, node));
  return id;
}

/** Place the cursor in a block (text cursor for text blocks, node selection for leaves) and focus the editor. */
export function focusBlockById(
  editor: Editor,
  id: string,
  edge: "start" | "end" = "start",
): boolean {
  const block = findBlockById(editor.state.doc, id);
  if (!block) return false;

  let tr = editor.state.tr;
  if (block.node.isTextblock) {
    const pos = edge === "start" ? block.from + 1 : block.to - 1;
    tr = tr.setSelection(TextSelection.create(editor.state.doc, pos));
  } else if (block.node.isLeaf) {
    tr = tr.setSelection(NodeSelection.create(editor.state.doc, block.from));
  } else {
    // Container blocks (lists/quotes): first text position inside.
    const pos = edge === "start" ? block.from + 1 : block.to - 1;
    tr = tr.setSelection(TextSelection.create(editor.state.doc, pos));
  }
  editor.view.dispatch(tr);
  editor.view.focus();
  return true;
}

/** Block types a block can be turned into from the block menu. */
export type TurnIntoBlockType = Exclude<TopLevelBlockType, "image">;

export interface TurnBlockTypeInput {
  type: TurnIntoBlockType;
  /** Heading level when type is "heading". */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Logical content lines of a block, used for type conversion:
 * text blocks give their inline content; quotes/lists give one unit per
 * inner paragraph / list item. Inline fragments (marks) are preserved.
 */
function blockContentUnits(block: BlockInfo, schema: Schema): Fragment[] {
  const { node } = block;
  if (node.isTextblock) return [node.content];

  if (node.type.name === "blockquote") {
    const units: Fragment[] = [];
    node.forEach((child) => units.push(child.content));
    return units.length > 0 ? units : [schema.nodes.paragraph.create().content];
  }

  if (
    node.type.name === "bulletList" ||
    node.type.name === "orderedList" ||
    node.type.name === "taskList"
  ) {
    const units: Fragment[] = [];
    node.forEach((item) => {
      const first = item.firstChild;
      units.push(
        first ? first.content : schema.nodes.paragraph.create().content,
      );
    });
    return units.length > 0 ? units : [schema.nodes.paragraph.create().content];
  }

  return [];
}

function textFromFragment(
  schema: Schema,
  units: Fragment[],
  separator: string,
): string {
  return units
    .map((unit) => unit.textBetween(0, unit.size, "\n", "\n"))
    .join(separator);
}

/**
 * Change a block's type, preserving inline formatting where the target
 * supports it. The first resulting block keeps the original block id;
 * lists/quotes converted to text produce one block per item/paragraph.
 */
export function turnBlockTypeById(
  editor: Editor,
  id: string,
  input: TurnBlockTypeInput,
): boolean {
  const block = findBlockById(editor.state.doc, id);
  if (!block) return false;
  if (block.type === input.type) {
    const isLevelChange =
      block.type === "heading" &&
      input.type === "heading" &&
      block.node.attrs.level !== (input.level ?? 1);
    if (!isLevelChange) return false;
  }

  const schema = editor.schema;
  const attrs = { [BLOCK_ID_ATTR]: id };
  const units = blockContentUnits(block, schema);
  const paragraphs = (content: Fragment) =>
    schema.nodes.paragraph.create(null, content);
  let replacement: ProseMirrorNode | Fragment | ProseMirrorNode[];

  switch (input.type) {
    case "paragraph":
    case "heading": {
      const createTextBlock = (content: Fragment, blockId?: string) =>
        input.type === "heading"
          ? schema.nodes.heading.create(
              {
                ...(blockId ? { [BLOCK_ID_ATTR]: blockId } : null),
                level: input.level ?? 1,
              },
              content,
            )
          : schema.nodes.paragraph.create(
              blockId ? { [BLOCK_ID_ATTR]: blockId } : null,
              content,
            );
      replacement =
        units.length <= 1
          ? createTextBlock(
              units[0] ?? schema.nodes.paragraph.create().content,
              id,
            )
          : units.map((unit, i) =>
              createTextBlock(unit, i === 0 ? id : undefined),
            );
      break;
    }
    case "codeBlock": {
      const text = textFromFragment(schema, units, "\n");
      replacement = schema.nodes.codeBlock.create(
        attrs,
        text ? schema.text(text) : undefined,
      );
      break;
    }
    case "blockquote":
      replacement = schema.nodes.blockquote.create(
        attrs,
        units.map((unit) => paragraphs(unit)),
      );
      break;
    case "bulletList":
    case "orderedList":
    case "taskList": {
      const listNode =
        input.type === "bulletList"
          ? schema.nodes.bulletList
          : input.type === "orderedList"
            ? schema.nodes.orderedList
            : schema.nodes.taskList;
      const itemNode =
        input.type === "taskList"
          ? schema.nodes.taskItem
          : schema.nodes.listItem;
      replacement = listNode.create(
        attrs,
        units.map((unit) =>
          itemNode.create(
            input.type === "taskList" ? { checked: false } : null,
            [paragraphs(unit)],
          ),
        ),
      );
      break;
    }
    case "horizontalRule":
      replacement = schema.nodes.horizontalRule.create(attrs);
      break;
  }

  const tr = editor.state.tr.replaceWith(block.from, block.to, replacement);
  editor.view.dispatch(tr);
  return true;
}

/**
 * Replace the plain-text content of a text block (paragraph/heading/codeBlock)
 * without touching any other block. Inline formatting of the old content is
 * replaced; use editor transactions for mark-preserving edits.
 */
export function updateBlockTextById(
  editor: Editor,
  id: string,
  text: string,
): boolean {
  const block = findBlockById(editor.state.doc, id);
  if (!block || !block.node.isTextblock) return false;

  const tr = editor.state.tr;
  if (text) {
    tr.replaceWith(
      block.from + 1,
      block.to - 1,
      editor.schema.text(text),
    );
  } else {
    tr.delete(block.from + 1, block.to - 1);
  }
  editor.view.dispatch(tr);
  return true;
}

/** Delete a block. Deleting the only block leaves one empty paragraph (doc requires block+). */
export function deleteBlockById(editor: Editor, id: string): boolean {
  if (!id) return false;
  const blocks = getBlocks(editor.state.doc);
  const block = blocks.find((b) => b.id === id);
  if (!block) return false;

  const tr = editor.state.tr;
  if (blocks.length === 1) {
    tr.replaceWith(
      block.from,
      block.to,
      createBlockNode(editor.schema, { type: "paragraph" }),
    );
  } else {
    tr.delete(block.from, block.to);
  }
  editor.view.dispatch(tr);
  return true;
}

/** Duplicate a block directly after itself, with a fresh id. Returns the new id. */
export function duplicateBlockById(
  editor: Editor,
  id: string,
): string | null {
  const block = findBlockById(editor.state.doc, id);
  if (!block) return null;

  const newId = generateBlockId();
  const copy = block.node.type.create(
    { ...block.node.attrs, [BLOCK_ID_ATTR]: newId },
    block.node.content,
    block.node.marks,
  );
  editor.view.dispatch(editor.state.tr.insert(block.to, copy));
  return newId;
}

export type BlockMoveDirection = "up" | "down";

/** Move a block one step up/down, swapping with its neighbour. */
export function moveBlockById(
  editor: Editor,
  id: string,
  direction: BlockMoveDirection,
): boolean {
  if (!id) return false;
  const blocks = getBlocks(editor.state.doc);
  const index = blocks.findIndex((b) => b.id === id);
  if (index < 0) return false;

  const block = blocks[index];
  const neighbour =
    direction === "up" ? blocks[index - 1] : blocks[index + 1];
  if (!neighbour) return false;

  const tr = editor.state.tr;
  if (direction === "up") {
    // Delete first: the neighbour's position (before the block) is unaffected.
    tr.delete(block.from, block.to);
    tr.insert(neighbour.from, block.node);
  } else {
    // Insert first: the block's own range is unaffected by inserting after it.
    tr.insert(neighbour.to, block.node);
    tr.delete(block.from, block.to);
  }
  editor.view.dispatch(tr);
  return true;
}

/** Move a block to an absolute index by repeated single steps. */
export function moveBlockToIndex(
  editor: Editor,
  id: string,
  targetIndex: number,
): boolean {
  if (!id) return false;
  const blocks = getBlocks(editor.state.doc);
  const current = blocks.findIndex((b) => b.id === id);
  if (current < 0) return false;

  const target = Math.max(
    0,
    Math.min(blocks.length - 1, Math.trunc(targetIndex)),
  );
  let moved = false;
  let index = current;
  while (index < target) {
    moved = moveBlockById(editor, id, "down") || moved;
    index += 1;
  }
  while (index > target) {
    moved = moveBlockById(editor, id, "up") || moved;
    index -= 1;
  }
  return moved;
}
