import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { createEditorExtensions } from "./extensions";
import { ensureBlockIds } from "./BlockId";
import {
  filteredSlashCommands,
  findSlashQuery,
  slashCommands,
} from "./SlashCommand";
import { findBlockAtPosition, getBlocks } from "./blocks";

// SlashCommand is typed against the React Editor; the headless core Editor
// used here has the same state/commands surface for these helpers.
type SlashEditor = Parameters<typeof findSlashQuery>[0];
const asSlashEditor = (e: Editor) => e as unknown as SlashEditor;
const findSlash = (e: Editor) => findSlashQuery(asSlashEditor(e));
const slashIds = () => slashCommands.map((c) => c.id);
const filterSlashCommandsForTest = (q: string) => filteredSlashCommands(q);

function runSlash(e: Editor, id?: string) {
  const slash = findSlash(e);
  if (!slash) throw new Error("expected an active slash query");
  const command = id
    ? slashCommands.find((c) => c.id === id)
    : filteredSlashCommands(slash.query)[0];
  if (!command) throw new Error(`no slash command for query "${slash.query}"`);
  command.run(asSlashEditor(e), slash.range);
}

let editor: Editor | null = null;

function createEditor(content = ""): Editor {
  editor?.destroy();
  editor = new Editor({ extensions: createEditorExtensions(), content });
  ensureBlockIds(editor);
  // jsdom does not track contenteditable focus (document.activeElement
  // stays body), so simulate the browser's focused state for findSlashQuery.
  Object.defineProperty(editor, "isFocused", {
    configurable: true,
    get: () => true,
  });
  return editor;
}

/** Type text at the cursor (simulates user input incl. selection updates). */
function type(e: Editor, text: string) {
  e.commands.focus();
  e.chain().insertContent(text).run();
}

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe("slash command definitions", () => {
  it("lists exactly the block commands from the spec, in order", () => {
    expect(slashIds()).toEqual([
      "paragraph",
      "h1",
      "h2",
      "h3",
      "bullet",
      "numbered",
      "todo",
      "quote",
      "code",
      "divider",
    ]);
  });

  it("searches by name/keyword", () => {
    expect(filterSlashCommandsForTest("text").map((c) => c.id)).toContain("paragraph");
    expect(filterSlashCommandsForTest("h1").map((c) => c.id)).toContain("h1");
    expect(filterSlashCommandsForTest("number").map((c) => c.id)).toContain("numbered");
    expect(filterSlashCommandsForTest("todo").map((c) => c.id)).toContain("todo");
    expect(filterSlashCommandsForTest("check").map((c) => c.id)).toContain("todo");
    expect(filterSlashCommandsForTest("divider").map((c) => c.id)).toContain("divider");
    expect(filterSlashCommandsForTest("hr").map((c) => c.id)).toContain("divider");
    expect(filterSlashCommandsForTest("nope")).toHaveLength(0);
    // Empty query lists everything.
    expect(filterSlashCommandsForTest("")).toHaveLength(10);
  });
});

describe("findSlashQuery", () => {
  it("triggers in an empty block and reports the query/range", () => {
    const e = createEditor("<p>Done</p><p></p>");
    e.commands.setTextSelection(e.state.doc.content.size - 1);
    type(e, "/to");

    const slash = findSlash(e);
    expect(slash?.query).toBe("to");
    expect(
      e.state.doc.textBetween(slash!.range.from, slash!.range.to),
    ).toBe("/to");
  });

  it("does not trigger when the block already has text before the slash", () => {
    const e = createEditor("<p>hello </p>");
    e.commands.setTextSelection(e.state.doc.content.size - 1);
    type(e, "/h");

    expect(findSlash(e)).toBeNull();
  });

  it("does not trigger when text follows the cursor in the block", () => {
    const e = createEditor("<p>tail</p>");
    e.commands.setTextSelection(1);
    type(e, "/h");

    expect(findSlash(e)).toBeNull();
  });

  it("does not trigger inside a code block", () => {
    const e = createEditor("<pre><code></code></pre>");
    e.commands.setTextSelection(1);
    type(e, "/");

    expect(findSlash(e)).toBeNull();
  });
});

describe("running slash commands", () => {
  it("creates a todo block and removes the slash trigger", () => {
    const e = createEditor("<p></p>");
    e.commands.setTextSelection(1);
    type(e, "/todo");

    runSlash(e);

    const blocks = getBlocks(e.state.doc);
    expect(blocks.map((b) => b.type)).toContain("taskList");
    expect(e.state.doc.textContent).not.toContain("/");
    expect(e.getHTML()).toContain('data-type="taskList"');
  });

  it("creates a heading and removes the slash trigger", () => {
    const e = createEditor("<p></p>");
    e.commands.setTextSelection(1);
    type(e, "/h1");

    runSlash(e, "h1");

    expect(getBlocks(e.state.doc)[0].type).toBe("heading");
    expect(e.state.doc.textContent).not.toContain("/");
  });

  it("creates a divider, removes the trigger, and focuses the following block", () => {
    const e = createEditor("<p></p>");
    e.commands.setTextSelection(1);
    type(e, "/divider");

    runSlash(e, "divider");

    const blocks = getBlocks(e.state.doc);
    expect(blocks.map((b) => b.type)).toEqual(["horizontalRule", "paragraph"]);
    expect(e.state.doc.textContent).not.toContain("/");

    const focused = findBlockAtPosition(e.state.doc, e.state.selection.from);
    expect(focused?.type).toBe("paragraph");
    expect(focused?.index).toBe(1);
  });
});
