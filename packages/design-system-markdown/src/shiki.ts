import { codeBlockView, defaultLabels } from "./code-block.js";
import { parseCodeMeta } from "./code-meta.js";
import type { MarkdownLabels } from "./types.js";
import type { ViewElement } from "./view.js";

/** The parts of the syntax tree of Shiki (hast) that the transformer uses. */
interface HastText {
  type: "text";
  value: string;
}
interface HastElement {
  type: "element";
  tagName: string;
  properties: Record<string, string>;
  children: (HastElement | HastText)[];
}

export interface ShikiTransformerOptions {
  copyable?: boolean | undefined;
  showLanguage?: boolean | undefined;
  labels?: Partial<Pick<MarkdownLabels, "copy" | "copied" | "copyError" | "code">> | undefined;
}

/** A transformer for `transformers` of Shiki and Astro. The type fits `ShikiTransformer`. */
export interface CodeBlockTransformer {
  name: string;
  root(
    this: { source: string; options: { lang?: unknown; meta?: { __raw?: string } | undefined } },
    // Shiki has its own types of the tree, and this package does not depend on them.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    root: any,
  ): void;
}

const isElement = (node: HastElement | HastText | undefined): node is HastElement => node?.type === "element";

const toHast = (view: ViewElement): HastElement => ({
  type: "element",
  tagName: view.tag,
  properties: { ...view.attributes },
  children: view.children.map((child) =>
    typeof child === "string" ? { type: "text", value: child } : toHast(child as ViewElement),
  ),
});

const findElement = (node: HastElement, tagName: string): HastElement | undefined => {
  if (node.tagName === tagName) return node;
  for (const child of node.children) {
    const found = isElement(child) ? findElement(child, tagName) : undefined;
    if (found) return found;
  }
  return undefined;
};

/**
 * Gives code from Shiki the markup of CodeBlock, with the title and the marked lines from the first line of the code
 * block. `initDesignSystem()` starts the copy button.
 */
export function createShikiTransformer(options: ShikiTransformerOptions = {}): CodeBlockTransformer {
  const { copyable = true, showLanguage = true, labels } = options;
  return {
    name: "cf-code-block",
    root(root) {
      const { lang, meta } = this.options;
      const { title, highlightLines = [] } = parseCodeMeta(meta?.__raw);
      const highlighted = new Set(highlightLines);
      const block = toHast(
        codeBlockView({
          code: "",
          language: typeof lang === "string" && lang ? lang : undefined,
          tokens: [],
          title,
          copyable,
          showLanguage,
          labels: { ...defaultLabels, ...labels },
        }),
      );
      const tree = root as HastElement;
      const lines = (tree.children.find(isElement)?.children.find(isElement)?.children ?? []).filter(
        isElement,
      );
      findElement(block, "code")!.children = lines.map((line, index) => ({
        type: "element",
        tagName: "span",
        properties: {
          class: "cf-code-block__line",
          ...(highlighted.has(index + 1) ? { "data-highlighted": "true" } : {}),
        },
        // The line break belongs to the line, so that the lines together are the unchanged text.
        children:
          index < lines.length - 1 ? [...line.children, { type: "text", value: "\n" }] : line.children,
      }));
      tree.children = [block];
    },
  };
}
