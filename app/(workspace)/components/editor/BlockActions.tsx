'use client'

import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ChevronRight,
  Copy,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Plus,
  Quote,
  SquareCode,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import {
  deleteBlockById,
  duplicateBlockById,
  findBlockAtPosition,
  findBlockById,
  focusBlockById,
  getBlocks,
  insertBlock,
  moveBlockById,
  moveBlockToIndex,
  turnBlockTypeById,
  type BlockInfo,
  type TurnBlockTypeInput,
} from "./blocks";

/**
 * Hover handle + contextual action menu for top-level blocks (Phase 2).
 * Rendered as an overlay inside the editor scroll area; it never takes
 * part in the document content. All mutations go through blocks.ts.
 */

interface AnchorPos {
  top: number;
  left: number;
}

interface MenuState {
  id: string;
  left: number;
  top: number;
}

interface DropIndicator {
  top: number;
}

const TURN_INTO_ITEMS: Array<{
  title: string;
  icon: LucideIcon;
  input: TurnBlockTypeInput;
}> = [
  { title: "Text", icon: Pilcrow, input: { type: "paragraph" } },
  { title: "Heading 1", icon: Heading1, input: { type: "heading", level: 1 } },
  { title: "Heading 2", icon: Heading2, input: { type: "heading", level: 2 } },
  { title: "Heading 3", icon: Heading3, input: { type: "heading", level: 3 } },
  { title: "Bulleted list", icon: List, input: { type: "bulletList" } },
  { title: "Numbered list", icon: ListOrdered, input: { type: "orderedList" } },
  { title: "Todo", icon: CheckSquare, input: { type: "taskList" } },
  { title: "Blockquote", icon: Quote, input: { type: "blockquote" } },
  { title: "Code block", icon: SquareCode, input: { type: "codeBlock" } },
  { title: "Divider", icon: Minus, input: { type: "horizontalRule" } },
];

const SELECTED_CLASS = "kagaz-block-selected";
const HANDLE_WIDTH = 54;

const MENU_ITEM_CLASS =
  "flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-sm text-[var(--ink)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 disabled:pointer-events-none disabled:opacity-35 cursor-pointer";

function BlockMenuItem({
  icon: Icon,
  label,
  onClick,
  disabled,
  destructive,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`${MENU_ITEM_CLASS} ${
        destructive ? "text-destructive hover:bg-red-50" : ""
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span className="flex-1">{label}</span>
    </button>
  );
}

export function BlockActions({ editor }: { editor: Editor }) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<AnchorPos | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [turnIntoOpen, setTurnIntoOpen] = useState(false);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(
    null,
  );
  const [, setTick] = useState(0);

  const handleRef = useRef<HTMLDivElement>(null);
  const gripRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const hoverIdRef = useRef<string | null>(null);
  const menuIdRef = useRef<string | null>(null);
  const dragIdRef = useRef<string | null>(null);
  const dropRef = useRef<DropIndicator | null>(null);
  const selectedElRef = useRef<HTMLElement | null>(null);

  const activeId = menu?.id ?? hoverId;

  /** DOM element for a top-level block, via domAtPos at the block start. */
  const blockDOMEl = useCallback(
    (from: number): HTMLElement | null => {
      const { node, offset } = editor.view.domAtPos(from);
      const el =
        node instanceof HTMLElement
          ? (node.childNodes[offset] as HTMLElement | undefined) ?? node
          : node.childNodes?.[offset];
      return el instanceof HTMLElement ? el : null;
    },
    [editor],
  );

  const computeAnchor = useCallback(
    (blockId: string): AnchorPos | null => {
      const block = findBlockById(editor.state.doc, blockId);
      if (!block) return null;
      const dom = blockDOMEl(block.from);
      const handle = handleRef.current;
      if (!dom || !handle) return null;

      const wrapper = handle.offsetParent as HTMLElement | null;
      if (!wrapper) return null;
      const wrapperRect = wrapper.getBoundingClientRect();
      const domRect = dom.getBoundingClientRect();

      // Keep the handle inside the scroll container's visible area
      // (it can be clipped by the container's left edge on small screens).
      const scrollContainer = wrapper.parentElement?.parentElement;
      const minLeft = scrollContainer
        ? scrollContainer.getBoundingClientRect().left - wrapperRect.left + 4
        : 4;

      return {
        top: domRect.top - wrapperRect.top,
        left: Math.max(
          minLeft,
          domRect.left - wrapperRect.left - HANDLE_WIDTH,
        ),
      };
    },
    [blockDOMEl, editor],
  );

  const closeMenu = useCallback(() => {
    menuIdRef.current = null;
    setMenu(null);
    setTurnIntoOpen(false);
  }, []);

  // Track hovered block, drag-and-drop targets, and keep anchors in sync.
  useEffect(() => {
    const dom = editor.view.dom;

    const blockAtCoordinates = (clientX: number, clientY: number) => {
      const coords = editor.view.posAtCoords({ left: clientX, top: clientY });
      if (!coords) return null;
      return findBlockAtPosition(editor.state.doc, coords.pos);
    };

    const onMouseMove = (event: MouseEvent) => {
      if (dragIdRef.current) return;
      const block = blockAtCoordinates(event.clientX, event.clientY);
      const id = block?.id ?? null;
      if (id === hoverIdRef.current) return;
      hoverIdRef.current = id;
      setHoverId(id);
      setAnchor(id ? computeAnchor(id) : null);
    };

    const onMouseLeave = () => {
      hoverIdRef.current = null;
      setHoverId(null);
      setAnchor(null);
    };

    const onDragOver = (event: DragEvent) => {
      const dragId = dragIdRef.current;
      if (!dragId) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";

      const block = blockAtCoordinates(event.clientX, event.clientY);
      if (!block || block.id === dragId || !block.id) {
        dropRef.current = null;
        setDropIndicator(null);
        return;
      }
      const targetDom = blockDOMEl(block.from);
      const handle = handleRef.current;
      const wrapper = handle?.offsetParent as HTMLElement | null;
      if (!(targetDom instanceof HTMLElement) || !wrapper) return;
      const targetRect = targetDom.getBoundingClientRect();
      const wrapperRect = wrapper.getBoundingClientRect();
      const after = event.clientY >= targetRect.top + targetRect.height / 2;
      const top =
        targetRect.top -
        wrapperRect.top +
        (after ? targetRect.height : 0);
      if (dropRef.current?.top !== top) {
        dropRef.current = { top };
        setDropIndicator({ top });
      }
    };

    const onDragLeave = (event: DragEvent) => {
      if (event.relatedTarget instanceof Node && dom.contains(event.relatedTarget)) {
        return;
      }
      dropRef.current = null;
      setDropIndicator(null);
    };

    const onDrop = (event: DragEvent) => {
      const dragId = dragIdRef.current;
      if (!dragId) return;
      event.preventDefault();
      dropRef.current = null;
      setDropIndicator(null);
      dragIdRef.current = null;

      const block = blockAtCoordinates(event.clientX, event.clientY);
      if (!block || !block.id || block.id === dragId) return;

      const targetDom = blockDOMEl(block.from);
      if (!targetDom) return;
      const rect = targetDom.getBoundingClientRect();
      const after = event.clientY >= rect.top + rect.height / 2;

      const blocks = getBlocks(editor.state.doc);
      const fromIndex = blocks.findIndex((b) => b.id === dragId);
      const targetIndex = blocks.findIndex((b) => b.id === block.id);
      if (fromIndex < 0 || targetIndex < 0) return;

      let insertion = after ? targetIndex + 1 : targetIndex;
      if (insertion > fromIndex) insertion -= 1;
      if (insertion !== fromIndex) {
        moveBlockToIndex(editor, dragId, insertion);
        focusBlockById(editor, dragId);
      }
    };

    const onUpdate = () => {
      setTick((t) => t + 1);
      const menuId = menuIdRef.current;
      if (menuId && !findBlockById(editor.state.doc, menuId)) {
        closeMenu();
        return;
      }
      const focusId = menuId ?? hoverIdRef.current;
      if (focusId) setAnchor(computeAnchor(focusId));
    };

    dom.addEventListener("mousemove", onMouseMove);
    dom.addEventListener("mouseleave", onMouseLeave);
    dom.addEventListener("dragover", onDragOver);
    dom.addEventListener("dragleave", onDragLeave);
    dom.addEventListener("drop", onDrop);
    editor.on("update", onUpdate);
    editor.on("selectionUpdate", onUpdate);

    return () => {
      dom.removeEventListener("mousemove", onMouseMove);
      dom.removeEventListener("mouseleave", onMouseLeave);
      dom.removeEventListener("dragover", onDragOver);
      dom.removeEventListener("dragleave", onDragLeave);
      dom.removeEventListener("drop", onDrop);
      editor.off("update", onUpdate);
      editor.off("selectionUpdate", onUpdate);
    };
  }, [blockDOMEl, closeMenu, computeAnchor, editor]);

  // Highlight the block the menu is acting on.
  useEffect(() => {
    selectedElRef.current?.classList.remove(SELECTED_CLASS);
    selectedElRef.current = null;
    if (!menu) return;
    const block = findBlockById(editor.state.doc, menu.id);
    if (!block) return;
    const dom = blockDOMEl(block.from);
    if (dom) {
      dom.classList.add(SELECTED_CLASS);
      selectedElRef.current = dom;
    }
    return () => {
      selectedElRef.current?.classList.remove(SELECTED_CLASS);
      selectedElRef.current = null;
    };
  }, [blockDOMEl, editor, menu]);

  // Close the menu on outside interaction, Escape, or editor scroll.
  useEffect(() => {
    if (!menu) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || handleRef.current?.contains(target)) {
        return;
      }
      closeMenu();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        gripRef.current?.focus();
      }
    };
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) {
        return;
      }
      closeMenu();
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [closeMenu, menu]);

  const openMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!activeId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 240;
    const estHeight = 344;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - menuWidth - 8),
    );
    let top = rect.bottom + 6;
    if (top + estHeight > window.innerHeight) {
      top = Math.max(8, rect.top - estHeight);
    }
    menuIdRef.current = activeId;
    setTurnIntoOpen(false);
    setMenu({ id: activeId, left, top });
    setAnchor(computeAnchor(activeId));
  };

  const runAndFocus = (action: () => string | null | boolean | void, focusId?: string | null) => {
    const result = action();
    closeMenu();
    const target = focusId ?? (typeof result === "string" ? result : null);
    if (target) focusBlockById(editor, target);
  };

  const handleDelete = (block: BlockInfo) => {
    const blocks = getBlocks(editor.state.doc);
    const neighbour =
      blocks[block.index - 1] ?? blocks[block.index + 1] ?? null;
    closeMenu();
    if (deleteBlockById(editor, block.id!)) {
      const target = neighbour ?? getBlocks(editor.state.doc)[0];
      if (target) {
        focusBlockById(
          editor,
          target.id!,
          neighbour === blocks[block.index - 1] ? "end" : "start",
        );
      }
    }
  };

  const menuBlock = menu ? findBlockById(editor.state.doc, menu.id) : null;
  const blocks = getBlocks(editor.state.doc);
  const showHandle = Boolean(activeId && anchor);

  const gripButtonClass =
    "grid h-6 w-6 place-items-center rounded-[6px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]/30 cursor-pointer touch-none";

  return (
    <>
      {/* Hover handle: appears only for the hovered / menu-target block. */}
      <div
        ref={handleRef}
        className={`absolute z-20 flex items-center gap-0.5 transition-opacity duration-150 ${
          showHandle ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        style={
          anchor
            ? { top: anchor.top, left: anchor.left }
            : { top: -9999, left: -9999 }
        }
      >
        <button
          type="button"
          aria-label="Add block below"
          title="Add block below"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (!activeId) return;
            runAndFocus(() =>
              insertBlock(editor, { type: "paragraph", afterBlockId: activeId }),
            );
          }}
          className={gripButtonClass}
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button
          ref={gripRef}
          type="button"
          aria-label="Block actions"
          aria-haspopup="menu"
          aria-expanded={Boolean(menu)}
          title="Block actions — drag to reorder"
          draggable
          onClick={openMenu}
          onDragStart={(event) => {
            if (!activeId) return;
            dragIdRef.current = activeId;
            menuIdRef.current = null;
            setMenu(null);
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", activeId);
          }}
          onDragEnd={() => {
            dragIdRef.current = null;
            dropRef.current = null;
            setDropIndicator(null);
          }}
          className={`${gripButtonClass} cursor-grab active:cursor-grabbing`}
        >
          <GripVertical className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Drag insertion indicator */}
      {dropIndicator && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 h-0.5 -translate-y-1/2 rounded-full bg-[var(--brand)]"
          style={{ top: dropIndicator.top, left: 0, right: 0 }}
        />
      )}

      {/* Contextual block menu */}
      {menu && menuBlock && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Block actions"
          className="fixed z-50 w-60 max-w-[92vw] rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.10)]"
          style={{ left: menu.left, top: menu.top }}
        >
          <div className="relative">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={turnIntoOpen}
              onMouseEnter={() => setTurnIntoOpen(true)}
              onClick={() => setTurnIntoOpen((open) => !open)}
              className={`${MENU_ITEM_CLASS} ${turnIntoOpen ? "bg-[var(--bg)]" : ""}`}
            >
              <ChevronRight
                className="h-4 w-4 shrink-0 -rotate-90"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span className="flex-1">Turn into</span>
            </button>
            {turnIntoOpen && (
              <div
                role="menu"
                aria-label="Turn block into"
                className={`absolute top-0 z-50 w-48 rounded-[12px] border border-[var(--hairline)] bg-[var(--surface)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.10)] ${
                  menu.left > window.innerWidth - 500
                    ? "right-full mr-1"
                    : "left-full ml-1"
                }`}
              >
                {TURN_INTO_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isCurrent =
                    menuBlock.type === item.input.type &&
                    (item.input.type !== "heading" ||
                      menuBlock.node.attrs.level ===
                        (item.input.level ?? 1));
                  return (
                    <button
                      key={item.title}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isCurrent}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        const id = menuBlock.id!;
                        runAndFocus(
                          () => turnBlockTypeById(editor, id, item.input),
                          id,
                        );
                      }}
                      className={`${MENU_ITEM_CLASS} ${
                        isCurrent ? "bg-[var(--brand-soft)]" : ""
                      }`}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className="flex-1">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="my-1 h-px bg-[var(--hairline)]" />

          <BlockMenuItem
            icon={Plus}
            label="Add block above"
            onClick={() =>
              runAndFocus(() =>
                insertBlock(editor, {
                  type: "paragraph",
                  beforeBlockId: menuBlock.id,
                }),
              )
            }
          />
          <BlockMenuItem
            icon={Plus}
            label="Add block below"
            onClick={() =>
              runAndFocus(() =>
                insertBlock(editor, {
                  type: "paragraph",
                  afterBlockId: menuBlock.id,
                }),
              )
            }
          />
          <BlockMenuItem
            icon={Copy}
            label="Duplicate"
            onClick={() =>
              runAndFocus(() => duplicateBlockById(editor, menuBlock.id!))
            }
          />
          <BlockMenuItem
            icon={ArrowUp}
            label="Move up"
            disabled={menuBlock.index === 0}
            onClick={() =>
              runAndFocus(
                () => moveBlockById(editor, menuBlock.id!, "up"),
                menuBlock.id,
              )
            }
          />
          <BlockMenuItem
            icon={ArrowDown}
            label="Move down"
            disabled={menuBlock.index === blocks.length - 1}
            onClick={() =>
              runAndFocus(
                () => moveBlockById(editor, menuBlock.id!, "down"),
                menuBlock.id,
              )
            }
          />

          <div className="my-1 h-px bg-[var(--hairline)]" />

          <BlockMenuItem
            icon={Trash2}
            label="Delete"
            destructive
            onClick={() => handleDelete(menuBlock)}
          />
        </div>
      )}
    </>
  );
}
