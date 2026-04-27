import { convertLatexToMarkdown } from "./converter.js";
import { getPreferredInterfaceLanguage } from "./language.js";

const translations = {
  zh: {
    documentLang: "zh-CN",
    eyebrow: "GPT 公式转换器",
    title: "GPT2Markdown",
    subtitle: "将 GPT 输出里的 LaTeX 分隔符转换为 Markdown 可识别的 $ / $$ 公式语法。",
    guideTitle: "使用说明",
    guideText:
      "粘贴 GPT 内容后会自动转换。支持 \\[...\\]、\\(...\\)，以及单独成行的 [ ... ] 公式块；代码块中的内容会保持原样。",
    inputTitle: "GPT 原文",
    inputHint: "把 ChatGPT / GPT 输出的内容粘贴到这里。",
    inputPlaceholder:
      "例如：\n\\[\nD_k^{max}=\\max_j |q_k\\phi_k(j)|\n\\]\n行内公式：\\(a^2+b^2=c^2\\)",
    outputTitle: "Markdown 结果",
    outputHint: "转换结果会实时显示在这里。",
    outputPlaceholder: "转换后的 Markdown 会出现在这里。",
    sampleButton: "示例",
    clearButton: "清空",
    copyButton: "复制",
    copiedButton: "已复制",
    emptyStatus: "转换结果会实时显示在这里。",
    convertedStatus: "已转换 {blocks} 个块级公式、{inline} 个行内公式。",
    copyFailed: "复制失败，请手动选择右侧内容。",
  },
  en: {
    documentLang: "en",
    eyebrow: "GPT formula converter",
    title: "GPT2Markdown",
    subtitle: "Convert GPT LaTeX delimiters into Markdown-ready $ / $$ math syntax.",
    guideTitle: "How it works",
    guideText:
      "Paste GPT output and it converts automatically. Supports \\[...\\], \\(...\\), and standalone [ ... ] formula blocks while leaving code fences untouched.",
    inputTitle: "GPT content",
    inputHint: "Paste content from ChatGPT / GPT here.",
    inputPlaceholder:
      "Example:\n\\[\nD_k^{max}=\\max_j |q_k\\phi_k(j)|\n\\]\nInline formula: \\(a^2+b^2=c^2\\)",
    outputTitle: "Markdown result",
    outputHint: "The converted Markdown appears here in real time.",
    outputPlaceholder: "Converted Markdown will appear here.",
    sampleButton: "Sample",
    clearButton: "Clear",
    copyButton: "Copy",
    copiedButton: "Copied",
    emptyStatus: "The converted Markdown appears here in real time.",
    convertedStatus: "Converted {blocks} display formula(s) and {inline} inline formula(s).",
    copyFailed: "Copy failed. Please select the result manually.",
  },
};

const samples = {
  zh: `这是一个 GPT 输出示例：

[
D_k^{max}=\\max_j |q_k\\phi_k(j)|
]

行内公式通常长这样：\\(a^2+b^2=c^2\\)。

\`\`\`md
\\[这里在代码块中，不会被转换\\]
\`\`\``,
  en: `Here is a GPT output example:

\\[
D_k^{max}=\\max_j |q_k\\phi_k(j)|
\\]

Inline math usually looks like this: \\(a^2+b^2=c^2\\).

\`\`\`md
\\[inside a code fence, this stays untouched\\]
\`\`\``,
};

const elements = {
  input: document.querySelector("#inputText"),
  output: document.querySelector("#outputText"),
  status: document.querySelector("#statusText"),
  copy: document.querySelector("#copyButton"),
  clear: document.querySelector("#clearButton"),
  sample: document.querySelector("#sampleButton"),
  i18n: [...document.querySelectorAll("[data-i18n]")],
  placeholders: [...document.querySelectorAll("[data-i18n-placeholder]")],
};

let currentLanguage = getPreferredLanguage();

function getPreferredLanguage() {
  return getPreferredInterfaceLanguage(navigator.languages, navigator.language);
}

function applyLanguage(language) {
  currentLanguage = translations[language] ? language : "zh";
  const dictionary = translations[currentLanguage];

  document.documentElement.lang = dictionary.documentLang;
  elements.i18n.forEach((node) => {
    node.textContent = dictionary[node.dataset.i18n];
  });
  elements.placeholders.forEach((node) => {
    node.placeholder = dictionary[node.dataset.i18nPlaceholder];
  });

  updateOutput();
}

function updateOutput() {
  const converted = convertLatexToMarkdown(elements.input.value);
  elements.output.value = converted;

  const dictionary = translations[currentLanguage];
  if (!elements.input.value.trim()) {
    elements.status.textContent = dictionary.emptyStatus;
    return;
  }

  const stats = countConvertedFormulas(converted);
  elements.status.textContent = dictionary.convertedStatus
    .replace("{blocks}", stats.blocks)
    .replace("{inline}", stats.inline);
}

function countConvertedFormulas(text) {
  return {
    blocks: (text.match(/\$\$/g) || []).length / 2,
    inline: countInlineDollarPairs(text),
  };
}

function countInlineDollarPairs(text) {
  const withoutBlocks = text.replace(/\$\$[\s\S]*?\$\$/g, "");
  const matches = withoutBlocks.match(/(^|[^\\$])\$([^\n$]+?)\$/g) || [];
  return matches.length;
}

async function copyOutput() {
  if (!elements.output.value) {
    return;
  }

  const dictionary = translations[currentLanguage];
  try {
    await navigator.clipboard.writeText(elements.output.value);
    elements.copy.textContent = dictionary.copiedButton;
    window.setTimeout(() => {
      elements.copy.textContent = dictionary.copyButton;
    }, 1200);
  } catch {
    elements.status.textContent = dictionary.copyFailed;
    elements.output.focus();
    elements.output.select();
  }
}

elements.input.addEventListener("input", updateOutput);
elements.copy.addEventListener("click", copyOutput);
elements.clear.addEventListener("click", () => {
  elements.input.value = "";
  updateOutput();
  elements.input.focus();
});
elements.sample.addEventListener("click", () => {
  elements.input.value = samples[currentLanguage];
  updateOutput();
  elements.input.focus();
});

applyLanguage(currentLanguage);
