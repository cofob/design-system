import { closing, dedent, dependencies, items, join, parseSource, type Source } from "./code.ts";

export type NativeTab = "swift" | "kotlin" | "csharp" | "rust";

export interface NativeCode {
  language: "swift" | "kotlin" | "xml" | "csharp" | "rust";
  code: string;
}

export interface NativeExample {
  title: string;
  /** Position of the example in the file. */
  start: number;
  code: NativeCode[];
}

export interface NativePage {
  /** Path of the gallery page in the repository. */
  path: string;
  examples: NativeExample[];
}

/** A place in a gallery that the reader does not understand. */
export interface Problem {
  path: string;
  line: number;
  text: string;
}

interface Gallery {
  /** The folder with the pages. */
  directory: string;
  extensions: string[];
  /** Every example starts with this. */
  call: RegExp;
  /** Finds the pages of the components in all files of the folder. */
  read: (files: ReadonlyMap<string, string>) => Map<string, NativePage>;
}

const unescape = (title: string) => title.replaceAll(/\\(.)/g, "$1");

/** The examples in a part of a file. `call` ends before the content. */
function examplesIn(source: Source, call: RegExp, from = 0, to = source.text.length): NativeExample[] {
  const { text, code, language } = source;
  return [...text.slice(from, to).matchAll(call)]
    .filter(({ index }) => code[from + index] === text[from + index])
    .map((match) => {
      const start = from + match.index + match[0].length;
      const open = language === "rust" ? code.indexOf("(", from + match.index) : start - 1;
      const range = { start, end: closing(source, open) };
      let body = dedent(text, range).replace(/,$/, "");
      let used = dependencies(source, range);
      const called = body.match(/^(\w+)(?:\(.*\))?$/)?.[1];
      const only = called ? used.findLast(({ name }) => name === called) : undefined;
      if (only) {
        const text = dedent(source.text, only);
        const value = text.match(/^let (?:mut )?\w+ = ([\s\S]*);$/)?.[1];
        // The content is only a call or a variable, so its declaration is the example.
        if (value) {
          body = value;
          used = used.filter((item) => item !== only);
        } else if (language !== "swift") body = "";
      }
      const block = language === "rust" && body.match(/^\{\n( +)([\s\S]*)\n\}$/);
      if (block) body = block[2]!.replaceAll(`\n${block[1]}`, "\n");
      const declarations = join(used.map((item) => dedent(text, item)));
      return {
        title: unescape(match[1]!),
        start: from + match.index,
        code: [{ language, code: [declarations, body].filter(Boolean).join("\n\n") } as NativeCode],
      };
    });
}

const title = String.raw`"((?:[^"\\]|\\.)*)"`;

function readSwift(files: ReadonlyMap<string, string>) {
  const pages = new Map<string, NativePage>();
  const views = new Map<string, { path: string; source: Source; start: number }>();
  for (const [path, text] of files) {
    if (!/\bExample\(/.test(text)) continue;
    const source = parseSource(text, "swift");
    for (const { 1: view, index } of source.code.matchAll(/^ *(?:private )?struct (\w+)/gm))
      views.set(view!, { path, source, start: index });
  }
  for (const text of files.values())
    for (const [, name, view] of text.matchAll(
      new RegExp(String.raw`\bGalleryPage\(${title}\) \{ (\w+)\(`, "g"),
    )) {
      const page = views.get(view!);
      if (!page) continue;
      const { path, source } = page;
      const call = new RegExp(String.raw`\bExample\(\s*${title}[^{]*?\)\s*\{`, "g");
      const read = (start: number) => {
        const end = closing(source, source.code.indexOf("{", start));
        return { code: source.code.slice(start, end), examples: examplesIn(source, call, start, end) };
      };
      const { code, examples } = read(page.start);
      // An example with a state of its own is in another view of the file.
      const others = [...views]
        .filter(([other, { path: file }]) => file === path && new RegExp(`\\b${other}\\(`).test(code))
        .flatMap(([, { start }]) => read(start).examples);
      pages.set(name!, { path, examples: [...examples, ...others] });
    }
  return pages;
}

function readKotlin(files: ReadonlyMap<string, string>) {
  const pages = new Map<string, NativePage>();
  const call = new RegExp(String.raw`\bExample\(\s*${title}\s*\)\s*\{`, "g");
  for (const [path, text] of files) {
    const source = parseSource(text, "kotlin");
    for (const match of text.matchAll(new RegExp(String.raw`= Page\(\s*${title}`, "g"))) {
      const end = closing(source, source.code.indexOf("(", match.index));
      pages.set(match[1]!, { path, examples: examplesIn(source, call, match.index, end) });
    }
  }
  return pages;
}

function readRust(files: ReadonlyMap<string, string>) {
  const pages = new Map<string, NativePage>();
  const call = new RegExp(String.raw`\b(?:wide_)?example\(\s*${title},`, "g");
  const [directory] = [...files.keys()].find((path) => path.endsWith("/mod.rs"))?.match(/^.*\//) ?? [];
  const list = files.get(`${directory}mod.rs`) ?? "";
  for (const [, module, name] of list.matchAll(/^\s*(\w+) "[\w-]+" "(\w+)"/gm)) {
    const path = `${directory}${module}.rs`;
    const text = files.get(path);
    if (text) pages.set(name!, { path, examples: examplesIn(parseSource(text, "rust"), call) });
  }
  return pages;
}

/** These attributes hold a text, and the text can be the name of a method. */
const textAttribute = /^(?:Content|Text|Header|Label|Title|Value|Description|Tag|PlaceholderText|\w+\.Name)$/;
const decode = (value: string) =>
  value.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

/** The members of the page that the markup names, and the code that changes its named controls. */
function csharpOf(text: string, markup: string): string {
  const source = parseSource(text, "csharp");
  const open = source.code.indexOf("{", source.code.search(/\bclass \w+Page\b/));
  const body = { start: source.code.indexOf("\n", open) + 1, end: closing(source, open) };
  const members = items(source, body);
  const attributes = [...markup.matchAll(/([\w:.]+)="([^"]*)"/g)];
  const values = attributes
    .filter(([, name]) => !textAttribute.test(name!.replace(/^\w+:/, "")))
    .map(([, , value]) => value!.match(/^\{x:Bind (?:\w+\()?(\w+)|^(\w+)$/))
    .map((match) => match?.[1] ?? match?.[2]);
  const controls = new Set(attributes.filter(([, name]) => name === "x:Name").map(([, , value]) => value!));
  const statements = members
    .filter(({ start, end }) =>
      /\b(?:void Ready|public \w+Page)\(\)\s*\{/.test(source.code.slice(start, end)),
    )
    .flatMap(({ start }) => {
      const block = source.code.indexOf("{", start);
      return items(source, { start: source.code.indexOf("\n", block) + 1, end: closing(source, block) });
    })
    .filter(({ start }) => controls.has(source.code.slice(start).match(/\w+/)![0]));
  const names = new Set(members.map(({ name }) => name));
  const used = new Map(
    [
      ...dependencies(
        source,
        { start: body.end, end: body.end },
        values.filter((name) => names.has(name)) as string[],
      ),
      ...statements.flatMap((statement) => dependencies(source, statement)),
    ]
      .filter((item) => !statements.some(({ start }) => start === item.start))
      .map((item) => [item.start, item]),
  );
  const declarations = [...used.values()].sort((left, right) => left.start - right.start);
  return [declarations, statements]
    .map((list) => join(list.map((item) => dedent(text, item))))
    .filter(Boolean)
    .join("\n\n");
}

function readXaml(files: ReadonlyMap<string, string>) {
  const pages = new Map<string, NativePage>();
  for (const [path, text] of files) {
    const name = path.match(/\/(\w+)Page\.xaml$/)?.[1];
    if (!name) continue;
    const code = files.get(`${path}.cs`);
    const examples = [...text.matchAll(/<local:Example\b([^>]*)>([\s\S]*?)<\/local:Example>/g)].map(
      (match) => {
        const start = match.index + match[0].indexOf(">") + 1;
        const markup = dedent(text, { start, end: start + match[2]!.length });
        const behind = code ? csharpOf(code, markup) : "";
        return {
          title: decode(match[1]!.match(/\bTitle="([^"]*)"/)?.[1] ?? ""),
          start: match.index,
          code: [
            { language: "xml", code: markup },
            { language: "csharp", code: behind },
          ].filter((part) => part.code !== "") as NativeCode[],
        };
      },
    );
    pages.set(name, { path, examples });
  }
  return pages;
}

export const galleries: Record<NativeTab, Gallery> = {
  swift: {
    directory: "packages/design-system-apple/Gallery/Pages",
    extensions: [".swift"],
    call: /(?<!struct )\bExample\(/g,
    read: readSwift,
  },
  kotlin: {
    directory: "packages/design-system-android/gallery/src/main/kotlin/dev/cofob/design/gallery/pages",
    extensions: [".kt"],
    call: /(?<!fun )\bExample\(/g,
    read: readKotlin,
  },
  csharp: {
    directory: "packages/design-system-windows/gallery/Pages",
    extensions: [".xaml", ".cs"],
    call: /<local:Example\b/g,
    read: readXaml,
  },
  rust: {
    directory: "packages/design-system-gpui/gallery/src/pages",
    extensions: [".rs"],
    call: /(?<!fn )\b(?:wide_)?example\(/g,
    read: readRust,
  },
};

/** Finds examples that `read` missed or that have no title or code. */
export function findProblems(tab: NativeTab, files: ReadonlyMap<string, string>): Problem[] {
  const { read, call } = galleries[tab];
  const examples = new Map<string, Map<number, NativeExample>>();
  for (const page of read(files).values())
    examples.set(
      page.path,
      new Map([
        ...(examples.get(page.path) ?? []),
        ...page.examples.map((item) => [item.start, item] as const),
      ]),
    );
  return [...files].flatMap(([path, text]) => {
    const code = tab === "csharp" ? text : parseSource(text, tab).code;
    return [...code.matchAll(call)].flatMap(({ index }) => {
      const example = examples.get(path)?.get(index);
      const line = text.slice(0, index).split("\n").length;
      if (!example) return [{ path, line, text: "the example cannot be read" }];
      if (!example.title) return [{ path, line, text: "the example has no title" }];
      if (example.code.every((part) => part.code.trim() === ""))
        return [{ path, line, text: `"${example.title}" has no code` }];
      return [];
    });
  });
}
