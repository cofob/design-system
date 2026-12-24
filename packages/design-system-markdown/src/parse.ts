import type { Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

import type { MarkdownFeatures, MarkdownParseOptions } from "./types.js";

const featureConstructs: Record<Exclude<keyof MarkdownFeatures, "images">, readonly string[]> = {
  tables: ["table"],
  taskLists: ["tasklistCheck"],
  strikethrough: ["strikethrough"],
  autolinks: ["wwwAutolink", "protocolAutolink", "emailAutolink"],
  footnotes: ["gfmFootnoteDefinition", "gfmFootnoteCall", "gfmPotentialFootnoteCall"],
};
const htmlConstructs = ["htmlFlow", "htmlText"];
const blockConstructs = [
  "blockQuote",
  "codeFenced",
  "codeIndented",
  "headingAtx",
  "htmlFlow",
  "list",
  "setextUnderline",
  "thematicBreak",
  ...featureConstructs.tables,
  ...featureConstructs.footnotes,
];

/** Parses CommonMark with the GitHub extensions. It never throws: text that cannot be parsed stays text. */
export function parseMarkdown(source: string, options: MarkdownParseOptions = {}): Root {
  const { features = {}, html = "escape", inline = false } = options;
  const text = typeof source === "string" ? source : String(source ?? "");
  const disabled = new Set<string>();
  for (const [feature, constructs] of Object.entries(featureConstructs)) {
    if (features[feature as keyof MarkdownFeatures] === false) {
      for (const name of constructs) disabled.add(name);
    }
  }
  if (html === "escape") for (const name of htmlConstructs) disabled.add(name);
  if (inline) for (const name of blockConstructs) disabled.add(name);

  // The autolink extension also finds addresses in the finished tree, with a transform.
  const mdastExtensions = gfmFromMarkdown().filter(
    (extension) => features.autolinks !== false || !("transforms" in extension),
  );
  try {
    return fromMarkdown(text, {
      extensions: [gfm(), { disable: { null: [...disabled] } }],
      mdastExtensions,
    });
  } catch {
    // Thousands of nested markers overflow the stack of the parser.
    return {
      type: "root",
      children: [{ type: "paragraph", children: [{ type: "text", value: text }] }],
    };
  }
}

/** Visits a tree in document order without recursion. Return false to skip the children. */
export function walk(root: Nodes, visit: (node: Nodes) => boolean | void): void {
  const stack: Nodes[] = [root];
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (visit(node) === false || !("children" in node)) continue;
    for (let index = node.children.length - 1; index >= 0; index -= 1) {
      const child = node.children[index];
      if (child) stack.push(child);
    }
  }
}

/** Returns the visible text of a node. */
export function plainText(root: Nodes): string {
  let text = "";
  walk(root, (node) => {
    if (node.type === "image" || node.type === "imageReference") text += node.alt ?? "";
    else if (node.type === "break") text += " ";
    else if (node.type === "text" || node.type === "inlineCode" || node.type === "code") text += node.value;
  });
  return text;
}
