import type { Snippet } from "svelte";

import type { MarkdownLeafName, MarkdownNodeName, MarkdownNodeProps } from "../index.js";

/** Snippets that replace the rendering of a node. */
export type MarkdownComponents = {
  [Name in MarkdownNodeName]?:
    | Snippet<[MarkdownNodeProps[Name] & (Name extends MarkdownLeafName ? unknown : { children: Snippet })]>
    | undefined;
};
