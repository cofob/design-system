import type {
  Blockquote,
  Code,
  Delete,
  Emphasis,
  Heading,
  Image,
  ImageReference,
  InlineCode,
  Link,
  LinkReference,
  List,
  ListItem,
  Paragraph,
  Root,
  Strong,
  Table,
  TableCell,
  TableRow,
  Text,
  ThematicBreak,
} from "mdast";

/** Markdown text, or a tree from `parseMarkdown()`. */
export type MarkdownSource = string | Root;

/** Syntax that can be turned off. Everything is on by default. */
export interface MarkdownFeatures {
  tables?: boolean | undefined;
  taskLists?: boolean | undefined;
  strikethrough?: boolean | undefined;
  /** Links from bare URLs and email addresses. `<https://…>` always works. */
  autolinks?: boolean | undefined;
  footnotes?: boolean | undefined;
  /** Off: the alternative text replaces the image. */
  images?: boolean | undefined;
}

export interface MarkdownParseOptions {
  features?: MarkdownFeatures | undefined;
  /** `escape` shows HTML in the source as text. `omit` removes tags, and HTML blocks with their text. */
  html?: "escape" | "omit" | undefined;
  /** Reads only inline syntax and renders no block elements. */
  inline?: boolean | undefined;
}

export interface MarkdownCodeToken {
  value: string;
  /** Sets `data-token`: command, option, number, string, variable, operator, or comment. */
  kind?: string | undefined;
  className?: string | undefined;
  /** CSS properties in kebab case, such as `{ color: "var(--cf-color-accent)" }`. */
  style?: Readonly<Record<string, string>> | undefined;
}

/** Splits code into tokens. Return undefined to show the code without highlighting. */
export type MarkdownHighlighter = (
  code: string,
  language: string | undefined,
  meta: string | undefined,
) => readonly MarkdownCodeToken[] | undefined;

/** Changes a URL before the protocol check. Return null to remove the link or the image. */
export type MarkdownUrlTransform = (url: string) => string | null | undefined;

export interface MarkdownLabels {
  copy: string;
  copied: string;
  copyError: string;
  /** Name of a code block. The language comes before it. */
  code: string;
  /** Name of the scroll area of a table. */
  table: string;
  taskDone: string;
  taskOpen: string;
  /** Hidden text after a link that opens in a new tab. */
  newTab: string;
  /** Name of a heading link. The heading text follows it. */
  headingLink: string;
  footnotes: string;
  /** Name of a footnote link. The number follows it. */
  footnote: string;
  /** Name of the link back to the text. The number follows it. */
  footnoteBack: string;
}

export interface MarkdownOptions extends MarkdownParseOptions {
  size?: "narrow" | "default" | "full" | undefined;
  /** Shows single line breaks of the source. */
  breaks?: boolean | undefined;
  /** Number to add to each heading level. Level 6 is the limit. */
  headingOffset?: number | undefined;
  /** Gives each heading an ID from its text. */
  headingIds?: boolean | undefined;
  /** Shows a link to each heading. It also sets the IDs. */
  headingLinks?: boolean | undefined;
  /** Start of all heading and footnote IDs. */
  idPrefix?: string | undefined;
  /** Allowed URL protocols of links. Relative URLs and anchors are always allowed. */
  linkProtocols?: readonly string[] | undefined;
  transformLinkUrl?: MarkdownUrlTransform | undefined;
  /** Where links to other sites open. */
  externalLinks?: "same-tab" | "new-tab" | undefined;
  /** `rel` of links to other sites, such as `nofollow ugc`. */
  linkRel?: string | undefined;
  /** Allowed URL protocols of images. Relative URLs are always allowed. */
  imageProtocols?: readonly string[] | undefined;
  transformImageUrl?: MarkdownUrlTransform | undefined;
  imageLoading?: "lazy" | "eager" | undefined;
  copyable?: boolean | undefined;
  showLanguage?: boolean | undefined;
  highlight?: MarkdownHighlighter | undefined;
  labels?: Partial<MarkdownLabels> | undefined;
}

export type MarkdownHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type MarkdownAlign = "start" | "center" | "end";

/** Props of the components that can replace a node. Containers also receive `children`. */
export interface MarkdownNodeProps {
  text: { value: string; node: Text };
  paragraph: { node: Paragraph };
  heading: { level: MarkdownHeadingLevel; id: string | undefined; text: string; node: Heading };
  emphasis: { node: Emphasis };
  strong: { node: Strong };
  delete: { node: Delete };
  link: {
    href: string;
    title: string | undefined;
    external: boolean;
    target: "_blank" | undefined;
    rel: string | undefined;
    node: Link | LinkReference;
  };
  image: { src: string; alt: string; title: string | undefined; node: Image | ImageReference };
  inlineCode: { value: string; node: InlineCode };
  code: {
    code: string;
    language: string | undefined;
    /** Text after the language in the first line of the fence. */
    meta: string | undefined;
    node: Code;
  };
  blockquote: { node: Blockquote };
  list: { ordered: boolean; start: number | undefined; node: List };
  /** `checked` is undefined if the item is not a task. */
  listItem: { checked: boolean | undefined; node: ListItem };
  table: { node: Table };
  tableRow: { header: boolean; node: TableRow };
  tableCell: { header: boolean; align: MarkdownAlign | undefined; node: TableCell };
  thematicBreak: { node: ThematicBreak };
}

export type MarkdownNodeName = keyof MarkdownNodeProps;
/** Nodes without children. */
export type MarkdownLeafName = "text" | "image" | "inlineCode" | "code" | "thematicBreak";

/** Functions that return HTML. `children` is HTML. Pass all other values through `escapeHtml()`. */
export type MarkdownHtmlComponents = {
  [Name in MarkdownNodeName]?:
    | ((
        props: MarkdownNodeProps[Name] & (Name extends MarkdownLeafName ? unknown : { children: string }),
      ) => string)
    | undefined;
};

export interface MarkdownHtmlOptions extends MarkdownOptions {
  components?: MarkdownHtmlComponents | undefined;
}

export interface MarkdownHeading {
  id: string;
  level: MarkdownHeadingLevel;
  text: string;
}
