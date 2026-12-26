import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { transformSync } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Node strips types in existing tests; TSX additionally needs JSX compilation.
const { code } = transformSync(
  readFileSync(new URL("../src/components/agent/Markdown.tsx", import.meta.url), "utf8"),
  { loader: "tsx", format: "cjs", jsx: "automatic", target: "es2022" },
);
const compiled = { exports: {} };
new Function("require", "module", "exports", code)(createRequire(import.meta.url), compiled, compiled.exports);
const { Markdown } = compiled.exports;
const render = (source, messageKey) => renderToStaticMarkup(createElement(Markdown, { source, messageKey }));

test("renders aligned tables with semantic headers and a keyboard-accessible overflow region", () => {
  const html = render([
    "| Mã | Giá | Thay đổi |",
    "| :--- | :---: | ---: |",
    "| **FPT** | `120.5` | +2.1% |",
    "| AAPL | 250 | -0.4% |",
  ].join("\n"));
  assert.match(html, /class="agent-markdown-table-wrap[^\"]*overflow-x-auto" role="region" aria-label="[^"]+" tabindex="0"/);
  assert.match(html, /<table class="agent-markdown-table"><thead>/);
  assert.match(html, /<th scope="col" style="text-align:left">Mã<\/th>/);
  assert.match(html, /<th scope="col" style="text-align:center">Giá<\/th>/);
  assert.match(html, /<th scope="col" style="text-align:right">Thay đổi<\/th>/);
  assert.match(html, /<td style="text-align:left"><strong[^>]*>FPT<\/strong><\/td>/);
  assert.match(html, /<code class="agent-markdown-code">120.5<\/code>/);
  assert.equal((html.match(/<tbody><tr>|<\/tr><tr>/g) ?? []).length, 2);
});

test("recognizes tables without outer pipes and keeps paragraphs outside the table", () => {
  const html = render("Tổng quan\nMã | Giá\n--- | ---:\nFPT | 120\nAAPL |\n\nKết luận.");
  assert.match(html, /<p[^>]*>Tổng quan<\/p><div[^>]*><table/);
  assert.match(html, /<td>AAPL<\/td><td style="text-align:right"><\/td>/);
  assert.match(html, /<\/table><\/div><p[^>]*>Kết luận\.<\/p>/);
});

test("preserves escaped pipes and escaped backslashes in table cells", () => {
  const html = render(String.raw`| Chỉ tiêu | Giá trị |
| --- | --- |
| A \| B | 1 |
| C \\| 2 |`);
  assert.match(html, /<td>A \| B<\/td>/);
  assert.match(html, /<td>C \\\\<\/td><td>2<\/td>/);
});

test("keeps malformed table content visible instead of discarding cells", () => {
  const invalid = render("A | B\n--- | --\nx | y");
  assert.doesNotMatch(invalid, /<table/);
  assert.match(invalid, /A \| B --- \| -- x \| y/);
  const extra = render("| A | B |\n| --- | --- |\n| 1 | 2 | 3 |");
  assert.match(extra, /<table/);
  assert.match(extra, /<p[^>]*>\| 1 \| 2 \| 3 \|<\/p>/);
});

test("links evidence citations to the matching message source group", () => {
  const html = render("Giá tăng [E2].\n\n```text\n[E3] stays literal\n```", "turn-7");
  assert.match(html, /href="#agent-source-turn-7-2"/);
  assert.match(html, /\[E3\] stays literal/);
});
test("renders safe HTTP links, formatted labels, titles and balanced URL parentheses", () => {
  const html = render('[**Nguồn**](https://example.com/report_(2026)?a=1&amp;b=2 "Báo cáo") và [Giá](HTTP://example.com/price).');
  assert.match(html, /href="https:\/\/example.com\/report_\(2026\)\?a=1&amp;b=2"/);
  assert.match(html, /target="_blank" rel="noopener noreferrer" title="Báo cáo"/);
  assert.match(html, /<strong[^>]*>Nguồn<\/strong><\/a>/);
  assert.match(html, /href="HTTP:\/\/example.com\/price"/);
  assert.match(html, /<\/a>\.<\/p>/);
});

test("rejects unsafe or malformed link destinations and never renders raw HTML", () => {
  for (const destination of [
    "javascript:alert(1)", "data:text/html,test", "//example.com", "/relative", "https://", "https://exa mple.com", "https://example.com/\u0001bad",
  ]) {
    const html = render(`[Nguồn](${destination})`);
    assert.doesNotMatch(html, /<a\b/);
    assert.match(html, /\[Nguồn\]/);
  }
  const html = render('&lt;script&gt;alert(1)&lt;/script&gt; <img src=x onerror=alert(1)> &amp; &quot; &apos; &nbsp;');
  assert.doesNotMatch(html, /<script|<img/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&amp; &quot; &#x27;/);
});

test("uses semantic answer headings and distinct paragraph blocks", () => {
  const html = render("# Tổng quan\n\nNội dung thứ nhất.\nDòng tiếp theo.\n\n## Định giá\n\n### Rủi ro\n\nNội dung cuối.");
  assert.match(html, /<h2 class="agent-markdown-heading agent-markdown-heading-1">Tổng quan<\/h2>/);
  assert.match(html, /<h3 class="agent-markdown-heading agent-markdown-heading-2">Định giá<\/h3>/);
  assert.match(html, /<h4 class="agent-markdown-heading agent-markdown-heading-3">Rủi ro<\/h4>/);
  assert.match(html, /<p[^>]*>Nội dung thứ nhất\. Dòng tiếp theo\.<\/p>/);
  assert.equal((html.match(/<p\b/g) ?? []).length, 2);
});

test("preserves ordered list starts, nested lists and continuation text", () => {
  const html = render("3. **Doanh thu**\n   - Chi tiết\n     bổ sung\n   - Rủi ro\n4. Kết luận");
  assert.match(html, /<ol[^>]*start="3">/);
  assert.match(html, /<strong[^>]*>Doanh thu<\/strong>/);
  assert.match(html, /<ul[^>]*>/);
  assert.match(html, /Chi tiết bổ sung/);
  assert.equal((html.match(/<li>/g) ?? []).length, 4);
  assert.equal((html.match(/<ol\b/g) ?? []).length, 1);
});

test("preserves malformed inline markers, quotes and unfinished fenced code", () => {
  const html = render("Dở dang **đậm và `code\n\n> Trích dẫn &amp; nguồn\n\n```html\n<script>alert(1)</script>");
  assert.match(html, /Dở dang \*\*đậm và `code/);
  assert.match(html, /<blockquote[^>]*>Trích dẫn &amp; nguồn<\/blockquote>/);
  assert.match(html, /<pre[^>]*><code>&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/code><\/pre>/);
});

test("batches long ordinary text into one React text node and caps pathological replies", () => {
  const source = "Phân tích dài, rõ ràng. ".repeat(400);
  const root = Markdown({ source });
  assert.deepEqual(root.props.children[0].props.children, [source]);
  const mixed = Markdown({ source: "Trước **đậm** sau *nghiêng* và `mã`." });
  assert.equal(mixed.props.children[0].props.children.length, 7);
  const capped = render("x".repeat(25_000));
  assert.equal(capped.replace(/<[^>]*>/g, ""), "x".repeat(20_000) + " …");
  assert.equal(render("").includes("<p"), false);
});
