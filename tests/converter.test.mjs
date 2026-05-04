import test from "node:test";
import assert from "node:assert/strict";
import { convertLatexToMarkdown, convertLatexToMarkdownWithStats } from "../src/converter.js";

test("converts escaped display math delimiters", () => {
  assert.equal(
    convertLatexToMarkdown("\\[\nD_k^{max}=\\max_j |q_k\\phi_k(j)|\n\\]"),
    "$$\nD_k^{max}=\\max_j |q_k\\phi_k(j)|\n$$",
  );
});

test("converts standalone bracket formula blocks", () => {
  assert.equal(
    convertLatexToMarkdown("[\nD_k^{max}=\\max_j |q_k\\phi_k(j)|\n]"),
    "$$\nD_k^{max}=\\max_j |q_k\\phi_k(j)|\n$$",
  );
});

test("converts inline math delimiters", () => {
  assert.equal(convertLatexToMarkdown("Use \\(a^2+b^2=c^2\\) here."), "Use $a^2+b^2=c^2$ here.");
});

test("leaves fenced code untouched", () => {
  const source = "Text\n```md\n\\[x^2\\]\n```\n\\(x\\)";
  assert.equal(convertLatexToMarkdown(source), "Text\n```md\n\\[x^2\\]\n```\n$x$");
});

test("does not convert prose in standalone brackets", () => {
  const source = "[\nplain note\n]";
  assert.equal(convertLatexToMarkdown(source), source);
});

test("does not misclassify hyphenated prose, dates, or paths as math blocks", () => {
  for (const source of ["[\nhello-world\n]", "[\n2024-05-01\n]", "[\nfoo/bar\n]"]) {
    assert.equal(convertLatexToMarkdown(source), source);
  }
});

test("preserves existing markdown display math", () => {
  const source = "$$\nx^2\n$$\n\\(y\\)";
  assert.equal(convertLatexToMarkdown(source), "$$\nx^2\n$$\n$y$");
});

test("wraps common standalone math environments", () => {
  const source = "\\begin{equation}\nx=1\n\\end{equation}";
  assert.equal(convertLatexToMarkdown(source), "$$\n\\begin{equation}\nx=1\n\\end{equation}\n$$");
});

test("does not break longer fenced code blocks when inner content contains shorter fences", () => {
  const source = "````md\n\\\\[inside fence\\\\]\n```\n\\\\(outside?\\\\)\n````";
  assert.equal(convertLatexToMarkdown(source), source);
});

test("preserves literal placeholder-like text from the input", () => {
  const source = "@@GPT2MD_PROTECTED_0@@ and \\(x\\)";
  assert.equal(convertLatexToMarkdown(source), "@@GPT2MD_PROTECTED_0@@ and $x$");
});

test("reports only actual conversions in stats", () => {
  const source = "$$\nkept\n$$\n\\(x\\)\n\\[\ny\n\\]\n[\nz=1\n]";
  assert.deepEqual(convertLatexToMarkdownWithStats(source), {
    text: "$$\nkept\n$$\n$x$\n$$\ny\n$$\n$$\nz=1\n$$",
    stats: {
      blocks: 2,
      inline: 1,
    },
  });
});
