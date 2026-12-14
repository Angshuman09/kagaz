import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { createEditorExtensions } from "./extensions";
import { ensureBlockIds } from "./BlockId";
import {
  getBlockContentRange,
  handleEmptyBlockBackspace,
  handleSelectAll,
  moveSelectedBlock,
} from "./BlockKeymap";
import { getBlocks } from "./blocks";

let editor: Editor | null = null;

function createEditor(content = ""): Editor {
  editor?.destroy();
  editor = new Editor({ extensions: createEditorExtensions(), content });
  ensureBlockIds(editor);
  return editor;
}

/** Dispatch a real keydown through the editor view (ProseMirror keymap path). */
function pressKey(
  e: Editor,
  key: string,
  mods: { ctrl?: boolean; meta?: boolean; shift?: boolean } = {},
): boolean {
  const event = new KeyboardEvent("keydown", {
    key,
    ctrlKey: Boolean(mods.ctrl),
    metaKey: Boolean(mods.meta),
    shiftKey: Boolean(mods.shift),
    bubbles: true,
    cancelable: true,
  });
  e.view.dom.dispatchEvent(event);
  return event.defaultPrevented;
}

const types = (e: Editor) => getBlocks(e.state.doc).map((b) => b.type);
const texts = (e: Editor) =>
  getBlocks(e.state.doc).map((b) => b.node.textContent);

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe("Mod+Shift+Arrow block move", () => {
  it("moves the current block down and keeps the caret at the same offset", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    // Caret after "Al" in the first block (offset 2 from block start).
    e.commands.setTextSelection(3);

    expect(moveSelectedBlock(e, "down")).toBe(true);

    expect(texts(e)).toEqual(["Beta", "Alpha"]);
    // Caret offset (3) inside the moved block is preserved.
    const moved = getBlocks(e.state.doc)[1];
    expect(moved.node.textContent).toBe("Alpha");
    expect(e.state.selection.from).toBe(moved.from + 3);
  });

  it("moves up and refuses at the document edge", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const betaStart = getBlocks(e.state.doc)[1].from;
    e.commands.setTextSelection(betaStart + 1);

    expect(moveSelectedBlock(e, "up")).toBe(true);
    expect(texts(e)).toEqual(["Beta", "Alpha"]);
    expect(e.state.selection.from).toBe(1);

    expect(moveSelectedBlock(e, "up")).toBe(false);
    expect(texts(e)).toEqual(["Beta", "Alpha"]);
  });

  it("preserves inline formatting and block identity while moving", () => {
    const e = createEditor("<p>Alpha</p><p><strong>Bold</strong> beta</p>");
    const bold = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection(bold.from + 1);

    moveSelectedBlock(e, "up");

    expect(e.getHTML()).toContain("<strong>Bold</strong>");
    expect(getBlocks(e.state.doc)[0].id).toBe(bold.id);
  });

  it("is wired to Mod-Shift-ArrowUp/Down", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    e.commands.setTextSelection(3);

    // jsdom reports no platform, so ProseMirror resolves "Mod" to Ctrl.
    expect(pressKey(e, "ArrowDown", { ctrl: true, shift: true })).toBe(true);
    expect(texts(e)).toEqual(["Beta", "Alpha"]);
    expect(e.state.selection.from).toBe(getBlocks(e.state.doc)[1].from + 3);

    expect(pressKey(e, "ArrowUp", { ctrl: true, shift: true })).toBe(true);
    expect(texts(e)).toEqual(["Alpha", "Beta"]);
  });

  it("routes a real Backspace keydown through the empty-block rule", () => {
    const e = createEditor("<p>Alpha</p><hr><p></p>");
    const tail = getBlocks(e.state.doc)[2];
    e.commands.setTextSelection(tail.from + 1);

    expect(pressKey(e, "Backspace")).toBe(true);
    expect(types(e)).toEqual(["paragraph", "paragraph"]);
  });
});

describe("Backspace on an empty block", () => {
  it("removes a preceding divider", () => {
    const e = createEditor("<p>Alpha</p><hr><p></p>");
    const caretBlock = getBlocks(e.state.doc)[2];
    e.commands.setTextSelection(caretBlock.from + 1);

    expect(handleEmptyBlockBackspace(e)).toBe(true);

    // "Alpha" plus the (now empty) block the caret is still in.
    expect(types(e)).toEqual(["paragraph", "paragraph"]);
    expect(texts(e)).toEqual(["Alpha", ""]);
    expect(e.state.selection.from).toBe(
      getBlocks(e.state.doc)[1].from + 1,
    );
  });

  it("removes a preceding image", () => {
    const e = createEditor(
      '<p>Alpha</p><p><img src="https://example.com/a.png" alt="a"></p><p></p>',
    );
    // Inserting HTML wraps the image into an image block; locate the empty tail.
    const blocks = getBlocks(e.state.doc);
    const empty = blocks[blocks.length - 1];
    e.commands.setTextSelection(empty.from + 1);

    expect(handleEmptyBlockBackspace(e)).toBe(true);
    expect(e.getHTML()).not.toContain("<img");
  });

  it("downgrades an empty heading to a paragraph", () => {
    const e = createEditor("<h1></h1>");
    e.commands.setTextSelection(1);

    expect(handleEmptyBlockBackspace(e)).toBe(true);

    const blocks = getBlocks(e.state.doc);
    expect(blocks[0].type).toBe("paragraph");
    expect(blocks[0].id).toBeTruthy();
  });

  it("downgrades an empty code block to a paragraph", () => {
    const e = createEditor("<pre><code></code></pre>");
    e.commands.setTextSelection(1);

    expect(handleEmptyBlockBackspace(e)).toBe(true);
    // Trailing-node keeps an empty paragraph after the code block.
    expect(types(e)[0]).toBe("paragraph");
    expect(types(e)).not.toContain("codeBlock");
  });

  it("leaves normal Backspace to the editor (merges non-empty blocks)", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const beta = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection(beta.from + 1);

    expect(handleEmptyBlockBackspace(e)).toBe(false);

    e.commands.keyboardShortcut("Backspace");
    expect(texts(e)).toEqual(["AlphaBeta"]);
    expect(types(e)).toEqual(["paragraph"]);
  });

  it("does not delete the only empty block", () => {
    const e = createEditor("<p></p>");
    e.commands.setTextSelection(1);

    expect(handleEmptyBlockBackspace(e)).toBe(false);
    e.commands.keyboardShortcut("Backspace");
    expect(types(e)).toEqual(["paragraph"]);
    expect(texts(e)).toEqual([""]);
  });
});

describe("native keyboard behavior stays intact", () => {
  it("Enter splits a block and keeps inline marks", () => {
    const e = createEditor("<p>Alpha <strong>bold</strong></p>");
    e.commands.setTextSelection(9); // between "bold" characters region end

    e.commands.keyboardShortcut("Enter");

    expect(getBlocks(e.state.doc).length).toBe(2);
    expect(e.getHTML()).toContain("<strong>");
  });

  it("Tab / Shift+Tab nest and un-nest list items", () => {
    const e = createEditor("<ul><li><p>One</p></li><li><p>Two</p></li></ul>");
    const second = getBlocks(e.state.doc)[0].node.child(1);
    expect(second.type.name).toBe("listItem");

    // Caret inside the second item's paragraph.
    const blocks = getBlocks(e.state.doc);
    const list = blocks[0];
    const item2Start = list.from + 1 + list.node.child(0).nodeSize;
    e.commands.setTextSelection(item2Start + 2);

    e.commands.keyboardShortcut("Tab");
    expect(e.getHTML().match(/<ul/g)?.length).toBe(2); // nested list created

    e.commands.keyboardShortcut("Shift-Tab");
    expect(e.getHTML().match(/<ul/g)?.length).toBe(1);
  });

  it("keeps the selectAll command selecting the whole document", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    e.commands.setTextSelection(2);

    e.commands.selectAll();

    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });
});

describe("Mod+A selects block first, then the whole document", () => {
  it("first press selects only the current block, second press selects all", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p><p>Gamma</p>");
    const beta = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection(beta.from + 2);

    expect(handleSelectAll(e)).toBe(true);
    expect(e.state.selection.from).toBe(beta.from + 1);
    expect(e.state.selection.to).toBe(beta.to - 1);
    expect(
      e.state.doc.textBetween(e.state.selection.from, e.state.selection.to),
    ).toBe("Beta");

    expect(handleSelectAll(e)).toBe(true);
    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });

  it("is wired to a real Mod+A keydown", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const beta = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection(beta.from + 1);

    expect(pressKey(e, "a", { ctrl: true })).toBe(true);
    expect(e.state.selection.from).toBe(beta.from + 1);
    expect(e.state.selection.to).toBe(beta.to - 1);

    expect(pressKey(e, "a", { ctrl: true })).toBe(true);
    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });

  it("works with the macOS Cmd (Meta) modifier as well", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const beta = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection(beta.from + 1);

    expect(pressKey(e, "a", { meta: true })).toBe(true);
    expect(e.state.selection.from).toBe(beta.from + 1);
    expect(e.state.selection.to).toBe(beta.to - 1);
  });

  it("expands a partial in-block selection to that block first", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p>");
    const beta = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection({
      from: beta.from + 1,
      to: beta.from + 3,
    });

    handleSelectAll(e);

    expect(e.state.selection.from).toBe(beta.from + 1);
    expect(e.state.selection.to).toBe(beta.to - 1);
  });

  it("selects a container block (list/quote) as one block", () => {
    const e = createEditor(
      "<ul><li><p>One</p></li><li><p>Two</p></li></ul><p>Tail</p>",
    );
    const list = getBlocks(e.state.doc)[0];
    const range = getBlockContentRange(list);
    e.commands.setTextSelection(range.from + 1);

    handleSelectAll(e);
    expect(e.state.selection.from).toBe(range.from);
    expect(e.state.selection.to).toBe(range.to);
    expect(
      e.state.doc.textBetween(e.state.selection.from, e.state.selection.to),
    ).toBe("OneTwo");

    handleSelectAll(e);
    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });

  it("expands a selection spanning multiple blocks straight to select-all", () => {
    const e = createEditor("<p>Alpha</p><p>Beta</p><p>Gamma</p>");
    const blocks = getBlocks(e.state.doc);
    e.commands.setTextSelection({
      from: blocks[0].from + 1,
      to: blocks[1].to - 1,
    });

    handleSelectAll(e);

    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });

  it("handles an empty container block without throwing", () => {
    const e = createEditor("<ul><li><p></p></li></ul><p>Tail</p>");
    const list = getBlocks(e.state.doc)[0];
    e.commands.setTextSelection(list.from + 2);

    expect(() => handleSelectAll(e)).not.toThrow();
    // Whatever the resolved range, a second press must still select all.
    handleSelectAll(e);
    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });

  it("in an empty block: first press selects the (empty) block, second selects all", () => {
    const e = createEditor("<p>Alpha</p><p></p>");
    const empty = getBlocks(e.state.doc)[1];
    e.commands.setTextSelection(empty.from + 1);

    expect(handleSelectAll(e)).toBe(true);
    expect(e.state.selection.from).toBe(empty.from + 1);
    expect(e.state.selection.to).toBe(empty.to - 1);

    expect(handleSelectAll(e)).toBe(true);
    expect(e.state.selection.from).toBe(0);
    expect(e.state.selection.to).toBe(e.state.doc.content.size);
  });
});

describe("block ids stay unique", () => {
  it("keeps block ids unique through splits and merges", () => {
    const e = createEditor("<p>Alpha</p>");
    e.commands.setTextSelection(3);

    e.commands.keyboardShortcut("Enter");
    e.commands.keyboardShortcut("Enter");

    const ids = getBlocks(e.state.doc).map((b) => b.id);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
