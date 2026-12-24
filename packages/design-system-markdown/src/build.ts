import type {
  Definition,
  FootnoteDefinition,
  Heading,
  ListItem,
  Nodes,
  Root,
  RootContent,
  Table,
  TableRow,
} from "mdast";

import { defaultLabels } from "./code-block.js";
import { parseCodeMeta } from "./code-meta.js";
import { parseMarkdown, plainText, walk } from "./parse.js";
import type {
  MarkdownAlign,
  MarkdownHeading,
  MarkdownHeadingLevel,
  MarkdownLabels,
  MarkdownNodeName,
  MarkdownNodeProps,
  MarkdownOptions,
  MarkdownSource,
} from "./types.js";
import { defaultImageProtocols, defaultLinkProtocols, isAllowedUrl, isExternalUrl } from "./url.js";
import { element, type View, type ViewComponent } from "./view.js";

/** Deeper content is shown as text, so that recursive renderers cannot overflow the stack. */
const maximumDepth = 100;
/** Empty cells that a document can add to short table rows. A small source must not make a huge page. */
const maximumAddedCells = 10_000;
const lineBreak = /\r\n|\r|\n/u;

interface Context {
  options: MarkdownOptions;
  labels: MarkdownLabels;
  definitions: ReadonlyMap<string, Definition>;
  headings: ReadonlyMap<Heading, MarkdownHeading>;
  slugs: ReadonlySet<string>;
  footnotes: ReadonlyMap<string, FootnoteDefinition>;
  /** Number of references to each used footnote, in the order of the first reference. */
  footnoteReferences: Map<string, number>;
  footnotePrefix: string;
  /** Shared by all tables of the document. */
  addedCells: { count: number };
  depth: number;
  insideLink: boolean;
}

function component<Name extends MarkdownNodeName>(
  name: Name,
  props: MarkdownNodeProps[Name],
  children: readonly View[],
  view: View,
): ViewComponent {
  return { type: "component", name, props, children, view } as unknown as ViewComponent;
}

function headingLevel(depth: number, offset = 0): MarkdownHeadingLevel {
  const level = Math.trunc(depth + (Number.isFinite(offset) ? offset : 0));
  return Math.min(6, Math.max(1, level)) as MarkdownHeadingLevel;
}

/** The IDs of footnotes. Headings do not use them. */
const footnoteId = /^fn(?:ref)?-\d+(?:-\d+)?$/u;

function slugify(text: string): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\s-]/gu, "")
    .replace(/\s+/gu, "-");
  return footnoteId.test(slug) ? `section-${slug}` : slug || "section";
}

function collectHeadings(root: Root, options: MarkdownOptions) {
  const headings = new Map<Heading, MarkdownHeading>();
  const slugs = new Set<string>();
  /** The next number to try for each text, so that many equal headings stay fast. */
  const counts = new Map<string, number>();
  walk(root, (node) => {
    if (node.type === "footnoteDefinition") return false;
    if (node.type !== "heading") return true;
    const text = plainText(node).replace(/\s+/gu, " ").trim();
    const base = slugify(text);
    let slug = base;
    let count = counts.get(base) ?? 1;
    for (; slugs.has(slug); count += 1) slug = `${base}-${count}`;
    counts.set(base, count);
    slugs.add(slug);
    headings.set(node, {
      id: `${options.idPrefix ?? ""}${slug}`,
      level: headingLevel(node.depth, options.headingOffset),
      text,
    });
    return false;
  });
  return { headings, slugs };
}

function toTree(source: MarkdownSource, options: MarkdownOptions): Root {
  return typeof source === "object" && source ? source : parseMarkdown(source, options);
}

/** Lists the headings with the IDs that the renderer gives them, for example for a table of contents. */
export function getMarkdownHeadings(
  source: MarkdownSource,
  options: MarkdownOptions = {},
): MarkdownHeading[] {
  return [...collectHeadings(toTree(source, options), options).headings.values()];
}

function buildAll(nodes: readonly Nodes[], context: Context): View[] {
  return nodes.flatMap((node) => build(node, context));
}

function buildChildren(node: Nodes, context: Context): View[] {
  if (!("children" in node)) return [];
  if (context.depth >= maximumDepth) return [plainText(node)];
  return buildAll(node.children, { ...context, depth: context.depth + 1 });
}

/** Points a link in the source to the heading, whose ID can have a prefix. */
function resolveFragment(url: string, { options, slugs }: Context): string {
  if (!options.idPrefix || !(options.headingIds || options.headingLinks) || !url.startsWith("#")) return url;
  let slug = url.slice(1);
  try {
    slug = decodeURIComponent(slug);
  } catch {
    // Not percent-encoded.
  }
  return slugs.has(slug) ? `#${options.idPrefix}${slug}` : url;
}

function buildLink(
  node: MarkdownNodeProps["link"]["node"],
  url: string,
  title: string | null | undefined,
  context: Context,
): View[] {
  const { options, labels } = context;
  const children = buildChildren(node, { ...context, insideLink: true });
  const transformed = options.transformLinkUrl ? options.transformLinkUrl(url) : url;
  if (typeof transformed !== "string") return children;
  const href = resolveFragment(transformed, context);
  if (!isAllowedUrl(href, options.linkProtocols ?? defaultLinkProtocols)) return children;

  const external = isExternalUrl(href);
  const newTab = external && options.externalLinks === "new-tab";
  const rel = [newTab ? "noreferrer noopener" : "", external ? options.linkRel : ""]
    .filter(Boolean)
    .join(" ");
  const props: MarkdownNodeProps["link"] = {
    href,
    title: title || undefined,
    external,
    target: newTab ? "_blank" : undefined,
    rel: rel || undefined,
    node,
  };
  const view = element(
    "a",
    {
      class: "cf-link",
      href,
      title: props.title,
      target: props.target,
      rel: props.rel,
      "data-underline": "always",
    },
    newTab
      ? [...children, element("span", { class: "cf-visually-hidden" }, [` (${labels.newTab})`])]
      : children,
  );
  return [component("link", props, children, view)];
}

function buildImage(
  node: MarkdownNodeProps["image"]["node"],
  url: string,
  title: string | null | undefined,
  { options }: Context,
): View[] {
  const alt = node.alt ?? "";
  const fallback = alt ? [alt] : [];
  if (options.features?.images === false) return fallback;
  const src = options.transformImageUrl ? options.transformImageUrl(url) : url;
  if (typeof src !== "string" || !isAllowedUrl(src, options.imageProtocols ?? defaultImageProtocols)) {
    return fallback;
  }
  const props = { src, alt, title: title || undefined, node };
  const view = element("img", {
    class: "cf-markdown__image",
    src,
    alt,
    title: props.title,
    loading: options.imageLoading ?? "lazy",
    decoding: "async",
  });
  return [component("image", props, [], view)];
}

function buildListItem(node: ListItem, loose: boolean, context: Context): View {
  const { labels } = context;
  const inner = { ...context, depth: context.depth + 1 };
  const children: View[] =
    context.depth >= maximumDepth
      ? [plainText(node)]
      : node.children.flatMap((child, index) => {
          if (loose || child.type !== "paragraph") return build(child, inner);
          const content = buildChildren(child, inner);
          // Two tight paragraphs are only possible around a nested block, but keep their words apart.
          return index > 0 ? ["\n", ...content] : content;
        });
  const checked = node.checked ?? undefined;
  if (checked === undefined) {
    return component("listItem", { checked, node }, children, element("li", {}, children));
  }
  const checkbox = element(
    "span",
    { class: "cf-checkbox", "data-state": checked ? "checked" : "unchecked" },
    [
      element("span", {
        class: "cf-checkbox__control",
        role: "img",
        "aria-label": checked ? labels.taskDone : labels.taskOpen,
      }),
    ],
  );
  const view = element("li", { class: "cf-markdown__task" }, [checkbox, element("div", {}, children)]);
  return component("listItem", { checked, node }, children, view);
}

const alignments: Record<string, MarkdownAlign> = { left: "start", center: "center", right: "end" };

function buildTable(node: Table, context: Context): View {
  const width = node.children[0]?.children.length ?? 0;
  const buildRow = (row: TableRow, header: boolean): View => {
    // The header sets the number of cells, as on GitHub.
    const missing = Math.max(0, width - row.children.length);
    const added = Math.min(missing, maximumAddedCells - context.addedCells.count);
    context.addedCells.count += added;
    const cells = Array.from({ length: width - missing + added }, (_, index): View => {
      const cell = row.children[index] ?? { type: "tableCell" as const, children: [] };
      const align = alignments[node.align?.[index] ?? ""];
      const children = buildChildren(cell, context);
      const view = element(
        header ? "th" : "td",
        { scope: header ? "col" : undefined, "data-align": align },
        children,
      );
      return component("tableCell", { header, align, node: cell }, children, view);
    });
    return component("tableRow", { header, node: row }, cells, element("tr", {}, cells));
  };
  const [head, ...body] = node.children;
  const children = [
    ...(head ? [element("thead", {}, [buildRow(head, true)])] : []),
    ...(body.length > 0
      ? [
          element(
            "tbody",
            {},
            body.map((row) => buildRow(row, false)),
          ),
        ]
      : []),
  ];
  const table = element(
    "table",
    {
      class: "cf-table",
      "data-header-tone": "strong",
      "data-striped": "true",
    },
    children,
  );
  const view = element(
    "div",
    { class: "cf-table-container", role: "group", "aria-label": context.labels.table, tabindex: "0" },
    [table],
  );
  return component("table", { node }, children, view);
}

/** Smaller than the default sizes of a Heading, which are for page titles. */
const headingSizes = { 1: "xl", 2: "lg", 3: "md", 4: "sm", 5: "sm", 6: "sm" } as const;

function buildHeading(node: Heading, context: Context): View {
  const { options, labels, headings } = context;
  const children = buildChildren(node, context);
  const heading = headings.get(node);
  const level = heading?.level ?? headingLevel(node.depth, options.headingOffset);
  const text = heading?.text ?? plainText(node);
  const id = options.headingIds || options.headingLinks ? heading?.id : undefined;
  let view = element(
    `h${level}`,
    { class: "cf-heading", "data-size": headingSizes[level], "data-level": String(level), id },
    children,
  );
  if (options.headingLinks && id) {
    view = element("div", { class: "cf-markdown__heading" }, [
      view,
      element(
        "a",
        {
          class: "cf-markdown__heading-link",
          href: `#${encodeURIComponent(id)}`,
          "aria-label": `${labels.headingLink} ${text}`,
        },
        [element("span", { "aria-hidden": "true" }, ["#"])],
      ),
    ]);
  }
  return component("heading", { level, id, text, node }, children, view);
}

function buildFootnoteReference(identifier: string, context: Context): View[] {
  const { footnoteReferences, footnotePrefix, labels } = context;
  if (!context.footnotes.has(identifier)) return [];
  const count = (footnoteReferences.get(identifier) ?? 0) + 1;
  // A link cannot contain a link, and its footnote needs no way back to it.
  if (!context.insideLink || count === 1) footnoteReferences.set(identifier, count);
  const number = [...footnoteReferences.keys()].indexOf(identifier) + 1;
  const suffix = count > 1 ? `-${count}` : "";
  const id = `${footnotePrefix}fnref-${number}${suffix}`;
  if (context.insideLink) return [element("sup", count === 1 ? { id } : {}, [String(number)])];
  const link = element(
    "a",
    {
      class: "cf-link cf-markdown__footnote-link",
      id,
      href: `#${encodeURIComponent(`${footnotePrefix}fn-${number}`)}`,
      "aria-label": `${labels.footnote} ${number}`,
    },
    [String(number)],
  );
  return [element("sup", {}, [link])];
}

function appendToLastParagraph(views: readonly View[], added: readonly View[]): View[] {
  const last = views.at(-1);
  if (typeof last !== "object" || last.type !== "component" || last.name !== "paragraph") {
    return [...views, element("p", {}, added)];
  }
  const children = [...last.children, ...added];
  return [...views.slice(0, -1), component("paragraph", last.props, children, element("p", {}, children))];
}

function buildFootnotes(context: Context): View[] {
  const { footnotes, footnoteReferences, footnotePrefix, labels } = context;
  const contents: View[][] = [];
  // A footnote can refer to further footnotes, which then join the end of the list.
  for (const identifier of footnoteReferences.keys()) {
    const definition = footnotes.get(identifier);
    contents.push(definition ? buildChildren(definition, context) : []);
  }
  if (contents.length === 0) return [];
  const items = [...footnoteReferences.values()].map((count, index) => {
    const number = index + 1;
    const links = Array.from({ length: count }, (_, reference) => {
      const suffix = reference > 0 ? `-${reference + 1}` : "";
      return element(
        "a",
        {
          class: "cf-link cf-markdown__footnote-link",
          href: `#${encodeURIComponent(`${footnotePrefix}fnref-${number}${suffix}`)}`,
          "aria-label": `${labels.footnoteBack} ${number}${suffix}`,
        },
        // The variation selector keeps the arrow from becoming an emoji.
        [element("span", { "aria-hidden": "true" }, ["↩\u{fe0e}"])],
      );
    }).flatMap((link): View[] => [" ", link]);
    return element(
      "li",
      { id: `${footnotePrefix}fn-${number}` },
      appendToLastParagraph(contents[index] ?? [], links),
    );
  });
  return [
    element("div", { class: "cf-markdown__footnotes", role: "group", "aria-label": labels.footnotes }, [
      element("ol", {}, items),
    ]),
  ];
}

function buildCode(node: Extract<Nodes, { type: "code" }>, { options, labels }: Context): View {
  const code = node.value;
  const language = node.lang || undefined;
  const meta = node.meta || undefined;
  let tokens;
  try {
    tokens = options.highlight?.(code, language, meta);
  } catch {
    // Highlighters throw for languages that they do not know. The code stays readable.
  }
  const { copy, copied, copyError, code: name } = labels;
  return component("code", { code, language, meta, node }, [], {
    type: "code",
    model: {
      code,
      language,
      tokens,
      ...parseCodeMeta(meta),
      copyable: options.copyable ?? true,
      showLanguage: options.showLanguage ?? true,
      labels: { copy, copied, copyError, code: name },
    },
  });
}

function buildText(node: Extract<Nodes, { type: "text" }>, { options }: Context): View[] {
  const text = (value: string) => component("text", { value, node }, [], value);
  if (!options.breaks) return [text(node.value)];
  return node.value
    .split(lineBreak)
    .flatMap((line, index) => [...(index > 0 ? [element("br")] : []), ...(line ? [text(line)] : [])]);
}

function build(node: Nodes, context: Context): View[] {
  const { options, definitions } = context;
  switch (node.type) {
    case "text":
      return buildText(node, context);
    case "paragraph": {
      const children = buildChildren(node, context);
      return children.length > 0
        ? [component("paragraph", { node }, children, element("p", {}, children))]
        : [];
    }
    case "heading":
      return [buildHeading(node, context)];
    case "emphasis": {
      const children = buildChildren(node, context);
      return [component("emphasis", { node }, children, element("em", {}, children))];
    }
    case "strong": {
      const children = buildChildren(node, context);
      return [component("strong", { node }, children, element("strong", {}, children))];
    }
    case "delete": {
      const children = buildChildren(node, context);
      return [component("delete", { node }, children, element("del", {}, children))];
    }
    case "link":
      return buildLink(node, node.url, node.title, context);
    case "linkReference": {
      const definition = definitions.get(node.identifier);
      if (!definition) return buildChildren(node, context);
      return buildLink(node, definition.url, definition.title, context);
    }
    case "image":
      return buildImage(node, node.url, node.title, context);
    case "imageReference": {
      const definition = definitions.get(node.identifier);
      if (!definition) return node.alt ? [node.alt] : [];
      return buildImage(node, definition.url, definition.title, context);
    }
    case "inlineCode":
      return [component("inlineCode", { value: node.value, node }, [], element("code", {}, [node.value]))];
    case "code":
      return [buildCode(node, context)];
    case "break":
      return [element("br"), "\n"];
    case "thematicBreak":
      return [component("thematicBreak", { node }, [], element("hr", { class: "cf-separator" }))];
    case "blockquote": {
      const children = buildChildren(node, context);
      return [component("blockquote", { node }, children, element("blockquote", {}, children))];
    }
    case "list": {
      const loose = Boolean(node.spread) || node.children.some((item) => item.spread);
      const children =
        context.depth >= maximumDepth
          ? [plainText(node)]
          : node.children.map((item) => buildListItem(item, loose, { ...context, depth: context.depth + 1 }));
      const ordered = Boolean(node.ordered);
      const start = ordered && typeof node.start === "number" && node.start !== 1 ? node.start : undefined;
      const hasTasks = node.children.some((item) => typeof item.checked === "boolean");
      const view = element(
        ordered ? "ol" : "ul",
        // Safari does not announce lists without markers, unless they have the role.
        { start: start === undefined ? undefined : String(start), role: hasTasks ? "list" : undefined },
        children,
      );
      return [component("list", { ordered, start, node }, children, view)];
    }
    case "listItem":
      return [buildListItem(node, Boolean(node.spread), context)];
    case "table":
      return [buildTable(node, context)];
    case "footnoteReference":
      return buildFootnoteReference(node.identifier, context);
    case "html":
      // The parser makes no HTML nodes in escape mode, but a tree from the caller can contain them.
      return options.html === "omit" ? [] : [node.value];
    case "definition":
    case "footnoteDefinition":
    case "yaml":
      return [];
    default:
      // Nodes of other extensions show their content.
      return buildUnknown(node, context);
  }
}

function buildUnknown(node: Nodes, context: Context): View[] {
  if ("children" in node) return buildChildren(node, context);
  const { value } = node as { value?: unknown };
  return typeof value === "string" ? [value] : [];
}

function defined<Value extends object>(value: Partial<Value> | undefined): Partial<Value> {
  return Object.fromEntries(
    Object.entries(value ?? {}).filter(([, entry]) => entry !== undefined),
  ) as Partial<Value>;
}

/**
 * Turns Markdown into the content of the root element. `instanceId` keeps the footnote IDs of several
 * documents on a page apart when they have no `idPrefix`.
 */
export function buildMarkdown(source: MarkdownSource, options: MarkdownOptions, instanceId = ""): View[] {
  const root = toTree(source, options);
  const definitions = new Map<string, Definition>();
  const footnotes = new Map<string, FootnoteDefinition>();
  walk(root, (node) => {
    // The first definition wins, as in CommonMark.
    if (node.type === "definition" && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node);
    } else if (node.type === "footnoteDefinition" && !footnotes.has(node.identifier)) {
      footnotes.set(node.identifier, node);
    }
  });
  const context: Context = {
    options,
    labels: { ...defaultLabels, ...defined<MarkdownLabels>(options.labels) },
    definitions,
    footnotes,
    ...collectHeadings(root, options),
    footnoteReferences: new Map(),
    footnotePrefix: options.idPrefix ?? instanceId,
    addedCells: { count: 0 },
    depth: 0,
    insideLink: false,
  };
  if (options.inline) return buildInline(root.children, context);
  const content = buildAll(root.children, context);
  return [...content, ...buildFootnotes(context)];
}

/** Joins the paragraphs. The parser makes no other blocks in inline mode. */
function buildInline(nodes: readonly RootContent[], context: Context): View[] {
  return nodes
    .map((node) => (node.type === "paragraph" ? buildChildren(node, context) : build(node, context)))
    .filter((views) => views.length > 0)
    .flatMap((views, index) => (index > 0 ? [" ", ...views] : views));
}

/** Attributes of the root element. */
export function rootAttributes({ size = "narrow", inline = false }: MarkdownOptions): Record<string, string> {
  return inline
    ? { class: "cf-markdown", "data-inline": "true" }
    : { class: "cf-markdown cf-prose", "data-size": size };
}
