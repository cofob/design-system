import { closing, dedent, items, join, parseSource, type Source } from "./code.ts";
import type { NativeTab } from "./examples.ts";

/** A public declaration of a native package without its body. */
export interface Declaration {
  names: string[];
  path: string;
  text: string;
  /** The extension or the class that a single member is in. */
  block?: string;
  /** The control that a property of `Cf` or a style is for. */
  target?: string | undefined;
  /** Names of types in the text, without those in the comments. */
  uses: Set<string>;
  /** Types that it implements. */
  bases: string[];
}

interface Range {
  start: number;
  end: number;
}

interface Part extends Range {
  /** Comment lines before the declaration, as they are in the file. */
  comment: string;
  attributes: string;
  /** The declaration up to its body. */
  head: string;
  /** Place of the bracket that opens the body. */
  open: number | undefined;
}

/** The packages. The tokens are on another page, and the reader needs their types in no component. */
export const libraries: Record<NativeTab, { directory: string; extensions: string[]; ignored: RegExp }> = {
  swift: {
    directory: "packages/design-system-apple/Sources",
    extensions: [".swift"],
    ignored: /\/CofobTokens\//,
  },
  kotlin: {
    directory: "packages/design-system-android",
    extensions: [".kt"],
    ignored: /^(?!.*\/src\/main\/)|\/(?:gallery|tokens|build-logic)\//,
  },
  csharp: {
    directory: "packages/design-system-windows/src/Cofob.DesignSystem.WinUI",
    extensions: [".cs", ".xaml"],
    ignored: /\/(?:obj|bin)\//,
  },
  rust: {
    directory: "packages/design-system-gpui/src",
    extensions: [".rs"],
    ignored: /\/(?:tokens|icons|tests)\.rs$/,
  },
};

const commentLine = /^\s*(?:\/\/|\/\*|\*)/;
const attributeStart: Record<NativeTab, RegExp> = {
  swift: /^@\w+/,
  kotlin: /^@\w+/,
  csharp: /^\[/,
  rust: /^#!?\[/,
};

/** Splits the comments and the attributes from a declaration, and finds the end of its head. */
function partOf(source: Source, { start, end }: Range): Part {
  const { text, code, language } = source;
  const comments: string[] = [];
  let place = start;
  while (place < end) {
    const lineEnd = text.indexOf("\n", place);
    const line = text.slice(place, lineEnd === -1 || lineEnd > end ? end : lineEnd);
    if (line.trim() && !commentLine.test(line)) break;
    if (line.trim()) comments.push(line.trim());
    place += line.length + 1;
  }
  const attributes: string[] = [];
  for (;;) {
    place += text.slice(place, end).match(/^\s*/)![0].length;
    if (!attributeStart[language].test(text.slice(place, end))) break;
    const word = text.slice(place, end).match(/^(?:[@#]!?\w*)?/)![0].length;
    const next = code[place + word];
    const stop = next === "(" || next === "[" ? closing(source, place + word) + 1 : place + word;
    attributes.push(text.slice(place, stop));
    place = stop;
  }
  let depth = 0;
  let index = place;
  let open: number | undefined;
  for (; index < end; index += 1) {
    const character = code[index]!;
    if (character === "{" && depth === 0) {
      open = index;
      break;
    }
    if ("([{".includes(character)) depth += 1;
    if (")]}".includes(character)) depth -= 1;
    if (depth > 0) continue;
    if (character === ";") break;
    if (language === "csharp" && code.startsWith("=>", index)) break;
    if (language === "swift" && code.startsWith(" = ", index) && /:/.test(code.slice(place, index))) break;
    if (language === "kotlin" && /^ (?:=\s|by )/.test(code.slice(index, index + 4))) break;
  }
  if (/^(?:public |pub )?type(?:alias)? /.test(code.slice(place, end))) index = end;
  const comment = comments
    .filter((line) => !/^\/\/(?!\/)/.test(line))
    .map((line) => (line.startsWith("*") ? ` ${line}` : line))
    .join("\n");
  const head = dedent(text, { start: text.lastIndexOf("\n", place - 1) + 1, end: index })
    .slice(text.slice(text.lastIndexOf("\n", place - 1) + 1, place).trimStart().length)
    .trim();
  return { start: place, end, comment, attributes: attributes.join(" "), head, open };
}

function partsIn(source: Source, range?: Range): Part[] {
  return items(source, range ?? { start: 0, end: source.code.length }).map((item) => partOf(source, item));
}

/** The members in the body of a declaration. */
function membersOf(source: Source, { open }: Part): Part[] {
  if (open === undefined) return [];
  const end = closing(source, open);
  const line = source.code.indexOf("\n", open);
  return line === -1 || line > end ? [] : partsIn(source, { start: line + 1, end });
}

const indent = (text: string, by: string) => text.replaceAll(/^(?=.)/gm, by);
const lines = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join("\n");
const withoutPublic = (text: string) => text.replaceAll(/\bpublic /g, "");
const bodyOf = (header: string, members: readonly string[], by: string) =>
  members.length === 0 ? header : `${header} {\n${indent(join(members), by)}\n}`;

const typeNames = (text: string) =>
  new Set(
    text
      .replaceAll(/^\s*(?:\/\/|\/\*|\*).*$/gm, "")
      .replaceAll(/"(?:[^"\\]|\\.)*"/g, "")
      .match(/\b[A-Z]\w+/g) ?? [],
  );

function declare(
  source: Source & { path: string },
  names: (string | undefined)[],
  text: string,
  rest: Partial<Declaration> = {},
): Declaration {
  return {
    names: names.filter((name) => name !== undefined),
    path: source.path,
    text,
    uses: typeNames(`${rest.block ?? ""}\n${text}`),
    bases: [],
    ...rest,
  };
}

type File = Source & { path: string };

// Swift

/** Parts of SwiftUI protocols, which nobody calls. */
const swiftProtocol = /\b(?:var body|func makeBody|func hash|func ==|var rawValue)\b/;

function swiftType(source: Source, part: Part): string {
  const { text } = source;
  const isEnum = /\benum \w/.test(part.head);
  const inline =
    part.open !== undefined && dedent(text, { start: part.open, end: closing(source, part.open) + 1 });
  const members = membersOf(source, part)
    .filter(({ head }) => (/^(?:indirect )?case /.test(head) && isEnum) || /^public\b/.test(head))
    .filter(({ head }) => !swiftProtocol.test(head))
    .map((member) =>
      lines(
        member.comment,
        /^public (?:indirect )?(?:struct|enum|final class|class)\b/.test(member.head)
          ? swiftType(source, member)
          : lines(member.attributes, withoutPublic(member.head)),
      ),
    );
  const header = withoutPublic(part.head);
  return isEnum && inline && !inline.includes("\n") ? `${header} ${inline}` : bodyOf(header, members, "  ");
}

function readSwift(file: File): Declaration[] {
  return partsIn(file).flatMap((part) => {
    const { head, comment } = part;
    const extension = head.match(/^(?:public )?extension (\[?\w+\]?)(?: where Self == (\w+))?/);
    if (extension) {
      const owner = extension[2] ?? extension[1]!;
      const block = withoutPublic(head);
      return membersOf(file, part)
        .filter((member) => /^public\b/.test(member.head) && !swiftProtocol.test(member.head))
        .map((member) =>
          declare(
            file,
            [
              member.head.match(/\b(?:func|var|let) (\w+)/)?.[1],
              /^Cf/.test(owner) ? owner : undefined,
              // An initializer of a type of SwiftUI has the names of its parameters.
              ...(/\binit\(/.test(member.head)
                ? [...member.head.matchAll(/[(,]\s*(\w+) \w+:/g)].map(([, name]) => name)
                : []),
            ],
            lines(member.comment, member.attributes, withoutPublic(member.head)),
            { block },
          ),
        );
    }
    const name = head.match(/^public (?:final )?(?:struct|enum|class|protocol|typealias) (\w+)/)?.[1];
    return name ? [declare(file, [name], lines(comment, swiftType(file, part)))] : [];
  });
}

// Kotlin

function kotlinType(source: Source, part: Part): string {
  const header = withoutPublic(
    part.head
      .replace(/ internal constructor\([\s\S]*$/, "")
      .replaceAll(/\b(?:private|internal) val (\w+)/g, "$1"),
  );
  const body = part.open === undefined ? "" : source.text.slice(part.open, closing(source, part.open) + 1);
  if (/^enum class/.test(header) && !/\bpublic\b/.test(body))
    return `${header} ${dedent(body, { start: 0, end: body.length })}`;
  const members = membersOf(source, part)
    .filter(({ head }) => /^public\b/.test(head) && !/\boverride\b/.test(head))
    .map((member) => lines(member.comment, kotlinAttributes(member), kotlinMember(source, member)));
  return bodyOf(header, members, "    ");
}

const kotlinMember = (source: Source, part: Part) =>
  /^public (?:\w+ )*(?:class|interface|object)\b/.test(part.head)
    ? kotlinType(source, part)
    : withoutPublic(part.head).replace(/\n\s*(?:(?:private|internal) set|(?:@\w+\s+)*get\(\))$/, "");

const kotlinAttributes = ({ attributes }: Part) => /@Composable/.test(attributes) && "@Composable";

function readKotlin(file: File): Declaration[] {
  return partsIn(file)
    .filter(({ head }) => /^public\b/.test(head))
    .map((part) => {
      const head = part.head.replace(
        /^public (?:\w+ )*?(?=fun|val|var|class|interface|object|typealias)/,
        "",
      );
      const name = head.match(
        /^(?:fun|val|var|class|interface|object|typealias) (?:<.*?> )?(?:[\w<>?.]+\.)?(\w+)/,
      )?.[1];
      const bases = part.head.match(/\) : (.+)$/s)?.[1]!.match(/\bCf\w+/g) ?? [];
      return declare(file, [name], lines(part.comment, kotlinAttributes(part), kotlinMember(file, part)), {
        bases,
      });
    });
}

// C#

/** The text of an XML comment, one line for each element. */
function csharpComment(comment: string): string {
  return comment
    .replaceAll(/^\/\/\/ ?/gm, "")
    .replaceAll(/<(?:see|seealso) (?:cref|langword)="(?:\w+\.)*(\w+)[^"]*"\s*\/>/g, "$1")
    .replaceAll(/<paramref name="(\w+)"\s*\/>/g, "$1")
    .replaceAll(/<param name="(\w+)">/g, "\n$1: ")
    .replaceAll(/<returns>/g, "\nReturns: ")
    .replaceAll(/<\/?(?:summary|param|returns|remarks|c|para|typeparam|code)\b[^>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `/// ${line}`)
    .join("\n");
}

const simpleValue = /^(?:-?[\d.]+|true|false|null|"[^"]*"|\w+\.\w+)$/;

/** The documentation and the default value of each dependency property of a class. */
function dependencyProperties(source: Source, members: readonly Part[]) {
  const found = new Map<string, { comment: string; value: string | undefined }>();
  for (const part of members) {
    const name = part.head.match(/^public static readonly DependencyProperty (\w+)Property\b/)?.[1];
    if (!name) continue;
    const text = source.text.slice(part.start, part.end);
    const value =
      text.match(/typeof\([^)]*\), ([^,()]+)(?:,|\))/)?.[1] ?? text.match(/new\(([^,()]+)[,)]/)?.[1];
    found.set(name, {
      comment: part.comment,
      value: value && simpleValue.test(value) && value !== "null" ? value : undefined,
    });
  }
  return found;
}

function csharpMember(
  source: Source,
  part: Part,
  properties: ReturnType<typeof dependencyProperties>,
): { name: string; text: string; target?: string | undefined } | undefined {
  const { head, comment, open, end } = part;
  if (!/^public\b/.test(head) || /\boverride\b|\boperator\b|DependencyProperty \w+Property\b/.test(head))
    return undefined;
  if (/<inheritdoc\s*\/>/.test(comment)) return undefined;
  const event = head.match(/\bevent .* (\w+)$/s)?.[1];
  const method = head.match(/(\w+)(?:<[^(]*>)?\(/)?.[1];
  const name = event ?? method ?? head.match(/(\w+)$/)?.[1];
  if (!name) return undefined;
  const accessor = method?.match(/^([GS]et)(\w+)$/);
  const own = accessor && /\bstatic\b/.test(head) ? properties.get(accessor[2]!) : undefined;
  if (own && accessor![1] === "Get") return undefined;
  const property = own ?? (method ? undefined : properties.get(name));
  const inherited = comment.match(/<inheritdoc cref="(?:Cf\.)?(\w+?)(?:Property)?[("]/)?.[1];
  const documentation = csharpComment(
    comment && !inherited ? comment : ((inherited ? properties.get(inherited) : property)?.comment ?? ""),
  );
  let text = withoutPublic(head).replace(/\basync /, "");
  if (method || event) text += ";";
  else if (open === undefined) text += " { get; }";
  else {
    const close = closing(source, open);
    const body = source.code.slice(open, close);
    text += /(?<!private |internal )\b(?:set|init)\b/.test(body) ? " { get; set; }" : " { get; }";
    const value = source.text.slice(close + 1, end).match(/^ = (.+);/)?.[1] ?? property?.value;
    if (value && simpleValue.test(value) && value !== "null") text += ` = ${value};`;
  }
  const target = own && head.match(/\((\w+) /)?.[1];
  return { name: own ? accessor![2]! : name, text: lines(documentation, text), target };
}

function csharpType(source: Source, part: Part): string {
  const header = withoutPublic(part.head).replace(/^(?:sealed |partial |abstract )+/, "");
  const comment = csharpComment(part.comment);
  const all = membersOf(source, part);
  if (/^enum\b/.test(header)) {
    const values = source.text.slice(part.open! + 1, closing(source, part.open!)).trim();
    const text = values
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => (line.trim().startsWith("///") ? csharpComment(line.trim()) : line.trim()))
      .filter(Boolean)
      .join("\n");
    return lines(comment, `${header}\n{\n${indent(text, "    ")}\n}`);
  }
  const properties = dependencyProperties(source, all);
  const constructor = new RegExp(
    String.raw`^${header.match(/(?:class|record|struct) (\w+)/)?.[1]}\(\);$`,
    "m",
  );
  const members = all
    .map((member) => csharpMember(source, member, properties)?.text)
    .filter((text) => text !== undefined && !constructor.test(text)) as string[];
  if (members.length === 0) return lines(comment, `${header};`);
  return lines(comment, `${header}\n{\n${indent(members.join("\n\n"), "    ")}\n}`);
}

function readCsharp(file: File): Declaration[] {
  return partsIn(file).flatMap((part) => {
    const name = part.head.match(
      /^public (?:\w+ )*(?:class|enum|struct|record|interface|delegate \w+) (\w+)/,
    )?.[1];
    if (!name) return [];
    if (!/\bstatic\b/.test(part.head)) return [declare(file, [name], csharpType(file, part))];
    const members = membersOf(file, part);
    const blocks: { block: string; members: Part[] }[] = [
      {
        block: `static class ${name}`,
        members: members.filter(({ head }) => !head.startsWith("extension(")),
      },
      ...members
        .filter(({ head }) => head.startsWith("extension("))
        .map((extension) => ({ block: extension.head, members: membersOf(file, extension) })),
    ];
    return blocks.flatMap(({ block, members }) => {
      const properties = dependencyProperties(file, members);
      return members
        .filter(({ comment }) => !/cref="Cf\.\w+Property"/.test(comment))
        .map((member) => csharpMember(file, member, properties))
        .filter((member) => member !== undefined)
        .map((member) =>
          declare(file, [member.name, `${member.name}Property`, name], member.text, {
            block,
            target: member.target,
          }),
        );
    });
  });
}

// Rust

const rustText = (text: string) =>
  text
    .replaceAll(/\bpub (?!\()/g, "")
    .replaceAll(/\bmut (?=self\b|\w+: )/g, "")
    .replaceAll(/\$crate::(?:\w+::)*/g, "")
    .replaceAll(/\bgpui::/g, "")
    .replaceAll(/\bcrate::(?:\w+::)*/g, "");

const rustMethods = (file: Source, part: Part) =>
  membersOf(file, part)
    .filter(({ head }) => /^pub (?:const |async )?fn |^pub const /.test(head))
    .map((member) => lines(rustText(member.comment), `${rustText(member.head)};`));

/** What a macro adds to the types that it gets: `$name` in its body is the first name of the call. */
interface Macro {
  /** The macro makes the type too. */
  type: boolean;
  methods: string[];
  traits: string[];
}

function rustMacros(file: File): Map<string, Macro> {
  const macros = new Map<string, Macro>();
  for (const match of file.code.matchAll(/^macro_rules! (\w+) \{/gm)) {
    const end = closing(file, match.index + match[0].length - 1);
    const body = { start: file.code.indexOf("=> {\n", match.index) + 5, end };
    if (body.start < 5 || !file.code.slice(body.start, end).includes("impl")) continue;
    body.end = closing(file, body.start - 2);
    const parts = partsIn(file, body);
    macros.set(match[1]!, {
      type: file.code.slice(body.start, body.end).includes("pub struct $name"),
      methods: parts.filter(({ head }) => head === "impl $name").flatMap((part) => rustMethods(file, part)),
      traits: parts.flatMap(({ head }) => (/^impl .+ for \$name$/.test(head) ? rustText(head) : [])),
    });
  }
  return macros;
}

const shownTraits = /\b(?:ParentElement|Styled|EventEmitter<.+>|From<.+>)$/s;

/** Many conversions into a type are one line. */
function rustTraits(traits: string[]): string {
  const sources = traits.flatMap((trait) => trait.match(/^impl From<(.+)> for /)?.[1] ?? []);
  if (sources.length < 4) return traits.map((trait) => `${trait} {}`).join("\n");
  const others = traits.filter((trait) => !/^impl From</.test(trait)).map((trait) => `${trait} {}`);
  return [...others, wrap(`From: ${sources.join(", ")}`)].join("\n");
}

function readRust(files: File[]): Declaration[] {
  const root = files.find(({ path }) => path.endsWith("/src/lib.rs"));
  const exported = new Set(
    root?.code.match(/\bpub use [^;]+;/g)?.flatMap((text) => text.match(/\w+/g)!) ?? [],
  );
  for (const [, name] of root?.code.matchAll(/^pub (?:const |async )?fn (\w+)/gm) ?? []) exported.add(name!);
  const macros = new Map(files.flatMap((file) => [...rustMacros(file)]));
  const types = new Map<
    string,
    { file: File; text: string; methods: string[]; shared: string[]; traits: string[] }
  >();
  const others: Declaration[] = [];
  const typeOf = (name: string, file: File) => {
    const found = types.get(name) ?? { file, text: "", methods: [], shared: [], traits: [] };
    types.set(name, found);
    return found;
  };
  for (const file of files)
    for (const part of partsIn(file)) {
      const { head, comment, open } = part;
      const call = file.code.slice(part.start, part.end).match(/^(\w+)!\s*[({]/);
      const macro = call && macros.get(call[1]!);
      if (macro) {
        const inner = file.text.slice(part.start + call[0].length, part.end);
        const name = inner.replaceAll(/^\s*\/\/.*$/gm, "").match(/\w+/)![0];
        const type = typeOf(name, file);
        type.shared.push(...macro.methods);
        type.traits.push(...macro.traits.map((trait) => trait.replace("$name", name)));
        if (macro.type)
          type.text = lines(
            ...inner
              .split("\n")
              .filter((line) => /^\s*\/\/\//.test(line))
              .map((line) => rustText(line.trim())),
            `struct ${name};`,
          );
        continue;
      }
      const implementation = head.match(/^impl(?:<.*?>)? (?:(.+) for )?(\w+)/s);
      if (implementation) {
        const [, trait, name] = implementation;
        const type = typeOf(name!, file);
        if (!trait) type.methods.push(...rustMethods(file, part));
        else if (shownTraits.test(trait)) type.traits.push(rustText(head));
        continue;
      }
      const name = head.match(/^pub (?:const |async )?(?:struct|enum|trait|type|fn|const) (\w+)/)?.[1];
      if (!name || !exported.has(name)) continue;
      const documentation = rustText(comment);
      if (/^pub (?:const |async )?fn |^pub (?:const|type) /.test(head)) {
        others.push(declare(file, [name], lines(documentation, `${rustText(head).replace(/;$/, "")};`)));
        continue;
      }
      const type = typeOf(name, file);
      type.file = file;
      const members = membersOf(file, part);
      const header = rustText(head);
      if (/^pub enum/.test(head))
        type.text = lines(
          documentation,
          `${header} ${rustText(dedent(file.text, { start: open!, end: closing(file, open!) + 1 }))}`,
        );
      else if (/^pub trait/.test(head))
        type.text = lines(
          documentation,
          bodyOf(
            header,
            members.map((member) => lines(rustText(member.comment), `${rustText(member.head)};`)),
            "    ",
          ),
        );
      else {
        const fields = members.filter((member) => /^pub (?!\()/.test(member.head));
        const list = fields.map((field) =>
          lines(rustText(field.comment), rustText(file.text.slice(field.start, field.end).trim())),
        );
        type.text = lines(
          documentation,
          list.length > 0
            ? `${header} {\n${indent(list.join("\n"), "    ")}\n}`
            : `${header.replace(/\([\s\S]*$/, "")};`,
        );
      }
    }
  return [
    ...[...types]
      .filter(([name, { text }]) => exported.has(name) && text)
      .map(([name, { file, text, methods, shared, traits }]) =>
        declare(
          file,
          [name],
          lines(
            text,
            methods.length + shared.length > 0 &&
              `\n${bodyOf(`impl ${name}`, [...methods, ...shared], "    ")}`,
            traits.length > 0 && `\n${rustTraits([...new Set(traits)])}`,
          ),
        ),
      ),
    ...others,
  ];
}

/** A comment with lines of 100 characters. */
const wrap = (text: string) =>
  text
    .split(" ")
    .reduce<string[]>(
      (all, word) => {
        const line = `${all.at(-1)} ${word}`;
        return line.length > 100 ? [...all, `// ${word}`] : [...all.slice(0, -1), line];
      },
      ["//"],
    )
    .join("\n");

const styleName = /^(Cf\w+?)(?:Primary|Secondary|Ghost|Danger|Link)?(?:Xs|Sm|Md|Lg)?Style$/;

/** The style keys of the theme, one declaration for the sizes and the variants of a control. */
function readStyles(files: ReadonlyMap<string, string>): Declaration[] {
  const styles = new Map<string, { path: string; target: string; keys: Set<string> }>();
  for (const [path, text] of files)
    for (const [, attributes] of text.matchAll(/<Style ([^>]*x:Key="Cf\w+Style"[^>]*)>/g)) {
      const key = attributes!.match(/x:Key="(\w+)"/)![1]!;
      const target = attributes!.match(/TargetType="(?:\w+:)?(\w+)"/)?.[1];
      const name = key.match(styleName)![1]!;
      if (!target || name.endsWith("Base")) continue;
      const style = styles.get(name) ?? { path, target, keys: new Set() };
      styles.set(name, {
        ...style,
        target: target === "ButtonBase" ? target : style.target,
        keys: style.keys.add(key),
      });
    }
  return [...styles.values()].map(({ path, target, keys }) => ({
    names: [...keys],
    path,
    target,
    text: wrap(`Styles of ${target} in XAML: ${[...keys].join(", ")}`),
    uses: new Set(),
    bases: [],
  }));
}

/** The public declarations of a package. */
export function readDeclarations(tab: NativeTab, files: ReadonlyMap<string, string>): Declaration[] {
  if (tab === "csharp") {
    const [markup, code] = [".xaml", ".cs"].map(
      (extension) => new Map([...files].filter(([path]) => path.endsWith(extension))),
    );
    return [
      ...readStyles(markup!),
      ...[...code!].flatMap(([path, text]) => readCsharp({ path, ...parseSource(text, tab) })),
    ];
  }
  const sources = [...files].map(([path, text]) => ({ path, ...parseSource(text, tab) }));
  if (tab === "rust") return readRust(sources);
  return sources.flatMap({ swift: readSwift, kotlin: readKotlin }[tab]);
}

/** What the API of a component starts from. */
export interface Owner {
  /** Names in the package. */
  api: string[];
  /** Controls of the platform. */
  system: string[];
  /** The code of the examples. */
  examples: string;
}

/** More components than this use the declaration, so it is not a part of one of them. */
const SHARED = 4;

const isType = ({ block, names }: Declaration) => !block && /^[A-Z]/.test(names[0] ?? "");

/** Puts the members of the same extension or class together. */
function print(declarations: readonly Declaration[], tab: NativeTab): string {
  const parts = new Map<string, string[] | undefined>();
  for (const { block, text } of declarations)
    if (block) parts.set(block, [...(parts.get(block) ?? []), text]);
    else parts.set(text, undefined);
  return [...parts]
    .map(([part, members]) => {
      if (!members) return part;
      if (tab === "csharp") return `${part}\n{\n${indent(join(members), "    ")}\n}`;
      return bodyOf(part, members, "  ");
    })
    .join("\n\n");
}

/** The names in the examples of a component. In C#, the properties of `Cf` stand after its name. */
function wordsOf(tab: NativeTab, code: string): Set<string> {
  const names = code.replaceAll(/^\s*\/\/.*$/gm, "").match(/\b[A-Za-z]\w+/g) ?? [];
  if (tab !== "csharp") return new Set(names);
  return new Set([
    ...names.filter((name) => /^Cf\w/.test(name)),
    ...[...code.matchAll(/\bCf\.(\w+)/g)].map(([, name]) => name!),
  ]);
}

/** The properties of `Cf` that the markup sets on these controls. */
function propertiesOf(markup: string, controls: ReadonlySet<string>): Set<string> {
  return new Set(
    [...markup.matchAll(/<(?:\w+:)?(\w+)\b([^<>]*)/g)]
      .filter(([, control]) => controls.has(control!))
      .flatMap(([, , attributes]) => [...attributes!.matchAll(/\bCf\.(\w+)=/g)].map(([, name]) => name!)),
  );
}

/** The declarations for each component: its own ones, those that only its examples use, and their types. */
export function readApi(
  tab: NativeTab,
  files: ReadonlyMap<string, string>,
  owners: ReadonlyMap<string, Owner>,
): Map<string, string> {
  const all = readDeclarations(tab, files);
  const types = new Map<string, Declaration[]>();
  for (const declaration of all.filter(isType))
    for (const name of declaration.names) types.set(name, [...(types.get(name) ?? []), declaration]);

  const words = new Map([...owners].map(([component, { examples }]) => [component, wordsOf(tab, examples)]));
  const frequency = new Map<string, number>();
  for (const list of words.values())
    for (const word of list) frequency.set(word, (frequency.get(word) ?? 0) + 1);

  /** The declaration with a name. A property of a type stands for the type. */
  const named = (component: string, name: string) => {
    // The state files name a property of `Cf` with its field, for example `GapProperty`.
    const found = all.filter(({ names, target, block }) => names.includes(name, target && block ? 1 : 0));
    if (found.length > 0) return found;
    const property = new RegExp(String.raw`^ +[^/\n]*\b${name} \{ get`, "m");
    return all.filter(
      (declaration) =>
        isType(declaration) &&
        words.get(component)!.has(declaration.names[0]!) &&
        property.test(declaration.text),
    );
  };
  const own = new Map(
    [...owners].map(([component, { api }]) => [component, api.flatMap((name) => named(component, name))]),
  );
  const owned = new Set([...own.values()].flat());

  /** Adds the types in the signatures, except the main types of other components. */
  const withTypes = (start: readonly Declaration[]) => {
    const found = new Set(start);
    for (const { uses } of found)
      for (const name of uses)
        for (const type of types.get(name) ?? []) if (!owned.has(type)) found.add(type);
    return found;
  };
  const signatures = new Map([...own].map(([component, start]) => [component, withTypes(start)]));
  const parts = new Set([...signatures.values()].flatMap((found) => [...found]));

  return new Map(
    [...own].map(([component, start]) => {
      const { system, examples } = owners.get(component)!;
      const targets = new Set([...system, ...start.flatMap(({ target }) => target ?? [])]);
      const properties = propertiesOf(
        examples,
        new Set([...targets, ...start.filter(isType).flatMap(({ names }) => names)]),
      );
      const added = all.filter((declaration) => {
        const { names, target } = declaration;
        const [name] = names;
        if (parts.has(declaration) || !name) return false;
        if (target && !name.startsWith("Cf") && targets.has(target)) return true;
        if (name === "cf" || !words.get(component)!.has(name)) return false;
        return target ? properties.has(name) : frequency.get(name)! <= SHARED;
      });
      return [component, print([...withTypes([...start, ...added])], tab)];
    }),
  );
}
