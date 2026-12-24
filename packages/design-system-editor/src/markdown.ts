import MarkdownIt, {
  type MarkdownIt as Tokenizer,
  type StateBlock,
  type StateCore,
  type StateInline,
  type Token,
} from "markdown-it";
import { MarkdownParser, MarkdownSerializer, type MarkdownSerializerState } from "prosemirror-markdown";
import {
  DOMSerializer,
  Schema,
  type Attrs,
  type DOMOutputSpec,
  type Mark,
  type MarkSpec,
  type Node as ProseMirrorNode,
  type NodeSpec,
} from "prosemirror-model";

import { RICH_TEXT_FORMATS, type RichTextFormat, type RichTextHeadingLevel } from "./types.js";
import { encodeUrl, isSafeImageUrl, isSafeLinkUrl } from "./url.js";

export interface MarkdownCodecOptions {
  formats?: readonly RichTextFormat[];
  headingLevels?: readonly RichTextHeadingLevel[];
  linkProtocols?: readonly string[];
}

export interface MarkdownCodec {
  readonly schema: Schema;
  readonly formats: ReadonlySet<RichTextFormat>;
  readonly headingLevels: readonly RichTextHeadingLevel[];
  readonly linkProtocols: readonly string[] | undefined;
  /** Reads Markdown. With `keepLines`, each line break in the source is a line break in the text. */
  parse(markdown: string, options?: { keepLines?: boolean }): ProseMirrorNode;
  serialize(document: ProseMirrorNode): string;
  toHTML(document: ProseMirrorNode, ownerDocument: Document): string;
}

type Alignment = "left" | "center" | "right" | null;

export function resolveFormats(formats: readonly RichTextFormat[] = RICH_TEXT_FORMATS): Set<RichTextFormat> {
  return new Set(RICH_TEXT_FORMATS.filter((format) => formats.includes(format)));
}

export function resolveHeadingLevels(
  levels: readonly RichTextHeadingLevel[] = [1, 2, 3],
): RichTextHeadingLevel[] {
  return [...new Set(levels)].sort((left, right) => left - right);
}

function nearestLevel(levels: readonly RichTextHeadingLevel[], level: number): RichTextHeadingLevel {
  return levels.find((allowed) => allowed >= level) ?? levels.at(-1) ?? 1;
}

function alignmentOf(style: string | null): Alignment {
  const value = /text-align:\s*(left|center|right)/u.exec(style ?? "")?.[1];
  return (value as Alignment | undefined) ?? null;
}

function createSchema(
  formats: ReadonlySet<RichTextFormat>,
  levels: readonly RichTextHeadingLevel[],
  linkProtocols: readonly string[] | undefined,
  isDefinition: (source: string) => boolean,
): Schema {
  const plainLists = formats.has("bullet-list") || formats.has("ordered-list");
  const tasks = formats.has("task-list");
  const listAttributes = { tight: { default: true, validate: "boolean" } };
  const cellAttributes = {
    align: { default: null, validate: "string|null" },
    // prosemirror-tables reads these. Markdown has no merged cells, so they do not change.
    colspan: { default: 1, validate: "number" },
    rowspan: { default: 1, validate: "number" },
    colwidth: { default: null },
  };
  const cell = (tag: "td" | "th", role: "cell" | "header_cell"): NodeSpec => ({
    content: "inline*",
    attrs: cellAttributes,
    tableRole: role,
    isolating: true,
    parseDOM: [{ tag, getAttrs: (dom) => ({ align: alignmentOf(dom.getAttribute("style")) }) }],
    toDOM: (node) => [tag, node.attrs.align ? { style: `text-align: ${node.attrs.align as string}` } : {}, 0],
  });

  const nodes: Record<string, NodeSpec> = {
    doc: { content: "block+" },
    paragraph: { content: "inline*", group: "block", parseDOM: [{ tag: "p" }], toDOM: () => ["p", 0] },
  };
  if (formats.has("quote")) {
    nodes.blockquote = {
      content: "block+",
      group: "block",
      defining: true,
      parseDOM: [{ tag: "blockquote" }],
      toDOM: () => ["blockquote", 0],
    };
  }
  if (formats.has("separator")) {
    nodes.horizontal_rule = { group: "block", parseDOM: [{ tag: "hr" }], toDOM: () => ["hr"] };
  }
  if (formats.has("heading") && levels.length > 0) {
    nodes.heading = {
      attrs: { level: { default: levels[0], validate: "number" } },
      content: "inline*",
      group: "block",
      defining: true,
      parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({
        tag: `h${level}`,
        attrs: { level: nearestLevel(levels, level) },
      })),
      toDOM: (node) => [`h${node.attrs.level as number}`, 0],
    };
  }
  if (formats.has("code-block")) {
    nodes.code_block = {
      attrs: { language: { default: "", validate: "string" } },
      content: "text*",
      marks: "",
      group: "block",
      code: true,
      defining: true,
      parseDOM: [
        {
          tag: "pre",
          preserveWhitespace: "full",
          getAttrs: (dom) => ({
            language:
              /(?:^|\s)language-(\S+)/u.exec(
                `${dom.className} ${dom.querySelector("code")?.className ?? ""}`,
              )?.[1] ?? "",
          }),
        },
      ],
      toDOM: (node) => [
        "pre",
        ["code", node.attrs.language ? { class: `language-${node.attrs.language as string}` } : {}, 0],
      ],
    };
  }
  if (plainLists || tasks) {
    if (formats.has("bullet-list") || tasks) {
      nodes.bullet_list = {
        attrs: listAttributes,
        content: "list_item+",
        group: "block",
        parseDOM: [{ tag: "ul" }],
        toDOM: () => ["ul", 0],
      };
    }
    if (formats.has("ordered-list")) {
      nodes.ordered_list = {
        attrs: { ...listAttributes, order: { default: 1, validate: "number" } },
        content: "list_item+",
        group: "block",
        parseDOM: [
          {
            tag: "ol",
            getAttrs: (dom) => {
              const start = Number(dom.getAttribute("start") ?? 1);
              return { order: Number.isInteger(start) && start >= 0 ? start : 1 };
            },
          },
        ],
        toDOM: (node) => ["ol", node.attrs.order === 1 ? {} : { start: node.attrs.order as number }, 0],
      };
    }
    nodes.list_item = {
      // Null is an item without a checkbox.
      attrs: { checked: { default: plainLists ? null : false, validate: "boolean|null" } },
      content: "block+",
      defining: true,
      parseDOM: [
        {
          tag: "li",
          getAttrs: (dom) => {
            const box = tasks
              ? dom.querySelector<HTMLInputElement>(
                  ":scope > input[type=checkbox], :scope > :is(p, label) > input[type=checkbox]:first-child",
                )
              : null;
            return box ? { checked: box.checked || box.hasAttribute("checked") } : null;
          },
        },
      ],
      toDOM: (node): DOMOutputSpec =>
        node.attrs.checked === null
          ? ["li", 0]
          : [
              "li",
              ["input", { type: "checkbox", disabled: "", ...(node.attrs.checked ? { checked: "" } : {}) }],
              ["div", 0],
            ],
    };
  }
  if (formats.has("table")) {
    nodes.table = {
      content: "table_row+",
      group: "block",
      tableRole: "table",
      isolating: true,
      parseDOM: [{ tag: "table" }],
      toDOM: () => ["div", { class: "cf-table-container" }, ["table", { class: "cf-table" }, ["tbody", 0]]],
    };
    nodes.table_row = {
      content: "(table_cell | table_header)*",
      tableRole: "row",
      parseDOM: [{ tag: "tr" }],
      toDOM: () => ["tr", 0],
    };
    nodes.table_cell = cell("td", "cell");
    nodes.table_header = cell("th", "header_cell");
  }
  // The editor shows the source of footnotes, comments, and unused link definitions, and writes it back unchanged.
  nodes.definition = {
    attrs: { source: { validate: "string" } },
    group: "block",
    atom: true,
    leafText: (node) => node.attrs.source as string,
    parseDOM: [
      {
        tag: "div[data-cf-definition]",
        getAttrs: (dom) => {
          const source = dom.textContent;
          return isDefinition(source) ? { source } : false;
        },
      },
    ],
    toDOM: (node) => [
      "div",
      { class: "cf-rich-text-editor__definition", "data-cf-definition": "" },
      node.attrs.source as string,
    ],
  };
  nodes.footnote_reference = {
    attrs: { label: { validate: "string" } },
    inline: true,
    group: "inline",
    atom: true,
    leafText: (node) => `[^${node.attrs.label as string}]`,
    parseDOM: [
      {
        tag: "sup[data-cf-footnote]",
        getAttrs: (dom) => {
          const label = footnoteLabel(dom.textContent, 0);
          return label !== null && dom.textContent === `[^${label}]` ? { label } : false;
        },
      },
    ],
    toDOM: (node) => ["sup", { "data-cf-footnote": "" }, `[^${node.attrs.label as string}]`],
  };
  nodes.text = { group: "inline" };
  if (formats.has("image")) {
    nodes.image = {
      attrs: {
        src: { validate: "string" },
        alt: { default: "", validate: "string" },
        title: { default: "", validate: "string" },
      },
      inline: true,
      group: "inline",
      draggable: true,
      parseDOM: [
        {
          tag: "img[src]",
          getAttrs: (dom) => {
            const src = dom.getAttribute("src") ?? "";
            if (!isSafeImageUrl(src)) return false;
            return {
              src: encodeUrl(src),
              alt: dom.getAttribute("alt") ?? "",
              title: dom.getAttribute("title") ?? "",
            };
          },
        },
      ],
      toDOM: (node) => [
        "img",
        {
          src: node.attrs.src as string,
          alt: node.attrs.alt as string,
          ...(node.attrs.title ? { title: node.attrs.title as string } : {}),
        },
      ],
    };
  }
  nodes.hard_break = {
    inline: true,
    group: "inline",
    selectable: false,
    linebreakReplacement: true,
    parseDOM: [{ tag: "br" }],
    toDOM: () => ["br"],
  };

  // The order is the nesting order: a link is outside, code is inside.
  const marks: Record<string, MarkSpec> = {};
  if (formats.has("link")) {
    marks.link = {
      attrs: { href: { validate: "string" }, title: { default: "", validate: "string" } },
      inclusive: false,
      parseDOM: [
        {
          tag: "a[href]",
          getAttrs: (dom) => {
            const href = dom.getAttribute("href") ?? "";
            return isSafeLinkUrl(href, linkProtocols)
              ? { href: encodeUrl(href), title: dom.getAttribute("title") ?? "" }
              : false;
          },
        },
      ],
      toDOM: (mark) => [
        "a",
        {
          href: mark.attrs.href as string,
          ...(mark.attrs.title ? { title: mark.attrs.title as string } : {}),
        },
        0,
      ],
    };
  }
  if (formats.has("bold")) {
    marks.strong = {
      parseDOM: [
        { tag: "strong" },
        // Google Docs puts the whole document in <b style="font-weight: normal">.
        { tag: "b", getAttrs: (dom) => (dom.style.fontWeight === "normal" ? false : null) },
        {
          style: "font-weight",
          getAttrs: (value) => (/^(?:bold(?:er)?|[6-9]\d\d)$/u.test(value) ? null : false),
        },
      ],
      toDOM: () => ["strong", 0],
    };
  }
  if (formats.has("italic")) {
    marks.em = {
      parseDOM: [{ tag: "i" }, { tag: "em" }, { style: "font-style=italic" }],
      toDOM: () => ["em", 0],
    };
  }
  if (formats.has("strikethrough")) {
    marks.strikethrough = {
      parseDOM: [
        { tag: "s" },
        { tag: "del" },
        { tag: "strike" },
        { style: "text-decoration=line-through" },
        { style: "text-decoration-line=line-through" },
      ],
      toDOM: () => ["s", 0],
    };
  }
  if (formats.has("code")) {
    marks.code = { code: true, parseDOM: [{ tag: "code" }], toDOM: () => ["code", 0] };
  }
  return new Schema({ nodes, marks });
}

/** Reads the label of `[^label]` at a position. */
function footnoteLabel(text: string, position: number): string | null {
  const pattern = /\[\^((?:[^[\]\\\s]|\\[^\s])+)\]/uy;
  pattern.lastIndex = position;
  return pattern.exec(text)?.[1] ?? null;
}

type FootnoteEnv = { footnotes?: Set<string> };

/** Reads the definition of a footnote as one token with its source. The rules are those of GitHub. */
function footnoteDefinition(state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean {
  if (state.sCount[startLine]! - state.blkIndent >= 4) return false;
  const start = state.bMarks[startLine]! + state.tShift[startLine]!;
  const label = footnoteLabel(state.src, start);
  if (label === null || state.src[start + label.length + 3] !== ":") return false;
  if (silent) return true;

  const endsParagraph = (line: number) =>
    state.md.block.ruler.getRules("paragraph").some((rule) => rule(state, line, endLine, true));
  let nextLine = startLine + 1;
  for (let line = nextLine; line < endLine; line += 1) {
    if (state.isEmpty(line)) continue;
    const indented = state.sCount[line]! - state.blkIndent >= 4;
    // A line without indentation continues only the paragraph directly before it.
    if (!indented && (line > nextLine || endsParagraph(line))) break;
    nextLine = line + 1;
  }
  const token = state.push("footnote_definition", "", 0);
  token.content = state.getLines(startLine, nextLine, state.blkIndent, false).trim();
  token.map = [startLine, nextLine];
  const env = state.env as FootnoteEnv;
  (env.footnotes ??= new Set()).add(state.md.utils.normalizeReference(label));
  state.line = nextLine;
  return true;
}

/** Without a definition, `[^label]` is text. */
function footnoteReference(state: StateInline, silent: boolean): boolean {
  const { footnotes } = state.env as FootnoteEnv;
  if (!footnotes) return false;
  const label = footnoteLabel(state.src, state.pos);
  if (label === null || !footnotes.has(state.md.utils.normalizeReference(label))) return false;
  const end = state.pos + label.length + 3;
  if (end > state.posMax) return false;
  if (!silent) state.push("footnote_reference", "", 0).meta = { label };
  state.pos = end;
  return true;
}

/** Keeps the source of link definitions, which markdown-it removes. */
function keepLinkDefinitions(tokenizer: Tokenizer): void {
  const { ruler } = tokenizer.block;
  // The ruler has no method that returns one rule.
  const rules = ruler.getRules("");
  ruler.disable("reference");
  const others = new Set(ruler.getRules(""));
  ruler.enable("reference");
  const reference = rules.find((rule) => !others.has(rule));
  if (!reference) return;
  ruler.at("reference", (state, startLine, endLine, silent) => {
    if (!reference(state, startLine, endLine, silent)) return false;
    const token = state.tokens.at(-1);
    if (!silent && token?.type === "reference_definition") {
      token.content = state.getLines(startLine, state.line, state.blkIndent, false).trim();
    }
    return true;
  });
  tokenizer.core.ruler.disable("strip_references");
}

/** The links with these definitions get their URL, so the definitions are not necessary. */
function usedDefinitions(tokens: readonly Token[]): Set<string> {
  const labels = new Set<string>();
  for (const token of tokens) {
    for (const child of token.children ?? []) {
      const label = (child.meta as { label?: string } | null)?.label;
      if (label !== undefined && (child.type === "link_open" || child.type === "image")) labels.add(label);
    }
  }
  return labels;
}

const markFormats: Record<string, RichTextFormat> = {
  em: "italic",
  s: "strikethrough",
  strong: "bold",
};

/** Rewrites the tokens of markdown-it so that they contain only the nodes and marks of the schema. */
function reduceTokens(
  state: StateCore,
  formats: ReadonlySet<RichTextFormat>,
  linkProtocols?: readonly string[],
): void {
  const create = (type: string, nesting: -1 | 0 | 1, content = ""): Token => {
    const token = new state.Token(type, "", nesting);
    token.content = content;
    return token;
  };

  const reduceInline = (children: readonly Token[]): Token[] => {
    const links: boolean[] = [];
    return children.flatMap((token) => {
      if (token.type === "softbreak" && (state.env as { keepLines?: boolean }).keepLines) {
        return create("hardbreak", 0);
      }
      if (token.type === "link_open") {
        const allowed =
          formats.has("link") && isSafeLinkUrl(String(token.attrGet("href") ?? ""), linkProtocols);
        links.push(allowed);
        return allowed ? token : [];
      }
      if (token.type === "link_close") return links.pop() ? token : [];
      if (token.type === "image") {
        const allowed = formats.has("image") && isSafeImageUrl(String(token.attrGet("src") ?? ""));
        return allowed ? token : create("text", 0, imageText(token));
      }
      if (token.type === "code_inline" && !formats.has("code")) return create("text", 0, token.content);
      const format = markFormats[token.type.replace(/_(?:open|close)$/u, "")];
      return format && !formats.has(format) ? [] : token;
    });
  };

  const input = state.tokens;
  const used = usedDefinitions(input);
  const output: Token[] = [];
  const lists: boolean[] = [];
  const plainText = (content: string) => {
    const inline = create("inline", 0, content);
    inline.children = content
      .replace(/\n$/u, "")
      .split("\n")
      .flatMap((line, index) => [...(index > 0 ? [create("hardbreak", 0)] : []), create("text", 0, line)]);
    output.push(create("paragraph_open", 1), inline, create("paragraph_close", -1));
  };

  for (const [index, token] of input.entries()) {
    const { type } = token;
    if (type === "bullet_list_open" || type === "ordered_list_open") {
      const allowed =
        type === "ordered_list_open"
          ? formats.has("ordered-list")
          : formats.has("bullet-list") || formats.has("task-list");
      lists.push(allowed);
      if (allowed) output.push(token);
    } else if (type === "bullet_list_close" || type === "ordered_list_close") {
      if (lists.pop()) output.push(token);
    } else if (type === "list_item_open") {
      const inline = input[index + 1]?.type === "paragraph_open" ? input[index + 2] : undefined;
      const text = inline?.children?.[0];
      const box = /^\[([ xX])\](?:\s|$)/u.exec(inline?.content ?? "");
      if (text && box && formats.has("task-list")) {
        token.meta = { checked: box[1] !== " " };
        text.content = text.content.slice(box[0].length).trimStart();
      }
      if (lists.at(-1)) output.push(token);
    } else if (type === "list_item_close") {
      if (lists.at(-1)) output.push(token);
    } else if (type === "heading_open" || type === "heading_close") {
      output.push(
        formats.has("heading")
          ? token
          : create(type.replace("heading", "paragraph"), type === "heading_open" ? 1 : -1),
      );
    } else if (type === "blockquote_open" || type === "blockquote_close") {
      if (formats.has("quote")) output.push(token);
    } else if (type === "reference_definition") {
      if (!used.has((token.meta as { label: string }).label)) output.push(token);
    } else if (type === "hr") {
      if (formats.has("separator")) output.push(token);
    } else if (type === "fence" || type === "code_block") {
      if (formats.has("code-block")) output.push(token);
      else plainText(token.content);
    } else if (/^(?:table|thead|tbody|tr|th|td)_(?:open|close)$/u.test(type) && !formats.has("table")) {
      // Each row becomes a paragraph.
      if (type === "tr_open") output.push(create("paragraph_open", 1));
      else if (type === "tr_close") output.push(create("paragraph_close", -1));
      else if (/^t[hd]_open$/u.test(type) && output.at(-1)?.type === "inline") {
        output.at(-1)?.children?.push(create("text", 0, " "));
      }
    } else {
      if (type === "inline" && token.children) token.children = reduceInline(token.children);
      output.push(token);
    }
  }
  state.tokens = output;
}

function imageText(token: Token): string {
  return (token.children ?? []).map((child) => child.content).join("");
}

function createTokenizer(formats: ReadonlySet<RichTextFormat>, linkProtocols?: readonly string[]): Tokenizer {
  const tokenizer = new MarkdownIt("commonmark", { html: false, linkify: formats.has("link") }).enable([
    "strikethrough",
    "table",
    ...(formats.has("link") ? ["linkify"] : []),
  ]);
  // Only text with a protocol becomes a link, so names such as README.md stay text.
  tokenizer.linkify.set({ fuzzyEmail: false, fuzzyLink: false });
  tokenizer.validateLink = (url) => isSafeLinkUrl(url, linkProtocols) || isSafeImageUrl(url);
  keepLinkDefinitions(tokenizer);
  tokenizer.block.ruler.before("reference", "cf_footnote_definition", footnoteDefinition, {
    alt: ["paragraph", "reference", "blockquote", "list"],
  });
  tokenizer.inline.ruler.before("link", "cf_footnote_reference", footnoteReference);
  tokenizer.core.ruler.push("cf_rich_text", (state) => reduceTokens(state, formats, linkProtocols));
  return tokenizer;
}

const definitionTokens = new Set(["reference_definition", "footnote_definition"]);

/** Whether Markdown reads the text as exactly one definition. Pasted HTML can contain any text. */
function isDefinition(tokenizer: Tokenizer, source: string): boolean {
  const [token, ...others] = tokenizer.parse(source, {});
  return Boolean(
    token && others.length === 0 && definitionTokens.has(token.type) && token.content === source,
  );
}

function createParser(
  schema: Schema,
  tokenizer: Tokenizer,
  levels: readonly RichTextHeadingLevel[],
): MarkdownParser {
  const listAttributes = (token: Token, tokens: readonly Token[], index: number): Attrs => {
    const firstChild = tokens
      .slice(index + 1)
      .find((candidate) => !["list_item_open", "list_item_close"].includes(candidate.type));
    return {
      tight: firstChild?.type === "paragraph_open" ? firstChild.hidden : true,
      ...(token.type === "ordered_list_open" ? { order: Number(token.attrGet("start") ?? 1) } : {}),
    };
  };
  const cellAttributes = (token: Token): Attrs => ({
    align: alignmentOf(String(token.attrGet("style") ?? "")),
  });
  const { nodes, marks } = schema;
  const definition = { node: "definition", getAttrs: (token: Token) => ({ source: token.content }) };
  return new MarkdownParser(schema, tokenizer, {
    paragraph: { block: "paragraph" },
    reference_definition: definition,
    footnote_definition: definition,
    footnote_reference: {
      node: "footnote_reference",
      getAttrs: (token: Token) => token.meta as { label: string },
    },
    hardbreak: { node: "hard_break" },
    ...(nodes.blockquote ? { blockquote: { block: "blockquote" } } : {}),
    ...(nodes.horizontal_rule ? { hr: { node: "horizontal_rule" } } : {}),
    ...(nodes.heading
      ? {
          heading: {
            block: "heading",
            getAttrs: (token: Token) => ({ level: nearestLevel(levels, Number(token.tag.slice(1))) }),
          },
        }
      : {}),
    ...(nodes.code_block
      ? {
          code_block: { block: "code_block", noCloseToken: true },
          fence: {
            block: "code_block",
            getAttrs: (token: Token) => ({ language: token.info.trim() }),
            noCloseToken: true,
          },
        }
      : {}),
    ...(nodes.bullet_list ? { bullet_list: { block: "bullet_list", getAttrs: listAttributes } } : {}),
    ...(nodes.ordered_list ? { ordered_list: { block: "ordered_list", getAttrs: listAttributes } } : {}),
    ...(nodes.list_item
      ? {
          list_item: {
            block: "list_item",
            getAttrs: (token: Token) => (token.meta as { checked: boolean } | null) ?? null,
          },
        }
      : {}),
    ...(nodes.table
      ? {
          table: { block: "table" },
          thead: { ignore: true },
          tbody: { ignore: true },
          tr: { block: "table_row" },
          th: { block: "table_header", getAttrs: cellAttributes },
          td: { block: "table_cell", getAttrs: cellAttributes },
        }
      : {}),
    ...(nodes.image
      ? {
          image: {
            node: "image",
            getAttrs: (token: Token) => ({
              src: token.attrGet("src") ?? "",
              alt: imageText(token),
              title: token.attrGet("title") ?? "",
            }),
          },
        }
      : {}),
    ...(marks.em ? { em: { mark: "em" } } : {}),
    ...(marks.strong ? { strong: { mark: "strong" } } : {}),
    ...(marks.strikethrough ? { s: { mark: "strikethrough" } } : {}),
    ...(marks.code ? { code_inline: { mark: "code", noCloseToken: true } } : {}),
    ...(marks.link
      ? {
          link: {
            mark: "link",
            getAttrs: (token: Token) => ({
              href: token.attrGet("href") ?? "",
              title: token.attrGet("title") ?? "",
            }),
          },
        }
      : {}),
  });
}

/** Escapes text that Markdown reads as a block at the start of a line. */
function escapeLineStart(text: string): string {
  return text
    .replace(/^\s+/u, "")
    .replace(/^(?=>|[-+](?:\s|$)|-[-\s]*$|=+\s*$|#{1,6}(?:\s|$)|:?-+:?\s*\|)/u, "\\")
    .replace(/^(\d{1,9})(?=[.)](?:\s|$))/u, "$1\\");
}

function destination(url: string, title: string): string {
  const escapedTitle = title.replaceAll(/\s+/gu, " ").replaceAll(/["\\]/gu, "\\$&");
  return `(${encodeUrl(url).replaceAll(/[()]/gu, "\\$&")}${title ? ` "${escapedTitle}"` : ""})`;
}

/** A link whose text is its URL is written as `<URL>`. */
function isAutolink(mark: Mark, parent: ProseMirrorNode, index: number): boolean {
  const node = parent.child(index);
  return (
    !mark.attrs.title &&
    node.marks.length === 1 &&
    node.text === mark.attrs.href &&
    /^[a-z][a-z0-9+.-]+:[^\s<>]*$/iu.test(node.text ?? "") &&
    !(index > 0 && mark.isInSet(parent.child(index - 1).marks)) &&
    !(index + 1 < parent.childCount && mark.isInSet(parent.child(index + 1).marks))
  );
}

/** A URL in a text, without the punctuation after it. */
const urlPattern = /(https?:\/\/[^\s<>]*[^\s<>.,;:!?)])/u;

function longestRun(text: string, character: string): number {
  return Math.max(0, ...(text.match(new RegExp(`${character}+`, "gu")) ?? []).map((run) => run.length));
}

/** Counts the lists of the same type directly before this one. Their markers must alternate. */
function isOddSibling(node: ProseMirrorNode, parent: ProseMirrorNode, index: number): boolean {
  let count = 0;
  for (const sibling of parent.children.slice(0, index).reverse()) {
    if (sibling.type === node.type) count += 1;
    // Empty paragraphs are not written, so they do not separate lists.
    else if (sibling.type.name !== "paragraph" || sibling.childCount > 0) break;
  }
  return count % 2 === 1;
}

/** The index of the first child that is not an empty paragraph. */
function firstContent(node: ProseMirrorNode): number {
  return node.children.findIndex((child) => child.type.name !== "paragraph" || child.childCount > 0);
}

/** Some lists cannot follow a paragraph directly: Markdown reads them as text or as an underline. */
function separateList(
  state: MarkdownSerializerState,
  node: ProseMirrorNode,
  parent: ProseMirrorNode,
  index: number,
): void {
  // Nested markers on one line, such as "- - -", are a separator.
  if (parent.attrs.checked === null && firstContent(parent) === index) {
    state.ensureNewLine();
    return;
  }
  const first = node.firstChild;
  const content = first?.maybeChild(firstContent(first));
  const empty = first?.attrs.checked === null && (!content || content.type.spec.content === "list_item+");
  // The library writes two empty lines between lists of the same type. Different markers separate them here.
  const { closed } = state as unknown as { closed: ProseMirrorNode | null };
  const follows = closed?.type === node.type;
  if (empty || follows || (node.type.name === "ordered_list" && node.attrs.order !== 1)) state.write("");
}

function createSerializer(schema: Schema): MarkdownSerializer {
  let inBlock = true;
  /** Headings and cells have one line, and block markup has no meaning in them. */
  const inline = (content: ProseMirrorNode): string => {
    inBlock = false;
    const text = serializer.serialize(
      schema.node("doc", null, [schema.node("paragraph", null, content.content)]),
    );
    inBlock = true;
    return text.replaceAll(/\s*\\?\n\s*/gu, " ").trim();
  };

  const serializer: MarkdownSerializer = new MarkdownSerializer(
    {
      paragraph(state, node) {
        // Markdown has no empty paragraphs.
        if (node.childCount === 0) return;
        state.renderInline(node);
        state.closeBlock(node);
      },
      blockquote(state, node) {
        state.wrapBlock("> ", null, node, () => state.renderContent(node));
      },
      definition(state, node) {
        state.text(node.attrs.source as string, false);
        state.closeBlock(node);
      },
      footnote_reference(state, node) {
        state.text(`[^${node.attrs.label as string}]`, false);
      },
      horizontal_rule(state, node, parent) {
        // After the marker of a list item, dashes would belong to the marker.
        state.write(parent.type.name === "list_item" ? "___" : "---");
        state.closeBlock(node);
      },
      heading(state, node) {
        // Hashes at the end of a heading are part of its markup.
        const text = inline(node).replace(/(^|\s)(#+)$/u, "$1\\$2");
        state.write(`${"#".repeat(node.attrs.level as number)} ${text}`);
        state.closeBlock(node);
      },
      code_block(state, node) {
        const text = node.textContent;
        const fence = "`".repeat(Math.max(3, longestRun(text, "`") + 1));
        state.write(`${fence}${(node.attrs.language as string).replaceAll(/[`\n]/gu, "")}\n`);
        if (text) {
          state.text(text, false);
          state.write("\n");
        }
        state.write(fence);
        state.closeBlock(node);
      },
      bullet_list(state, node, parent, index) {
        separateList(state, node, parent, index);
        const marker = isOddSibling(node, parent, index) ? "* " : "- ";
        state.renderList(node, "  ", () => marker);
      },
      ordered_list(state, node, parent, index) {
        separateList(state, node, parent, index);
        const start = node.attrs.order as number;
        const width = String(start + node.childCount - 1).length;
        const marker = isOddSibling(node, parent, index) ? ")" : ".";
        state.renderList(node, " ".repeat(width + 2), (item) => `${start + item}${marker} `);
      },
      list_item(state, node) {
        if (node.attrs.checked !== null) {
          state.write(node.attrs.checked ? "[x]" : "[ ]");
          // Markdown has a checkbox only before text, so other content starts on the next line.
          if ((node.maybeChild(firstContent(node))?.type.name ?? "paragraph") === "paragraph")
            state.write(" ");
          else state.closeBlock(node);
        }
        state.renderContent(node);
      },
      table(state, node) {
        const columns = Math.max(1, ...node.children.map((row) => row.childCount));
        const writeRow = (cells: readonly string[]) => {
          state.ensureNewLine();
          state.write(`| ${Array.from({ length: columns }, (_, index) => cells[index] ?? "").join(" | ")} |`);
        };
        state.write("");
        for (const [index, row] of node.children.entries()) {
          const cells = row.children.map((cell) => inline(cell).replaceAll("|", "\\|"));
          if (index === 0) {
            state.write(
              `| ${Array.from({ length: columns }, (_, column) => cells[column] ?? "").join(" | ")} |`,
            );
            const rule = { left: ":---", center: ":---:", right: "---:" };
            writeRow(
              Array.from(
                { length: columns },
                (_, column) => rule[row.maybeChild(column)?.attrs.align as keyof typeof rule] ?? "---",
              ),
            );
          } else writeRow(cells);
        }
        state.closeBlock(node);
      },
      image(state, node) {
        const { src, alt, title } = node.attrs as { src: string; alt: string; title: string };
        state.write(`![${state.esc(alt.replaceAll(/\s+/gu, " "))}]${destination(src, title)}`);
      },
      hard_break(state, node, parent, index) {
        for (let next = index + 1; next < parent.childCount; next += 1) {
          if (parent.child(next).type !== node.type) {
            state.write("\\\n");
            return;
          }
        }
      },
      text(state, node, parent, index) {
        const link = node.marks.find((mark) => mark.type.name === "link");
        if (link && isAutolink(link, parent, index)) {
          state.text(node.text ?? "", false);
          return;
        }
        const escape = (value: string) =>
          state
            .esc(value)
            .replaceAll(/\s*\n\s*/gu, " ")
            // Only an underscore between letters or digits is not markup. The library has another rule, which breaks "___".
            .replaceAll(/(?<=\w)_/gu, "\\_")
            .replaceAll(/(?<=[\p{L}\p{N}])\\_(?=[\p{L}\p{N}])/gu, "_");
        const text = (node.text ?? "")
          .split(link ? /(?!)/u : urlPattern)
          .map((part, position) => {
            const escaped = escape(part);
            // Markdown readers make a link from a URL in the text, and escapes would become a part of it.
            return position % 2 === 1 && escaped !== part ? `<${part}>` : escaped;
          })
          .join("");
        const previous = parent.maybeChild(index - 1)?.type.name;
        const startsLine = inBlock && (index === 0 || previous === "hard_break");
        // After a footnote, a colon would start a definition.
        if (previous === "footnote_reference" && text.startsWith(":")) state.text(`\\${text}`, false);
        else state.text(startsLine && node.marks.length === 0 ? escapeLineStart(text) : text, false);
      },
    },
    {
      link: {
        open: (_state, mark, parent, index) => (isAutolink(mark, parent, index) ? "<" : "["),
        // The closing marker gets the index after the last node of the link.
        close: (_state, mark, parent, index) =>
          isAutolink(mark, parent, index - 1)
            ? ">"
            : `]${destination(mark.attrs.href as string, mark.attrs.title as string)}`,
        mixable: true,
      },
      strong: { open: "**", close: "**", mixable: true, expelEnclosingWhitespace: true },
      em: { open: "*", close: "*", mixable: true, expelEnclosingWhitespace: true },
      strikethrough: { open: "~~", close: "~~", mixable: true, expelEnclosingWhitespace: true },
      code: {
        open: (_state, _mark, parent, index) => codeFence(parent.child(index).text ?? "").open,
        close: (_state, _mark, parent, index) => codeFence(parent.child(index - 1).text ?? "").close,
        escape: false,
      },
    },
    // HTML tags and entities in the text must stay text in every Markdown renderer.
    { escapeExtraCharacters: /<(?=[a-z/!?])|&(?=#?\w+;)/giu },
  );
  return serializer;
}

function codeFence(text: string): { open: string; close: string } {
  const ticks = "`".repeat(longestRun(text, "`") + 1);
  const space = /^`|`$|^\s.*\S.*\s$/u.test(text) ? " " : "";
  return { open: ticks + space, close: space + ticks };
}

/** Reads and writes Markdown for a set of formats. It needs no browser. */
export function createMarkdownCodec(options: MarkdownCodecOptions = {}): MarkdownCodec {
  const formats = resolveFormats(options.formats);
  const levels = resolveHeadingLevels(options.headingLevels);
  if (levels.length === 0) formats.delete("heading");
  const { linkProtocols } = options;
  const tokenizer = createTokenizer(formats, linkProtocols);
  const schema = createSchema(formats, levels, linkProtocols, (source) => isDefinition(tokenizer, source));
  const parser = createParser(schema, tokenizer, levels);
  const serializer = createSerializer(schema);
  return {
    schema,
    formats,
    headingLevels: levels,
    linkProtocols,
    parse: (markdown, { keepLines = false } = {}) => parser.parse(markdown, { keepLines }),
    serialize: (document) => serializer.serialize(document).trimEnd(),
    toHTML(document, ownerDocument) {
      const container = ownerDocument.createElement("div");
      DOMSerializer.fromSchema(schema).serializeFragment(
        document.content,
        { document: ownerDocument },
        container,
      );
      // Markdown shows footnotes, but not comments and link definitions.
      for (const definition of container.querySelectorAll("[data-cf-definition]")) {
        if (!definition.textContent.startsWith("[^")) definition.remove();
      }
      return container.innerHTML;
    },
  };
}
