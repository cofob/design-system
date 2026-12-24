import type { CodeBlockModel } from "./code-block.js";
import type { MarkdownNodeName, MarkdownNodeProps } from "./types.js";

/** An element with HTML attribute names. All renderers build the same markup from it. */
export interface ViewElement {
  type: "element";
  tag: string;
  attributes: Readonly<Record<string, string>>;
  children: readonly View[];
  style?: Readonly<Record<string, string>>;
  /** The copy button of a code block. */
  copy?: true;
}

/** A Markdown node that `components` can replace. `view` is the default rendering. */
export type ViewComponent = {
  [Name in MarkdownNodeName]: {
    type: "component";
    name: Name;
    props: MarkdownNodeProps[Name];
    children: readonly View[];
    view: View;
  };
}[MarkdownNodeName];

export interface ViewCodeBlock {
  type: "code";
  model: CodeBlockModel;
}

export type View = string | ViewElement | ViewComponent | ViewCodeBlock;

export const voidTags: ReadonlySet<string> = new Set(["br", "hr", "img"]);

/** Creates an element. Attributes with the value undefined are left out. */
export function element(
  tag: string,
  attributes: Readonly<Record<string, string | undefined>> = {},
  children: readonly View[] = [],
  extra: Pick<ViewElement, "style" | "copy"> = {},
): ViewElement {
  const defined: Record<string, string> = {};
  for (const [name, value] of Object.entries(attributes)) if (value !== undefined) defined[name] = value;
  return { type: "element", tag, attributes: defined, children, ...extra };
}

export function serializeStyle(style: Readonly<Record<string, string>>): string {
  return Object.entries(style)
    .map(([name, value]) => `${name}: ${value}`)
    .join("; ");
}
