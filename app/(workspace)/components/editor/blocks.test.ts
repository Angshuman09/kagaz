import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { createEditorExtensions } from "./extensions";
import {
  deleteBlockById,
  duplicateBlockById,
  findBlockAtPosition,
  findBlockById,
  getBlocks,
  insertBlock,
  moveBlockById,
  focusBlockById,
  moveBlockToIndex,
  turnBlockTypeById,
  updateBlockTextById,
} from "./blocks";
import { ensureBlockIds } from "./BlockId";

let editor: Editor | null = null;

function createEditor(content = ""): Editor {
  editor?.destroy();
  editor = new Editor({
    extensions: createEditorExtensions(),
    content,
  });
  // The BlockId extension also normalizes on create (async mount tick);
  // run it synchronously here so ids exist immediately, as they do after
  // the first post-load transaction in production.
  ensureBlockIds(editor);
  return editor;
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

const texts = (e: Editor) => getBlocks(e.state.doc).map((b) => b.node.textContent);
const ids = (e: Editor) => getBlocks(e.state.doc).map((b) => b.id);

describe("BlockId extension", () => {
  it("assigns a stable unique id to every top-level block in legacy HTML", () => {
    const e = createEditor(
      "<h1>Title</h1><p>First</p><ul><li><p>Item</p></li></ul><blockquote><p>Quote</p></blockquote>",
    );

    const blocks = getBlocks(e.state.doc);
    // StarterKit's trailing-node keeps an empty paragraph after a
    // blockquote/list so the cursor can move below it.
    expect(blocks.map((b) => b.type)).toEqual([
      "heading",
      "paragraph",
      "bulletList",
      "blockquote",
      "paragraph",
    ]);
    expect(blocks[blocks.length - 1].node.textContent).toBe("");
    for (const block of blocks) {
      expect(block.id).toBeTruthy();
    }
    expect(new Set(ids(e)).size).toBe(blocks.length);

    // Ids are serialized into HTML so they survive save/reload.
    const html = e.getHTML();
    expect(html.match(/data-block-id="/g)).toHaveLength(blocks.length);

    // Reloading the serialized HTML restores the same ids (no churn).
    const before = ids(e);
    e.commands.setContent(html, { emitUpdate: false });
    expect(ids(e)).toEqual(before);
  });

  it("re-assigns a duplicated id created by inserting a copy of a block (paste)", () => {
    const e = createEditor("<p>Copy me</p>");
    const [block] = getBlocks(e.state.doc);

    e.view.dispatch(e.state.tr.insert(block.to, block.node));

    const all = ids(e);
    expect(all).toHaveLength(2);
    expect(new Set(all).size).toBe(2);
    // The original keeps its id; only the duplicate is re-assigned.
    expect(all[0]).toBe(block.id);
  });

  it("normalizes initial content automatically on create", async () => {
    editor?.destroy();
    editor = new Editor({
      extensions: createEditorExtensions(),
      content: "<p>Legacy</p><p>Text</p>",
    });
    // TipTap emits "create" on a macrotask after mount.
    await new Promise((resolve) => setTimeout(resolve, 10));

    const all = ids(editor);
    expect(all).toHaveLength(2);
    expect(all.every(Boolean)).toBe(true);
    expect(new Set(all).size).toBe(2);
  });

  it("assigns ids to blocks created after load (split/new paragraph)", () => {
    const e = createEditor("<p>One</p>");
    const id = insertBlock(e, { type: "paragraph", text: "Two" });

    expect(ids(e)).toHaveLength(2);
    expect(findBlockById(e.state.doc, id)?.node.textContent).toBe("Two");
    expect(new Set(ids(e)).size).toBe(2);
  });
});

describe("block operations", () => {
  it("updates one block's text without modifying other blocks", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p><p>Gamma</p>");
    const before = ids(e);
    const beta = getBlocks(e.state.doc)[1];

    expect(updateBlockTextById(e, beta.id!, "Beta edited")).toBe(true);

    expect(texts(e)).toEqual(["Alpha", "Beta edited", "Gamma"]);
    expect(ids(e)).toEqual(before);
  });

  it("inserts a typed block after a given block", () => {
    const e = createEditor("<p>Alpha</p><p>Gamma</p>");
    const [alpha] = getBlocks(e.state.doc);

    const id = insertBlock(e, {
      type: "heading",
      level: 2,
      text: "Middle",
      afterBlockId: alpha.id,
    });

    const blocks = getBlocks(e.state.doc);
    expect(blocks.map((b) => b.type)).toEqual([
      "paragraph",
      "heading",
      "paragraph",
    ]);
    expect(blocks[1].id).toBe(id);
    expect(texts(e)).toEqual(["Alpha", "Middle", "Gamma"]);
  });

  it("inserts todo and divider blocks", () => {
    const e = createEditor("<p>Alpha</p>");

    insertBlock(e, { type: "taskList", text: "Ship it", checked: true });
    insertBlock(e, { type: "horizontalRule" });

    const blocks = getBlocks(e.state.doc);
    // Trailing-node paragraphs follow the task list and the divider.
    expect(blocks.map((b) => b.type)).toEqual([
      "paragraph",
      "taskList",
      "paragraph",
      "horizontalRule",
      "paragraph",
    ]);
    expect(blocks[1].node.textContent).toBe("Ship it");
    expect(blocks[1].id).toBeTruthy();
    expect(blocks[3].id).toBeTruthy();
  });

  it("duplicates a block with a fresh id and identical content", () => {
    const e = createEditor("<p>Alpha</p><blockquote><p>Quoted</p></blockquote>");
    const quote = getBlocks(e.state.doc)[1];

    const newId = duplicateBlockById(e, quote.id!);

    expect(newId).toBeTruthy();
    // Plus StarterKit's trailing empty paragraph after the blockquote.
    expect(ids(e)).toHaveLength(4);
    expect(new Set(ids(e)).size).toBe(4);
    expect(texts(e)).toEqual(["Alpha", "Quoted", "Quoted", ""]);
    expect(getBlocks(e.state.doc)[2].type).toBe("blockquote");
    expect(getBlocks(e.state.doc)[2].id).toBe(newId);
  });

  it("deletes a block without affecting its neighbours", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p><p>Gamma</p>");
    const beta = getBlocks(e.state.doc)[1];

    expect(deleteBlockById(e, beta.id!)).toBe(true);
    expect(texts(e)).toEqual(["Alpha", "Gamma"]);
  });

  it("leaves one empty paragraph when the only block is deleted", () => {
    const e = createEditor("<p>Only</p>");
    const [only] = getBlocks(e.state.doc);

    expect(deleteBlockById(e, only.id!)).toBe(true);

    const blocks = getBlocks(e.state.doc);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe("paragraph");
    expect(blocks[0].node.textContent).toBe("");
    expect(blocks[0].id).toBeTruthy();
  });

  it("moves blocks up/down and to an index, preserving ids and content", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p><p>Gamma</p>");
    const [alpha, , gamma] = getBlocks(e.state.doc);

    expect(moveBlockById(e, gamma.id!, "up")).toBe(true);
    expect(texts(e)).toEqual(["Alpha", "Gamma", "Beta"]);

    expect(moveBlockById(e, alpha.id!, "down")).toBe(true);
    expect(texts(e)).toEqual(["Gamma", "Alpha", "Beta"]);

    // Already at the top: moving up is a no-op.
    expect(moveBlockById(e, gamma.id!, "up")).toBe(false);

    expect(moveBlockToIndex(e, gamma.id!, 2)).toBe(true);
    expect(texts(e)).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(new Set(ids(e)).size).toBe(3);
  });

  it("finds the containing block for a document position", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const [alpha, beta] = getBlocks(e.state.doc);

    expect(findBlockAtPosition(e.state.doc, alpha.from + 1)?.id).toBe(alpha.id);
    expect(findBlockAtPosition(e.state.doc, beta.from + 1)?.id).toBe(beta.id);
  });

  it("inserts a block before a given block", () => {
    const e = createEditor("<p>Alpha</p><p>Gamma</p>");
    const [alpha] = getBlocks(e.state.doc);

    insertBlock(e, { type: "paragraph", text: "Before", beforeBlockId: alpha.id });
    expect(texts(e)).toEqual(["Before", "Alpha", "Gamma"]);
  });

  it("turns a paragraph into heading/list/quote/code preserving text, marks and id", () => {
    const e = createEditor("<p>Alpha <strong>bold</strong></p><p>Beta</p>");
    const [alpha, beta] = getBlocks(e.state.doc);

    expect(turnBlockTypeById(e, alpha.id!, { type: "heading", level: 2 })).toBe(true);
    let blocks = getBlocks(e.state.doc);
    expect(blocks[0].type).toBe("heading");
    expect(blocks[0].id).toBe(alpha.id);
    expect(blocks[0].node.textContent).toBe("Alpha bold");
    expect(e.getHTML()).toContain("<strong>bold</strong>");
    expect(blocks[1].id).toBe(beta.id);

    expect(turnBlockTypeById(e, alpha.id!, { type: "bulletList" })).toBe(true);
    blocks = getBlocks(e.state.doc);
    expect(blocks[0].type).toBe("bulletList");
    expect(blocks[0].node.textContent).toBe("Alpha bold");

    expect(turnBlockTypeById(e, alpha.id!, { type: "taskList" })).toBe(true);
    blocks = getBlocks(e.state.doc);
    expect(blocks[0].type).toBe("taskList");
    expect(blocks[0].node.textContent).toBe("Alpha bold");

    expect(turnBlockTypeById(e, alpha.id!, { type: "blockquote" })).toBe(true);
    blocks = getBlocks(e.state.doc);
    expect(blocks[0].type).toBe("blockquote");
    expect(blocks[0].node.textContent).toBe("Alpha bold");

    expect(turnBlockTypeById(e, alpha.id!, { type: "codeBlock" })).toBe(true);
    blocks = getBlocks(e.state.doc);
    expect(blocks[0].type).toBe("codeBlock");
    expect(blocks[0].node.textContent).toBe("Alpha bold");

    // Turning into the same type/level is a no-op.
    expect(turnBlockTypeById(e, alpha.id!, { type: "codeBlock" })).toBe(false);
    expect(turnBlockTypeById(e, alpha.id!, { type: "heading", level: 3 })).toBe(true);
    expect(turnBlockTypeById(e, alpha.id!, { type: "heading", level: 1 })).toBe(true);
    expect(getBlocks(e.state.doc)[0].node.attrs.level).toBe(1);
  });

  it("turns a multi-item list into one text block per item", () => {
    const e = createEditor(
      "<ul><li><p>One</p></li><li><p>Two</p></li></ul><p>After</p>",
    );
    const [list, after] = getBlocks(e.state.doc);

    expect(turnBlockTypeById(e, list.id!, { type: "paragraph" })).toBe(true);

    const blocks = getBlocks(e.state.doc);
    expect(blocks.map((b) => b.type)).toEqual([
      "paragraph",
      "paragraph",
      "paragraph",
    ]);
    expect(texts(e)).toEqual(["One", "Two", "After"]);
    expect(blocks[0].id).toBe(list.id);
    expect(blocks[2].id).toBe(after.id);
    expect(new Set(ids(e)).size).toBe(3);
  });

  it("focuses a block by id", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const [alpha, beta] = getBlocks(e.state.doc);

    expect(focusBlockById(e, beta.id!)).toBe(true);
    expect(e.state.selection.from).toBe(beta.from + 1);
    expect(focusBlockById(e, alpha.id!, "end")).toBe(true);
    expect(e.state.selection.from).toBe(alpha.to - 1);
    expect(focusBlockById(e, "missing-id")).toBe(false);
  });

  it("loads an empty document as a single identified empty paragraph", () => {
    const e = createEditor("");
    const blocks = getBlocks(e.state.doc);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe("paragraph");
    expect(blocks[0].id).toBeTruthy();
  });
});
