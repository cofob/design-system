// @vitest-environment node

import { JSDOM } from "jsdom";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { render as renderSvelte } from "svelte/server";
import { describe, expect, it } from "vitest";

import { renderMarkdown, type MarkdownOptions } from "../src/index.js";
import { Markdown as ReactMarkdown } from "../src/react/index.js";
import { Markdown as SvelteMarkdown } from "../src/svelte/index.js";
import { everything } from "./fixtures.js";

/** Lists elements, sorted attributes, and joined text, without comments. */
function outline(html: string): string[] {
  const { document } = new JSDOM(html).window;
  const lines: string[] = [];
  const visit = (node: Node) => {
    if (node.nodeType === 3) {
      if (lines.at(-1)?.startsWith("text ")) lines[lines.length - 1] += node.textContent;
      else lines.push(`text ${node.textContent}`);
    }
    if (node.nodeType !== 1) return;
    const element = node as HTMLElement;
    const attributes = [...element.attributes]
      .map(({ name, value }) => `${name}=${name === "style" ? element.style.cssText : value}`)
      // React writes boolean data attributes as "true", so the renderer must pass strings.
      .sort();
    lines.push(`<${element.localName} ${attributes.join(" ")}>`);
    element.childNodes.forEach(visit);
    lines.push(`</${element.localName}>`);
  };
  document.body.childNodes.forEach(visit);
  return lines.filter((line) => line !== "text ");
}

const optionSets: Record<string, MarkdownOptions> = {
  defaults: { idPrefix: "" },
  "every option": {
    idPrefix: "p-",
    size: "default",
    breaks: true,
    html: "omit",
    headingOffset: 1,
    headingLinks: true,
    externalLinks: "new-tab",
    linkRel: "nofollow",
    transformLinkUrl: (url) => url.replace("/x", "/y"),
    transformImageUrl: (url) => `/cdn${url}`,
    imageLoading: "eager",
    showLanguage: false,
    highlight: (code) => [
      { value: code, kind: "string", className: "x", style: { "--c": "red", "font-weight": "700" } },
    ],
    labels: { copy: "Kopieren", taskDone: "Erledigt" },
  },
  inline: { idPrefix: "", inline: true },
  "features off": {
    idPrefix: "",
    copyable: false,
    features: { tables: false, taskLists: false, footnotes: false, images: false },
  },
};

describe("server rendering", () => {
  it.each(Object.entries(optionSets))("is the same in HTML, React, and Svelte: %s", (_name, options) => {
    const html = outline(renderMarkdown(everything, options));
    const react = renderToString(createElement(ReactMarkdown, { source: everything, ...options }));
    const { body } = renderSvelte(SvelteMarkdown, { props: { source: everything, ...options } });
    expect(html.length).toBeGreaterThan(20);
    expect(outline(react)).toEqual(html);
    expect(outline(body)).toEqual(html);
  });

  it("keeps the footnotes of two documents apart", () => {
    const source = "a[^1]\n\n[^1]: b";
    const html = renderToString(
      <>
        <ReactMarkdown source={source} />
        <ReactMarkdown source={source} />
      </>,
    );
    const ids = [...html.matchAll(/ id="([^"]+)"/gu)].map(([, id]) => id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });
});
