import type { ReactNode } from "react";

/**
 * Tiny safe-by-construction Markdown renderer for the AI agent chat bubble.
 *
 * We intentionally do NOT pull in a full markdown library - the agent
 * occasionally emits raw, half-formed markdown (unmatched asterisks, stray
 * backticks, broken tables) and a real parser would either crash the page or
 * leak those literal characters back into the DOM. This renderer:
 *
 * - parses into an AST once (decodes pre-escaped HTML entities in raw text)
 * - handles the markdown the LLM actually emits in this app
 *   (headings, paragraphs, bold, italic, inline + fenced code, bullet lists,
 *   numbered lists, nested lists, tables, links, blockquotes and horizontal rules)
 * - leaves the original text visible for any construct it does not know,
 *   so a malformed reply never produces a blank bubble
 */

const HTML_ENTITY_DECODES: ReadonlyArray<readonly [string, string]> = [
    ["&amp;", "&"],
  ["&lt;", "<"],
  ["&gt;", ">"],
  ["&quot;", '"'],
  ["&apos;", "'"],
  ["&nbsp;", " "],
];

// return chuyển giá trị của biểu thức out về chỗ gọi unescapeHtmlEntities.
function unescapeHtmlEntities(text: string): string {
  let out = text;
    for (const [needle, replacement] of HTML_ENTITY_DECODES) {
    out = out.split(needle).join(replacement);
  }
  return out;
}

// React text nodes do NOT decode HTML entities - they render whatever string
// we hand them, character for character. So an LLM that emits `&amp;` ends up
// displayed as the literal text "&amp;" unless we decode it ourselves.
//
// XSS safety is unaffected: React escapes `<`, `>`, and `&` *when it parses
// JSX into the DOM*, but text nodes set via `{value}` (or our dangerously-
// rendered AST) are inserted with `textContent`, never as HTML. So we only
// need to decode the entities the model pre-escaped, not re-escape anything.
// Giải mã các ký tự HTML đã được viết dưới dạng thực thể trước khi hiển thị văn bản.
function escapeHtml(text: string): string {
  return unescapeHtmlEntities(text);
}

// Kiểu ListItem mô tả dữ liệu có các trường như text, children. TypeScript dùng mô tả này để kiểm tra
// cách truyền và đọc dữ liệu.
type ListItem = {
  /** Inline text of the item itself (the "1." / "-" marker is stripped). */
  text: string;
  /** Nested blocks (sub-lists) that belong to this item. */
  children: Block[];
};

type TableAlignment = "left" | "center" | "right" | undefined;

type Block =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "code"; lang: string | null; content: string }
  | { kind: "quote"; text: string }
  | { kind: "hr" }
  | { kind: "list"; ordered: boolean; start: number; items: ListItem[] }
  | { kind: "table"; headers: string[]; alignments: TableAlignment[]; rows: string[][] };

// -- List markers ----------------------------------------------------------
// A bullet needs whitespace after the marker so that emphasis such as
// "**bold**" at the start of a line is not mistaken for a bullet.
const BULLET_RE = /^(\s*)[-*+]\s+(.*)$/;
const ORDERED_RE = /^(\s*)(\d{1,3})[.)]\s+(.*)$/;
// "---", "***", "___" (at least three of the same character).
const HR_RE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;

// Kiểu Marker mô tả dữ liệu có các trường như indent, ordered, number. TypeScript dùng mô tả này để
// kiểm tra cách truyền và đọc dữ liệu.
type Marker = {
  indent: number;
  ordered: boolean;
  number: number;
  text: string;
};

// Nhận diện dấu đầu dòng và giữ thông tin thụt lề của danh sách.
function matchMarker(line: string): Marker | null {
  const ordered = ORDERED_RE.exec(line);
  if (ordered) {
    return {
      indent: ordered[1].length,
      ordered: true,
      number: Number(ordered[2]),
      text: ordered[3],
    };
  }
  const bullet = BULLET_RE.exec(line);
  if (bullet) {
    return { indent: bullet[1].length, ordered: false, number: 1, text: bullet[2] };
  }
  return null;
}

/**
 * Parse a (possibly nested) list starting at `start`.
 *
 * Returns the list block plus the index of the first line that is NOT part of
 * the list. Two things this fixes versus a flat line-by-line parser:
 *
 * 1. **Numbering.** "1. a", "2. b", "3. c" used to become three separate
 *    `<ol>` elements, each restarting at 1 - the user saw "1. 1. 1.".
 *    Consecutive markers are now one list with a `start` offset.
 * 2. **Continuation lines.** A sub-bullet indented under a numbered item
 *    ("   - detail") used to break the list and be merged into the following
 *    paragraph, which glued two unrelated sentences together with a space
 *    and swallowed the line break.
 */
// Gom các dòng cùng kiểu danh sách để giữ thứ tự khi hiển thị.
function parseList(
  lines: string[],
  start: number,
): { block: Block; next: number } {
  const first = matchMarker(lines[start]);
  if (!first) {
    return { block: { kind: "paragraph", text: lines[start] ?? "" }, next: start + 1 };
  }

  const baseIndent = first.indent;
  const items: ListItem[] = [];
  let i = start;

  while (i < lines.length) {
    const marker = matchMarker(lines[i]);
    if (!marker) break;
    // A deeper marker here means the previous item owns it, not this loop.
    if (marker.indent > baseIndent) break;
    if (marker.indent < baseIndent) break;

    const item: ListItem = { text: marker.text, children: [] };
    i += 1;

    // Absorb the body of this item: nested lists and continuation lines.
    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === "") break;

      const nested = matchMarker(line);
      if (nested && nested.indent <= baseIndent) break; // next sibling item
      if (nested && nested.indent > baseIndent) {
        // Sub-list belonging to this item.
        const sub = parseList(lines, i);
        item.children.push(sub.block);
        i = sub.next;
        continue;
      }
      if (/^\s{2,}\S/.test(line)) {
        // Soft continuation of the item's own text.
        item.text = item.text ? `${item.text} ${line.trim()}` : line.trim();
        i += 1;
        continue;
      }
      break; // dedented plain line - the list is over
    }

    items.push(item);
  }

  return {
    block: {
      kind: "list",
      ordered: first.ordered,
      start: first.ordered ? first.number : 1,
      items,
    },
    next: i,
  };
}

// Only unescaped pipes divide cells; escaped pipes remain visible in the value.
function splitTableRow(line: string): string[] {
  const text = line.trim();
  const cells: string[] = [];
  let cell = "";
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "\\" && (text[i + 1] === "|" || text[i + 1] === "\\")) {
      cell += text[i + 1] === "|" ? "|" : "\\\\";
      i += 1;
    } else if (text[i] === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += text[i];
    }
  }
  cells.push(cell.trim());
  if (text.startsWith("|")) cells.shift();
  if (cells.length > 1 && cells[cells.length - 1] === "" && text.endsWith("|")) cells.pop();
  return cells;
}

function tableHeader(lines: string[], index: number): Extract<Block, { kind: "table" }> | null {
  if (!lines[index]?.includes("|") || !lines[index + 1]?.includes("|")) return null;
  const headers = splitTableRow(lines[index]);
  const delimiters = splitTableRow(lines[index + 1]);
  if (!headers.length || headers.length !== delimiters.length || !delimiters.every(cell => /^:?-{3,}:?$/.test(cell))) {
    return null;
  }
  const alignments = delimiters.map((cell): TableAlignment =>
    cell.startsWith(":") && cell.endsWith(":") ? "center" : cell.endsWith(":") ? "right" : cell.startsWith(":") ? "left" : undefined,
  );
  return { kind: "table", headers, alignments, rows: [] };
}

// Tách văn bản Markdown thành các khối để hiển thị.
// Chia nội dung thành các khối văn bản, tiêu đề và danh sách để kết xuất bằng React.
function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine;

    // Skip blank lines between blocks.
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // Horizontal rule.
    if (HR_RE.test(line)) {
      blocks.push({ kind: "hr" });
      i += 1;
      continue;
    }

    // Fenced code block: ```lang ... ```
    if (line.startsWith("```")) {
      const lang = line.slice(3).trim() || null;
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith("```")) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      blocks.push({ kind: "code", lang, content: buf.join("\n") });
      continue;
    }

    // Headings: # / ## / ###
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length as 1 | 2 | 3;
      blocks.push({ kind: "heading", level, text: heading[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote: > ...
    if (line.startsWith(">")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        buf.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ kind: "quote", text: buf.join("\n") });
      continue;
    }

    // List (bullet or ordered), including nested items.
    const marker = matchMarker(line);
    if (marker && marker.indent <= 3) {
      const { block, next } = parseList(lines, i);
      blocks.push(block);
      i = next;
      continue;
    }

    const table = tableHeader(lines, i);
    if (table) {
      i += 2;
      while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
        if (/^(?:#{1,3}\s|>|```)/.test(lines[i]) || matchMarker(lines[i])) break;
        const cells = splitTableRow(lines[i]);
        // Keep malformed extra cells visible as a paragraph rather than discarding data.
        if (cells.length > table.headers.length) break;
        table.rows.push(table.headers.map((_, column) => cells[column] ?? ""));
        i += 1;
      }
      blocks.push(table);
      continue;
    }

    // Paragraph: collect until blank line / block boundary.
    const buf: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("```") &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !lines[i].startsWith(">") &&
      !HR_RE.test(lines[i]) &&
      !tableHeader(lines, i) &&
      !(matchMarker(lines[i]) && (matchMarker(lines[i]) as Marker).indent <= 3)
    ) {
      buf.push(lines[i]);
      i += 1;
    }
    blocks.push({ kind: "paragraph", text: buf.join(" ") });
  }

  return blocks;
}

function safeLinkHref(destination: string): string | null {
  if (!/^https?:\/\//i.test(destination) || /[\u0000-\u0020\u007f]/.test(destination)) return null;
  try {
    const url = new URL(destination);
    return url.hostname && (url.protocol === "http:" || url.protocol === "https:") ? destination : null;
  } catch {
    return null;
  }
}

/** Scan markers individually, but emit ordinary text as contiguous runs. */
function renderInline(text: string, allowLinks = true, messageKey?: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let textStart = 0;
  let key = 0;
  const flushText = () => {
    if (cursor > textStart) nodes.push(text.slice(textStart, cursor));
  };

  while (cursor < text.length) {
    if (text[cursor] !== "`" && text[cursor] !== "*" && !(allowLinks && text[cursor] === "[")) {
      cursor += 1;
      continue;
    }
    const rest = text.slice(cursor);

    // Evidence citations keep the backend's original E-number and link to the
    // matching source group for this message only.
    const citation = allowLinks && messageKey ? /^\[E(\d+)\]/.exec(rest) : null;
    if (citation) {
      flushText();
      nodes.push(
        <a key={`e-${key++}`} className="agent-citation" href={`#agent-source-${messageKey}-${citation[1]}`}>
          {citation[0]}
        </a>,
      );
      cursor += citation[0].length;
      textStart = cursor;
      continue;
    }

    // Inline code: `...` (no nested backticks).
    const codeMatch = /^`([^`\n]+)`/.exec(rest);
    if (codeMatch) {
      flushText();
      nodes.push(
        <code key={`c-${key++}`} className="agent-markdown-code">
          {codeMatch[1]}
        </code>,
      );
      cursor += codeMatch[0].length;
      textStart = cursor;
      continue;
    }

    // Balance parentheses so URLs such as Wikipedia article links remain intact.
    const linkStart = allowLinks ? /^\[([^\[\]\n]+)\]\(/.exec(rest) : null;
    if (linkStart) {
      let end = linkStart[0].length;
      let depth = 1;
      for (; end < rest.length && rest[end] !== "\n"; end += 1) {
        if (rest[end] === "(") depth += 1;
        if (rest[end] === ")" && --depth === 0) break;
      }
      const destination = depth === 0
        ? /^(?:<([^<>\s]+)>|(\S+?))(?:\s+["']([^"'\n]*)["'])?$/.exec(rest.slice(linkStart[0].length, end))
        : null;
      const href = destination ? safeLinkHref(destination[1] ?? destination[2]) : null;
      if (href) {
        flushText();
        nodes.push(
          <a
            key={`a-${key++}`}
            className="agent-markdown-link"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={destination?.[3]}
          >
            {renderInline(linkStart[1], false)}
          </a>,
        );
        cursor += end + 1;
        textStart = cursor;
        continue;
      }
    }

    // Bold is checked BEFORE italic so **x** never degrades to *x*.
    const boldMatch = /^\*\*([^*\n]+)\*\*/.exec(rest);
    if (boldMatch) {
      flushText();
      nodes.push(<strong key={`b-${key++}`} className="font-semibold">{boldMatch[1]}</strong>);
      cursor += boldMatch[0].length;
      textStart = cursor;
      continue;
    }

    // Unpaired markers and multiplication signs stay literal.
    const italicMatch = /^\*([^*\s](?:[^*\n]*[^*\s])?)\*/.exec(rest);
    if (italicMatch) {
      flushText();
      nodes.push(<em key={`i-${key++}`}>{italicMatch[1]}</em>);
      cursor += italicMatch[0].length;
      textStart = cursor;
      continue;
    }
    cursor += 1;
  }

  flushText();
  return nodes;
}

// Dựa vào block.kind để chọn phần tử React tương ứng với loại khối Markdown.
function renderBlock(block: Block, idx: number, messageKey?: string): ReactNode {
  switch (block.kind) {
    case "heading": {
      // Answer sections sit below the workspace page heading.
      const Heading = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4";
      return (
        <Heading key={idx} className={`agent-markdown-heading agent-markdown-heading-${block.level}`}>
          {renderInline(escapeHtml(block.text), true, messageKey)}
        </Heading>
      );
    }
    case "table":
      return (
        <div
          key={idx}
          className="agent-markdown-table-wrap max-w-full overflow-x-auto"
          role="region"
          aria-label="Bảng dữ liệu, cuộn ngang để xem đầy đủ"
          tabIndex={0}
        >
          <table className="agent-markdown-table">
            <thead>
              <tr>
                {block.headers.map((header, column) => (
                  <th key={column} scope="col" style={{ textAlign: block.alignments[column] }}>{renderInline(escapeHtml(header), true, messageKey)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, column) => (
                    <td key={column} style={{ textAlign: block.alignments[column] }}>{renderInline(escapeHtml(cell), true, messageKey)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "code":
      return (
        <pre
          key={idx}
          className="agent-markdown-pre overflow-x-auto"
        >
          <code>{escapeHtml(block.content)}</code>
        </pre>
      );
    case "quote":
      return (
        <blockquote
          key={idx}
          className="agent-markdown-quote"
        >
          {renderInline(escapeHtml(block.text), true, messageKey)}
        </blockquote>
      );
    case "hr":
      return <hr key={idx} className="agent-markdown-rule" />;
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      const cls = block.ordered
        ? "agent-markdown-list list-decimal pl-6"
        : "agent-markdown-list list-disc pl-6";
      return (
        <Tag
          key={idx}
          className={cls}
          start={block.ordered ? block.start : undefined}
        >
          {block.items.map((item, j) => (
            <li key={j}>
              <div>{renderInline(escapeHtml(item.text), true, messageKey)}</div>
              {item.children.map((child, k) => (
                <div key={k} className="mt-1">{renderBlock(child, k, messageKey)}</div>
              ))}
            </li>
          ))}
        </Tag>
      );
    }
    case "paragraph":
    default:
      return (
        <p key={idx} className="agent-markdown-paragraph">
          {renderInline(escapeHtml(block.text), true, messageKey)}
        </p>
      );
  }
}

// React dùng phần JSX trả về để dựng giao diện của Markdown. Phần tử ngoài cùng ở nhánh này là <div>.
export function Markdown({ source, messageKey }: { source: string; messageKey?: string }) {
  // Hard-cap rendering input. The chat pipeline already limits this, but a
  // pathological LLM reply should not be able to block the main thread.
  const safeSource = source.length > 20_000 ? source.slice(0, 20_000) + "\n\u2026" : source;
  const blocks = parseMarkdown(safeSource);
  return (
    <div className="agent-markdown min-w-0">
      {blocks.map((block, idx) => renderBlock(block, idx, messageKey))}
    </div>
  );
}
