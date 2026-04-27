const PLACEHOLDER_PREFIX = "@@GPT2MD_PROTECTED_";
const PLACEHOLDER_SUFFIX = "@@";
const PLACEHOLDER_PATTERN = /@@GPT2MD_PROTECTED_(\d+)@@/g;

const MATH_ENVIRONMENTS =
  "equation\\*?|align\\*?|gather\\*?|multline\\*?|displaymath|math";

export function convertLatexToMarkdown(input) {
  const text = String(input ?? "").replace(/\r\n?/g, "\n");

  return splitFenceBlocks(text)
    .map((part) => (part.protected ? part.text : convertPlainText(part.text)))
    .join("");
}

function convertPlainText(segment) {
  const protectedParts = [];
  const protect = (value) => {
    const index = protectedParts.push(value) - 1;
    return `${PLACEHOLDER_PREFIX}${index}${PLACEHOLDER_SUFFIX}`;
  };

  let text = segment;

  text = text.replace(/(`+)([\s\S]*?)\1/g, (match) => protect(match));
  text = text.replace(/\$\$[\s\S]*?\$\$/g, (match) => protect(match));

  text = text.replace(/\\\[\s*([\s\S]*?)\s*\\\]/g, (_, body) =>
    protect(formatDisplayFormula(body)),
  );

  const environmentPattern = new RegExp(
    `\\\\begin\\{(${MATH_ENVIRONMENTS})\\}[\\s\\S]*?\\\\end\\{\\1\\}`,
    "g",
  );
  text = text.replace(environmentPattern, (match) => protect(formatDisplayFormula(match)));

  text = convertBareBracketBlocks(text, protect);

  text = text.replace(/\\\(([^\n]*?)\\\)/g, (_, body) => `$${body.trim()}$`);

  return restoreProtectedText(text, protectedParts);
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
      fence = match[2][0];
      buffer.push(line);
      if (isLastLine) {
        flush(true);
      }
      return;
    }

    if (fence) {
      buffer.push(line);
      if (line.trimStart().startsWith(fence.repeat(3))) {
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

function convertBareBracketBlocks(text, protect) {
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

  return /\\[a-zA-Z]+|[_^{}=<>]|[+\-*/]|\b(max|min|sum|prod|int|lim|log|ln|sin|cos|tan)\b/.test(
    value,
  );
}

function formatDisplayFormula(body) {
  return `$$\n${body.trim()}\n$$`;
}

function restoreProtectedText(text, protectedParts) {
  let restored = text;
  let previous = null;
  let guard = 0;

  while (restored !== previous && guard <= protectedParts.length + 1) {
    previous = restored;
    restored = restored.replace(PLACEHOLDER_PATTERN, (_, index) => protectedParts[Number(index)]);
    guard += 1;
  }

  return restored;
}
