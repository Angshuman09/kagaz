/**
 * Convert the markdown returned by the AI stream into Tiptap-compatible HTML.
 * Source documents are treated as data; this is not a sanitizer. Tiptap applies
 * its schema when inserting generated content.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function applyInline(text: string): string {
  return text
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/_([^_]+)_/g, "<em>$1</em>");
}

export function markdownToHtml(markdown: string): string {
  const lines = markdown.split("\n");
  const html: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLanguage = "";

  const closeList = () => {
    if (listType) {
      html.push(`</${listType}>`);
      listType = null;
    }
  };

  const flushCodeBlock = () => {
    const className = codeLanguage
      ? ` class="language-${escapeHtml(codeLanguage)}"`
      : "";
    html.push(
      `<pre><code${className}>${escapeHtml(codeLines.join("\n"))}</code></pre>`,
    );
    codeLines = [];
    codeLanguage = "";
    inCodeBlock = false;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (inCodeBlock) {
      if (trimmed.startsWith("```")) {
        flushCodeBlock();
      } else {
        codeLines.push(rawLine);
      }
      continue;
    }

    if (trimmed.startsWith("```")) {
      closeList();
      inCodeBlock = true;
      codeLanguage = trimmed.slice(3).trim().split(/\s+/)[0] ?? "";
      continue;
    }

    const line = trimmed;
    if (!line) {
      closeList();
      continue;
    }

    // Existing HTML output from the model passes through for Tiptap to parse.
    if (line.startsWith("<")) {
      closeList();
      html.push(applyInline(line));
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      const level = heading[1].length;
      html.push(`<h${level}>${applyInline(heading[2])}</h${level}>`);
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      if (listType !== "ul") {
        closeList();
        html.push("<ul>");
        listType = "ul";
      }
      html.push(`<li>${applyInline(line.replace(/^[-*+]\s+/, ""))}</li>`);
      continue;
    }

    const ordered = line.match(/^\d+[.)]\s+(.*)$/);
    if (ordered) {
      if (listType !== "ol") {
        closeList();
        html.push("<ol>");
        listType = "ol";
      }
      html.push(`<li>${applyInline(ordered[1])}</li>`);
      continue;
    }

    if (line.startsWith(">")) {
      closeList();
      html.push(
        `<blockquote><p>${applyInline(line.replace(/^>\s?/, ""))}</p></blockquote>`,
      );
      continue;
    }

    closeList();
    html.push(`<p>${applyInline(line)}</p>`);
  }

  if (inCodeBlock) flushCodeBlock();
  closeList();
  return html.join("");
}
