const PLACEHOLDER_SUFFIX = "@@";

const MATH_ENVIRONMENTS =
  "equation\\*?|align\\*?|gather\\*?|multline\\*?|displaymath|math";

export function convertLatexToMarkdown(input) {
  return convertLatexToMarkdownWithStats(input).text;
}

export function convertLatexToMarkdownWithStats(input) {
  const text = String(input ?? "").replace(/\r\n?/g, "\n");
  const stats = {
    blocks: 0,
    inline: 0,
  };

  const converted = splitFenceBlocks(text)
    .map((part) => (part.protected ? part.text : convertPlainText(part.text, stats)))
    .join("");

  return {
    text: converted,
    stats,
  };
}

function convertPlainText(segment, stats) {
  const placeholderManager = createPlaceholderManager(segment);
  const { protect, restore } = placeholderManager;

  let text = segment;

  text = text.replace(/(`+)([\s\S]*?)\1/g, (match) => protect(match));
  text = text.replace(/\$\$[\s\S]*?\$\$/g, (match) => protect(match));

  text = text.replace(/\\\[\s*([\s\S]*?)\s*\\\]/g, (_, body) => {
    stats.blocks += 1;
    return protect(formatDisplayFormula(body));
  });

  const environmentPattern = new RegExp(
    `\\\\begin\\{(${MATH_ENVIRONMENTS})\\}[\\s\\S]*?\\\\end\\{\\1\\}`,
    "g",
  );
  text = text.replace(environmentPattern, (match) => {
    stats.blocks += 1;
    return protect(formatDisplayFormula(match));
  });

  text = convertBareBracketBlocks(text, protect, stats);

  text = text.replace(/\\\(([^\n]*?)\\\)/g, (_, body) => {
    stats.inline += 1;
    return `$${body.trim()}$`;
  });

  return restore(text);
}

function splitFenceBlocks(text) {
  const parts = [];
  const lines = text.split("\n");
  let buffer = [];
  let fence = null;

  const flush = (protectedBlock) => {
    if (buffer.length === 0) {
      return;
    }

    parts.push({
      protected: protectedBlock,
      text: buffer.join("\n"),
    });
    buffer = [];
  };

  lines.forEach((line, index) => {
    const match = line.match(/^(\s*)(`{3,}|~{3,})/);
    const isLastLine = index === lines.length - 1;

    if (!fence && match) {
      flush(false);
      fence = {
        marker: match[2][0],
        length: match[2].length,
      };
      buffer.push(line);
      if (isLastLine) {
        flush(true);
      }
      return;
    }

    if (fence) {
      buffer.push(line);
      if (isClosingFence(line, fence)) {
        fence = null;
        flush(true);
      } else if (isLastLine) {
        flush(true);
      }
      return;
    }

    buffer.push(line);
    if (isLastLine) {
      flush(false);
    }
  });

  return parts.map((part, index) => ({
    ...part,
    text: index === parts.length - 1 ? part.text : `${part.text}\n`,
  }));
}

function isClosingFence(line, fence) {
  const trimmed = line.trim();
  if (!trimmed) {
    return false;
  }

  const fenceRun = new RegExp(`^${escapeRegExp(fence.marker)}{${fence.length},}$`);
  return fenceRun.test(trimmed);
}

function convertBareBracketBlocks(text, protect, stats) {
  const lines = text.split("\n");
  const output = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].trim() !== "[") {
      output.push(lines[index]);
      continue;
    }

    const closeIndex = findClosingBracketLine(lines, index + 1);
    if (closeIndex === -1) {
      output.push(lines[index]);
      continue;
    }

    const body = lines.slice(index + 1, closeIndex).join("\n");
    if (!looksLikeMath(body)) {
      output.push(...lines.slice(index, closeIndex + 1));
      index = closeIndex;
      continue;
    }

    stats.blocks += 1;
    output.push(protect(formatDisplayFormula(body)));
    index = closeIndex;
  }

  return output.join("\n");
}

function findClosingBracketLine(lines, startIndex) {
  for (let index = startIndex; index < lines.length; index += 1) {
    if (lines[index].trim() === "]") {
      return index;
    }
  }

  return -1;
}

function looksLikeMath(body) {
  const value = body.trim();
  if (!value) {
    return false;
  }

  if (/\\[a-zA-Z]+|[_^{}=<>]|\b(max|min|sum|prod|int|lim|log|ln|sin|cos|tan)\b/.test(value)) {
    return true;
  }

  if (/\b(?:[A-Za-z]|\d+(?:\.\d+)?)\s*[+*]\s*(?:[A-Za-z]|\d+(?:\.\d+)?)\b/.test(value)) {
    return true;
  }

  if (/\b(?:[A-Za-z]|\d+(?:\.\d+)?)\s*\/\s*(?:[A-Za-z]|\d+(?:\.\d+)?)\b/.test(value)) {
    return true;
  }

  if (/\b(?:[A-Za-z]|\d+(?:\.\d+)?)\s+-\s+(?:[A-Za-z]|\d+(?:\.\d+)?)\b/.test(value)) {
    return true;
  }

  if (/\b[A-Za-z]\s*-\s*(?:[A-Za-z]|\d+(?:\.\d+)?)\b/.test(value)) {
    return true;
  }

  return false;
}

function formatDisplayFormula(body) {
  return `$$\n${body.trim()}\n$$`;
}

function createPlaceholderManager(sourceText) {
  let prefix = "@@GPT2MD_PROTECTED_";
  while (sourceText.includes(prefix)) {
    prefix = `${prefix}X`;
  }

  const protectedParts = [];
  const pattern = new RegExp(`${escapeRegExp(prefix)}(\\d+)${escapeRegExp(PLACEHOLDER_SUFFIX)}`, "g");

  return {
    protect(value) {
      const index = protectedParts.push(value) - 1;
      return `${prefix}${index}${PLACEHOLDER_SUFFIX}`;
    },
    restore(text) {
      let restored = text;
      let previous = null;
      let guard = 0;

      while (restored !== previous && guard <= protectedParts.length + 1) {
        previous = restored;
        restored = restored.replace(pattern, (_, index) => protectedParts[Number(index)]);
        guard += 1;
      }

      return restored;
    },
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
