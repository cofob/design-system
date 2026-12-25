/** Finds the declarations that a part of a source file uses. The files are formatted, so lines and brackets are enough. */

export type Language = "swift" | "kotlin" | "rust" | "csharp";

interface Range {
  start: number;
  end: number;
}

interface Item extends Range {
  name: string | undefined;
}

export interface Source {
  language: Language;
  text: string;
  /** The text with spaces in place of comments and strings. Code inside of strings stays. */
  code: string;
}

/** Stands for a line break in a string, which does not end the line of the code. */
const BREAK = "\u0001";

const strings: Record<Language, { prefix: RegExp; opens?: string }> = {
  swift: { prefix: /(#*)("""|")/y, opens: "\\(" },
  kotlin: { prefix: /()("""|")/y, opens: "${" },
  rust: { prefix: /(?:b?r(#*)|b?)(")/y, opens: "{" },
  csharp: { prefix: /[$@]*()("""|")/y, opens: "{" },
};

export function parseSource(text: string, language: Language): Source {
  const out = text.split("");
  const { prefix, opens } = strings[language];
  const hide = (start: number, end: number) => {
    for (let index = start; index < end; index += 1) out[index] = text[index] === "\n" ? BREAK : " ";
  };

  /** Reads code up to a closing bracket or the end, and returns the place after it. */
  function readCode(start: number, nested: boolean): number {
    let depth = 0;
    let index = start;
    while (index < text.length) {
      const character = text[index]!;
      if (text.startsWith("//", index)) {
        const end = text.indexOf("\n", index);
        hide(index, end === -1 ? text.length : end);
        index = end === -1 ? text.length : end;
        continue;
      }
      if (text.startsWith("/*", index)) {
        const end = text.indexOf("*/", index) + 2;
        hide(index, end);
        index = end;
        continue;
      }
      const literal = /'(?:\\.[^']*|[^\\'])'/y;
      literal.lastIndex = index;
      if (character === "'" && literal.test(text)) {
        hide(index, literal.lastIndex);
        index = literal.lastIndex;
        continue;
      }
      prefix.lastIndex = index;
      const string = /\w/.test(text[index - 1] ?? "") ? null : prefix.exec(text);
      if (string) {
        index = readString(index, string);
        continue;
      }
      if ("([{".includes(character)) depth += 1;
      if (")]}".includes(character)) {
        depth -= 1;
        if (nested && depth < 0) return index + 1;
      }
      index += 1;
    }
    return index;
  }

  function readString(start: number, [open, hashes = "", quote = '"']: RegExpExecArray): number {
    const raw = hashes !== "" || quote.length > 1 || open.includes("@") || /^b?r/.test(open);
    const close = quote + hashes;
    const code = language === "csharp" ? open.includes("$") : opens;
    let index = start + open.length;
    let hidden = start;
    while (index < text.length && !text.startsWith(close, index)) {
      const interpolation =
        code && opens && text.startsWith(opens, index) && !(opens === "{" && text[index + 1] === "{");
      // In Rust only a name can be here, and other braces are a part of the text.
      if (interpolation && (language !== "rust" || /^\{\w+[:}]/.test(text.slice(index, index + 40)))) {
        hide(hidden, index + opens.length);
        const end = readCode(index + opens.length, true);
        out[end - 1] = " ";
        hidden = end;
        index = end;
      } else if (language === "kotlin" && /^\$[a-z]/i.test(text.slice(index, index + 2))) {
        hide(hidden, index + 1);
        index += /^\w+/.exec(text.slice(index + 1))![0].length + 1;
        hidden = index;
      } else if (text[index] === "\\" && !raw) index += 2;
      else index += text.startsWith("{{", index) ? 2 : 1;
    }
    const end = index + close.length;
    hide(hidden, end);
    return end;
  }

  readCode(0, false);
  return { language, text, code: out.join("") };
}

/** The place of the bracket that closes the one at this place. */
export function closing({ code }: Source, open: number): number {
  let depth = 0;
  for (let index = open; index < code.length; index += 1) {
    if ("([{".includes(code[index]!)) depth += 1;
    if (")]}".includes(code[index]!) && --depth === 0) return index;
  }
  throw new Error(`The bracket at ${open} has no end`);
}

/** The text of a range without the indentation of its first line. */
export function dedent(text: string, { start, end }: Range): string {
  const part = text.slice(start, end);
  const lead = part.match(/^\s*/)![0].length;
  const first = start + lead;
  const indent = text.slice(text.lastIndexOf("\n", first - 1) + 1).match(/^[ \t]*/)![0].length;
  return part
    .slice(lead)
    .trimEnd()
    .split("\n")
    .map((line, index) => (index === 0 ? line : line.slice(Math.min(indent, line.match(/^\s*/)![0].length))))
    .join("\n");
}

const keyword =
  /\b(?:let|var|val|fn|func|fun|struct|enum|class|object|const|static|type|typealias|interface|record)\s+(?:mut\s+|const\s+|class\s+|<[^>]*>\s+)?(?:[A-Z]\w*\.)?(\w+)/;
const type = /^(?:\w+ )*(?:class|struct|enum|record|interface) (\w+)/;
const member = /^(?:[\w<>[\],.?()]+\s+)+(\w+)\s*(?:[({;=]|$)/;

function nameOf({ code, language }: Source, start: number, end: number): string | undefined {
  const line = code
    .slice(start, end)
    .replaceAll(/^\s*(?:@\w+(?:\([^)]*\))?\s+|#\[[^\]]*\]\s*)+/g, "")
    .trim()
    .split(BREAK)[0]!;
  if (/^(?:use|import|package|namespace|using|impl|extension)\b/.test(line)) return undefined;
  if (language === "csharp") return line.match(type)?.[1] ?? line.split("\n")[0]!.match(member)?.[1];
  return line.split(/[={]/)[0]!.match(keyword)?.[1];
}

/** The declarations and statements of a block. Comments and attributes belong to the item after them. */
export function items(source: Source, { start, end }: Range): Item[] {
  const { text, code, language } = source;
  const result: Range[] = [];
  let indent: number | undefined;
  let depth = 0;
  let open = false;
  let lineStart = start;
  for (const line of code.slice(start, end).split("\n")) {
    const lineEnd = lineStart + line.length;
    const content = text.slice(lineStart, lineEnd);
    const first = content.trim();
    if (depth === 0) {
      const own = content.length - content.trimStart().length;
      if (first) indent ??= own;
      if (!first) open = false;
      else if (
        own === indent &&
        !(language === "csharp" ? /^(?:[)}\].{]|\[$)/ : /^[)}\].]|^else\b/).test(first)
      ) {
        const last = result.at(-1);
        const prefix = last && text.slice(last.start, last.end).trimEnd().split("\n").at(-1)!.trim();
        const attached =
          open && prefix && /^(?:\/\/|\/\*|\*\/|@\w+(?:\([^)]*\))?$|#\[|\[\w+(?:\(.*\))?\]$)/.test(prefix);
        if (!attached) result.push({ start: lineStart, end: lineEnd });
        open = true;
      }
    }
    if (open && first) result.at(-1)!.end = lineEnd;
    for (const character of line) {
      if ("([{".includes(character)) depth += 1;
      if (")]}".includes(character)) depth = Math.max(0, depth - 1);
    }
    lineStart = lineEnd + 1;
  }
  return result.map((range) => ({ ...range, name: nameOf(source, range.start, range.end) }));
}

/** The names that a range uses. `members` are after a point. */
export function references({ code, language }: Source, { start, end }: Range) {
  const free = new Set<string>();
  const members = new Set<string>();
  const brackets: string[] = [];
  const part = code.slice(start, end);
  for (const match of part.matchAll(/[([{]|[)\]}]|[A-Za-z_]\w*/g)) {
    const [token] = match;
    if ("([{".includes(token)) brackets.push(token);
    else if (")]}".includes(token)) brackets.pop();
    else {
      const after = part.slice(match.index + token.length, match.index + token.length + 3);
      const label = /^:(?!:)/.test(after);
      const argument = language === "kotlin" && brackets.at(-1) === "(" && /^ ?=(?!=)/.test(after);
      if (label || argument) continue;
      if (/(?:^|[^.])\.\s*$/.test(part.slice(Math.max(0, match.index - 3), match.index))) members.add(token);
      else free.add(token);
    }
  }
  return { free, members };
}

/** The blocks around a place, from the inside to the outside. The last one is the file. */
function blocks({ code }: Source, place: number): Range[] {
  const opened: number[] = [];
  for (let index = 0; index < place; index += 1) {
    if (code[index] === "{") opened.push(index);
    if (code[index] === "}") opened.pop();
  }
  return [
    ...opened.reverse().map((open) => ({ start: open + 1, end: closing({ code } as Source, open) })),
    { start: 0, end: code.length },
  ];
}

const lineBreak = (code: string, { start, end }: Range): Range => ({
  // The rest of the line of the bracket is not an item.
  start: start === 0 ? 0 : Math.min(end, Math.max(start, code.indexOf("\n", start) + 1)),
  end,
});

/** The declarations of the file that a range uses, from the outside to the inside. */
export function dependencies(source: Source, range: Range, extra: Iterable<string> = []): Item[] {
  const { code, text, language } = source;
  const around = blocks(source, range.start);
  const scopes = around.map((block) =>
    items(source, lineBreak(code, block)).filter(
      (item) => !(item.start <= range.start && range.end <= item.end),
    ),
  );
  const file = scopes.at(-1)!;
  /** Functions of the page, which a callback calls with a point. */
  const methods = file
    .filter(({ start, end }) => /^(?:impl \w+ \{|.*\bextension\b)/m.test(code.slice(start, end)))
    .flatMap((item) => {
      const open = code.indexOf("{", item.start);
      const inner = items(source, lineBreak(code, { start: open + 1, end: closing(source, open) }));
      return inner.map((method) => (language === "rust" ? method : { ...item, name: method.name }));
    });
  if (language === "rust")
    methods.push(
      ...scopes
        .slice(0, -1)
        .flatMap((scope) => scope.filter(({ start }) => /^\s*(?:pub )?fn /.test(text.slice(start)))),
    );

  const found = new Map<number, { item: Item; level: number }>();
  const queue = [references(source, range)];
  queue[0]!.free = new Set([...queue[0]!.free, ...extra]);
  while (queue.length > 0) {
    const { free, members } = queue.pop()!;
    const add = (item: Item | undefined, level: number) => {
      if (!item || found.has(item.start)) return;
      found.set(item.start, { item, level });
      queue.push(references(source, item));
    };
    for (const name of free) {
      const level = scopes.findIndex((scope) => scope.some((item) => item.name === name));
      // The view of the page itself is not a part of the example.
      if (level !== -1 && !/^\w+Page$/.test(name))
        for (const item of scopes[level]!.filter((item) => item.name === name)) add(item, level);
    }
    for (const name of members)
      add(
        methods.find((method) => method.name === name),
        scopes.length - 1,
      );
  }
  return [...found.values()]
    .sort((left, right) => right.level - left.level || left.item.start - right.item.start)
    .map(({ item }) => item);
}

/** Declarations one below the other, with an empty line around those that have several lines. */
export function join(parts: readonly string[]): string {
  return parts.reduce((all, part, index) => {
    if (index === 0) return part;
    const long = part.includes("\n") || parts[index - 1]!.includes("\n");
    return `${all}${long ? "\n\n" : "\n"}${part}`;
  }, "");
}
