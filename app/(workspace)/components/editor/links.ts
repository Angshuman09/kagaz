import { toast } from "sonner";
import type { Editor } from "@tiptap/react";

export interface EditorRange {
  from: number;
  to: number;
}

function normalizeLinkUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Keep safe in-document destinations and absolute app-relative links.
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return trimmed;

  const hasScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed);
  let candidate = trimmed;
  if (!hasScheme) {
    candidate = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
      ? `mailto:${trimmed}`
      : `https://${trimmed}`;
  }

  try {
    const url = new URL(candidate);
    if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function insertLink(editor: Editor, range?: EditorRange) {
  const currentHref = (editor.getAttributes("link").href as string) || "";
  const answer = window.prompt("Link URL", currentHref);
  if (answer === null) return;

  const trimmed = answer.trim();
  if (!trimmed) {
    if (editor.isActive("link")) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    return;
  }

  const href = normalizeLinkUrl(trimmed);
  if (!href) {
    toast.error("Enter a valid HTTP, HTTPS, email, telephone, or in-page link.");
    return;
  }

  const hadSelection = !editor.state.selection.empty;
  const isActiveLink = editor.isActive("link");
  const chain = editor.chain().focus();

  if (range) chain.deleteRange(range);

  if (!hadSelection && !isActiveLink) {
    chain.insertContent({
      type: "text",
      text: trimmed,
      marks: [{ type: "link", attrs: { href } }],
    });
  } else {
    if (isActiveLink) chain.extendMarkRange("link");
    chain.setLink({ href });
  }

  chain.run();
}

export function unsetLink(editor: Editor) {
  editor.chain().focus().extendMarkRange("link").unsetLink().run();
}
