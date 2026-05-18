import type { ReactNode } from "react";

type Segment =
  | {
      kind: "text";
      value: string;
    }
  | {
      kind: "code";
      value: string;
      language?: string;
    };

export function FormattedContent({ value, className = "" }: { value: string; className?: string }) {
  const segments = parseContent(value);

  if (!segments.length) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {segments.map((segment, index) =>
        segment.kind === "code" ? (
          <CodeBlock key={`code-${index}`} language={segment.language} value={segment.value} />
        ) : (
          <p key={`text-${index}`} className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
            {segment.value}
          </p>
        ),
      )}
    </div>
  );
}

function CodeBlock({ language, value }: { language?: string; value: string }) {
  const code = value.trimEnd();
  const resolvedLanguage = normalizeLanguage(language) || inferLanguage(code);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
      <pre className="overflow-x-auto p-4 text-sm leading-6 text-slate-100">
        <code className="font-mono">{highlightCode(code, resolvedLanguage)}</code>
      </pre>
    </div>
  );
}

function parseContent(value: string): Segment[] {
  const text = String(value || "").replace(/\r\n/g, "\n");
  const segments: Segment[] = [];
  const fencedCode = /```([a-zA-Z0-9_-]+)?[ \t]*\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fencedCode.exec(text))) {
    segments.push(...parsePlainText(text.slice(lastIndex, match.index)));
    segments.push({
      kind: "code",
      language: match[1],
      value: match[2].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  segments.push(...parsePlainText(text.slice(lastIndex)));

  return segments.filter((segment) => segment.value.trim());
}

function parsePlainText(value: string): Segment[] {
  const lines = value.split("\n");
  const segments: Segment[] = [];
  let prose: string[] = [];
  let code: string[] = [];

  function flushProse() {
    const text = prose.join("\n").trim();

    if (text) {
      segments.push({ kind: "text", value: text });
    }

    prose = [];
  }

  function flushCode() {
    if (!code.length) return;

    const shouldRenderAsCode = code.length > 1 || isStrongCodeLine(code[0]);

    if (shouldRenderAsCode) {
      flushProse();
      segments.push({ kind: "code", value: code.join("\n").trim() });
    } else {
      prose.push(...code);
    }

    code = [];
  }

  for (const line of lines) {
    if (isCodeLine(line)) {
      code.push(line);
      continue;
    }

    flushCode();
    prose.push(line);
  }

  flushCode();
  flushProse();

  return segments;
}

function isCodeLine(line: string) {
  const trimmed = line.trim();

  if (!trimmed) return false;

  return (
    /^<\/?[a-z][\w:-]*(\s|>|\/>)/i.test(trimmed) ||
    /^<!doctype html>/i.test(trimmed) ||
    /<\/[a-z][\w:-]*>/i.test(trimmed) ||
    /^(import|export|const|let|var|function|class|return)\b/.test(trimmed) ||
    /^(if|for|while|switch|try|catch)\s*\(/.test(trimmed) ||
    /^[.#]?[\w-]+\s*\{/.test(trimmed) ||
    /^[\]}),;]+$/.test(trimmed) ||
    /=>/.test(trimmed) ||
    /;\s*$/.test(trimmed)
  );
}

function isStrongCodeLine(line: string) {
  const trimmed = line.trim();

  return /^<\/?[a-z][\w:-]*(\s|>|\/>)/i.test(trimmed) || /<\/[a-z][\w:-]*>/i.test(trimmed);
}

type Pattern = {
  regex: RegExp;
  className?: string;
};

function highlightCode(code: string, language?: string): ReactNode[] {
  if (language === "html") {
    return highlightHtml(code);
  }

  if (language === "css") {
    return tokenize(code, cssPatterns);
  }

  return tokenize(code, scriptPatterns);
}

function tokenize(code: string, patterns: Pattern[]) {
  const nodes: ReactNode[] = [];
  let index = 0;

  while (index < code.length) {
    const slice = code.slice(index);
    const match = patterns
      .map((pattern) => ({ pattern, match: pattern.regex.exec(slice) }))
      .find((item) => item.match?.index === 0);

    if (!match?.match?.[0]) {
      nodes.push(code[index]);
      index += 1;
      continue;
    }

    const value = match.match[0];

    nodes.push(
      match.pattern.className ? (
        <span key={`${index}-${value}`} className={match.pattern.className}>
          {value}
        </span>
      ) : (
        value
      ),
    );
    index += value.length;
  }

  return nodes;
}

function highlightHtml(code: string) {
  const nodes: ReactNode[] = [];
  const htmlToken = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/?[a-zA-Z][^>]*\/?>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = htmlToken.exec(code))) {
    if (match.index > lastIndex) {
      nodes.push(code.slice(lastIndex, match.index));
    }

    nodes.push(...highlightHtmlTag(match[0], match.index));
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }

  return nodes;
}

function highlightHtmlTag(tag: string, offset: number) {
  if (/^<!--/.test(tag)) {
    return [
      <span key={`${offset}-comment`} className="text-slate-500">
        {tag}
      </span>,
    ];
  }

  if (/^<!doctype/i.test(tag)) {
    return [
      <span key={`${offset}-doctype`} className="text-fuchsia-300">
        {tag}
      </span>,
    ];
  }

  return tokenize(tag, htmlTagPatterns).map((node, index) =>
    typeof node === "string" ? node : <span key={`${offset}-${index}`}>{node}</span>,
  );
}

const htmlTagPatterns: Pattern[] = [
  { regex: /^<\/?[a-zA-Z][\w:-]*/, className: "text-sky-300" },
  { regex: /^\s+[a-zA-Z_:][\w:.-]*(?=\=|\s|>|\/)/, className: "text-emerald-300" },
  { regex: /^=/, className: "text-slate-400" },
  { regex: /^"[^"]*"|^'[^']*'/, className: "text-amber-200" },
  { regex: /^\/?>/, className: "text-sky-300" },
  { regex: /^\s+|^./ },
];

const scriptPatterns: Pattern[] = [
  { regex: /^\/\/[^\n]*|^\/\*[\s\S]*?\*\//, className: "text-slate-500" },
  { regex: /^`(?:\\[\s\S]|[^`\\])*`|^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: "text-amber-200" },
  {
    regex:
      /^(import|from|export|default|const|let|var|function|return|class|extends|new|if|else|for|while|switch|case|break|continue|try|catch|finally|throw|async|await|type|interface|true|false|null|undefined)\b/,
    className: "text-fuchsia-300",
  },
  { regex: /^\b[A-Z][A-Za-z0-9_]*(?=\b)/, className: "text-cyan-200" },
  { regex: /^\b\d+(?:\.\d+)?\b/, className: "text-orange-300" },
  { regex: /^[{}()[\].,;:+\-*/%<>=!&|?]+/, className: "text-slate-400" },
  { regex: /^[A-Za-z_$][\w$]*/, className: "text-slate-100" },
  { regex: /^\s+|^./ },
];

const cssPatterns: Pattern[] = [
  { regex: /^\/\*[\s\S]*?\*\//, className: "text-slate-500" },
  { regex: /^"(?:\\.|[^"\\])*"|^'(?:\\.|[^'\\])*'/, className: "text-amber-200" },
  { regex: /^(@[\w-]+)/, className: "text-fuchsia-300" },
  { regex: /^([.#]?[a-zA-Z_][\w-]*)(?=\s*\{)/, className: "text-sky-300" },
  { regex: /^[a-zA-Z-]+(?=\s*:)/, className: "text-emerald-300" },
  { regex: /^#[0-9a-fA-F]{3,8}\b/, className: "text-orange-300" },
  { regex: /^\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms)?\b/, className: "text-orange-300" },
  { regex: /^[{}():;,]+/, className: "text-slate-400" },
  { regex: /^[A-Za-z_-][\w-]*/, className: "text-slate-100" },
  { regex: /^\s+|^./ },
];

function normalizeLanguage(language: string | undefined) {
  const normalized = String(language || "").trim().toLowerCase();

  if (["html", "xml", "svg"].includes(normalized)) return "html";
  if (["css", "scss"].includes(normalized)) return "css";
  if (["js", "jsx", "javascript", "ts", "tsx", "typescript"].includes(normalized)) return "ts";

  return "";
}

function inferLanguage(code: string) {
  const trimmed = code.trim();

  if (/^<!doctype html>/i.test(trimmed) || /^<\/?[a-z][\w:-]*(\s|>|\/>)/i.test(trimmed)) {
    return "html";
  }

  if (/^[.#]?[\w-]+\s*\{[\s\S]*:[\s\S]*}/.test(trimmed)) {
    return "css";
  }

  if (/^(import|export|const|let|var|function|class)\b/m.test(trimmed) || /=>/.test(trimmed)) {
    return "ts";
  }

  return "";
}
