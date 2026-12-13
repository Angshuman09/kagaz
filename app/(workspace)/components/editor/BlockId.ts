import { Extension, type Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { Transaction } from "@tiptap/pm/state";

/** Node attr carrying the stable block id; serialized to HTML as data-block-id. */
export const BLOCK_ID_ATTR = "blockId";
export const BLOCK_ID_HTML_ATTR = "data-block-id";

/**
 * A "block" is a top-level ProseMirror node. Lists and blockquotes are single
 * blocks (their children are not independently addressable) — see Phase 0 audit.
 */
export const TOP_LEVEL_BLOCK_TYPES = [
  "paragraph",
  "heading",
  "blockquote",
  "bulletList",
  "orderedList",
  "taskList",
  "codeBlock",
  "image",
  "horizontalRule",
] as const;

export type TopLevelBlockType = (typeof TOP_LEVEL_BLOCK_TYPES)[number];

let fallbackCounter = 0;

export function generateBlockId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    // Fallback for environments without WebCrypto (older browsers/tests).
    fallbackCounter += 1;
    return `block-${Date.now().toString(36)}-${fallbackCounter}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }
}

const blockIdPluginKey = new PluginKey("kagaz-block-id");

/**
 * Assign fresh ids to top-level blocks whose id is missing or duplicated
 * (first occurrence wins, matching paste/split expectations). Mutates `tr`;
 * returns whether anything changed.
 */
export function assignMissingBlockIds(
  tr: Transaction,
  doc: ProseMirrorNode,
): boolean {
  const seen = new Set<string>();
  let changed = false;
  doc.forEach((node, pos) => {
    if (!TOP_LEVEL_BLOCK_TYPES.includes(node.type.name as TopLevelBlockType)) {
      return;
    }
    const id = node.attrs[BLOCK_ID_ATTR] as string | null;
    if (!id || seen.has(id)) {
      const fresh = generateBlockId();
      tr.setNodeAttribute(pos, BLOCK_ID_ATTR, fresh);
      seen.add(fresh);
      changed = true;
    } else {
      seen.add(id);
    }
  });
  return changed;
}

/**
 * Synchronously assign ids to every top-level block that lacks a unique one.
 * Used on editor creation (the appendTransaction plugin only runs for later
 * transactions, not for the initial document).
 */
export function ensureBlockIds(editor: Editor): boolean {
  const tr = editor.state.tr;
  if (!assignMissingBlockIds(tr, editor.state.doc)) return false;
  editor.view.dispatch(tr);
  return true;
}

/**
 * Assigns a stable id to every top-level block that lacks one, and re-assigns
 * ids that were duplicated by splitting or pasting a block. Runs inside the
 * transaction that created the problem, so ids are never observable as
 * missing/duplicated, and legacy HTML (no ids) is backfilled on load.
 */
function createBlockIdPlugin() {
  return new Plugin({
    key: blockIdPluginKey,
    appendTransaction(transactions, _oldState, newState) {
      if (!transactions.some((tr) => tr.docChanged)) return null;
      const tr = newState.tr;
      return assignMissingBlockIds(tr, newState.doc) ? tr : null;
    },
  });
}

export const BlockId = Extension.create({
  name: "blockId",

  onCreate({ editor }) {
    ensureBlockIds(editor);
  },

  addGlobalAttributes() {
    return [
      {
        types: [...TOP_LEVEL_BLOCK_TYPES],
        attributes: {
          [BLOCK_ID_ATTR]: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              element.getAttribute(BLOCK_ID_HTML_ATTR),
            renderHTML: (attributes: Record<string, unknown>) => {
              const id = attributes[BLOCK_ID_ATTR];
              return typeof id === "string" && id
                ? { [BLOCK_ID_HTML_ATTR]: id }
                : {};
            },
          },
        },
      },
    ];
  },

  addProseMirrorPlugins() {
    return [createBlockIdPlugin()];
  },
});
