import type { Controller, HighlightPart } from "./types.js";

export interface HighlightOptions {
  caseSensitive?: boolean;
}

/** Splits a text at each match of the query. The parts together are the unchanged text. */
export function splitHighlight(
  text: string,
  query: string | undefined,
  { caseSensitive = false }: HighlightOptions = {},
): HighlightPart[] {
  const trimmed = query?.trim();
  if (!trimmed) return text ? [{ value: text, match: false }] : [];
  const escaped = trimmed.replaceAll(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  // The capture group puts each match at an odd index.
  return text
    .split(new RegExp(`(${escaped})`, caseSensitive ? "gu" : "giu"))
    .map((value, index) => ({ value, match: index % 2 === 1 }))
    .filter((part) => part.value);
}

/** Marks the matches of `data-query` in the text of an element, and updates them when the attribute changes. */
export function createHighlightController(root: HTMLElement): Controller {
  const original = Array.from(root.childNodes);
  const text = root.textContent ?? "";

  const render = () => {
    const parts = splitHighlight(text, root.dataset.query, {
      caseSensitive: root.dataset.caseSensitive === "true",
    });
    root.replaceChildren(
      ...parts.map(({ value, match }) => {
        if (!match) return value;
        const mark = root.ownerDocument.createElement("mark");
        mark.textContent = value;
        return mark;
      }),
    );
  };
  const observer = new MutationObserver(render);
  observer.observe(root, { attributeFilter: ["data-query", "data-case-sensitive"] });
  render();

  return {
    destroy() {
      observer.disconnect();
      root.replaceChildren(...original);
    },
  };
}
