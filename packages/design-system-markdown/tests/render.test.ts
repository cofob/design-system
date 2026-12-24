import { describe, expect, it, vi } from "vitest";

import {
  escapeHtml,
  getMarkdownHeadings,
  parseMarkdown,
  renderMarkdown,
  type MarkdownHtmlOptions,
} from "../src/index.js";
import { everything } from "./fixtures.js";

function dom(source: string, options?: MarkdownHtmlOptions): HTMLElement {
  const template = document.createElement("div");
  template.innerHTML = renderMarkdown(source, options);
  expect(template.childNodes).toHaveLength(1);
  return template.firstChild as HTMLElement;
}
/** HTML inside the root. */
const content = (source: string, options?: MarkdownHtmlOptions) => dom(source, options).innerHTML;

describe("renderMarkdown", () => {
  it("renders the root with the typography of Prose", () => {
    expect(renderMarkdown("Text")).toBe(
      '<div class="cf-markdown cf-prose" data-size="narrow"><p>Text</p></div>',
    );
    expect(renderMarkdown("Text", { size: "full" })).toContain('data-size="full"');
  });

  it("uses the markup of the design system", () => {
    const root = dom(everything);
    expect(root.querySelector("h1.cf-heading[data-level='1']")).toHaveTextContent("Title one");
    expect(root.querySelector("a.cf-link[href='/x']")).toHaveAttribute("title", "Title");
    expect(root.querySelector("a[href='https://ref.example']")).toHaveTextContent("ref");
    expect(root.querySelector("a[href='http://www.b.example']")).toHaveTextContent("www.b.example");
    expect(root.querySelector("a[href='mailto:me@c.example']")).toHaveTextContent("me@c.example");
    expect(root.querySelector("img[src='/i.png']")).toHaveAttribute("loading", "lazy");
    expect(root.querySelector("img[src='/ref.png']")).toHaveAttribute("alt", "refimg");
    expect(root.querySelector("hr.cf-separator")).not.toBeNull();
    expect(root.querySelector("ol[start='3']")?.children).toHaveLength(2);
    expect(root.querySelectorAll("blockquote")).toHaveLength(2);
    expect(root.querySelector("del")).toHaveTextContent("gone");
    expect(root).toHaveTextContent("<b>html</b>");
  });

  it("renders code blocks as CodeBlock", () => {
    const block = dom("```js title\nconst a = '<b>';\n```").querySelector(".cf-code-block");
    expect(block).toHaveAttribute("data-language", "js");
    expect(block?.querySelector(".cf-code-block__language")).toHaveTextContent("js");
    expect(block?.querySelector("[data-cf-copy-source]")?.textContent).toBe("const a = '<b>';");
    expect(block?.querySelector("button")).toHaveAttribute("aria-label", "Copy js code");
    expect(block?.querySelector("pre")).toHaveAttribute("aria-label", "js code");

    const plain = dom("```js\na\n```", { copyable: false, showLanguage: false });
    expect(plain.querySelector(".cf-code-block__toolbar")).toBeNull();
    expect(plain.querySelector("button")).toBeNull();
  });

  it("gives every table row the width of the header", () => {
    const root = dom("| A | B |\n| :-: | --: |\n| 1 |\n| 1 | 2 | 3 |");
    expect(root.querySelector(".cf-table-container")).toHaveAttribute("tabindex", "0");
    expect([...root.querySelectorAll("tr")].map((row) => row.children.length)).toEqual([2, 2, 2]);
    expect(root.querySelector("th")).toHaveAttribute("scope", "col");
    expect(root.querySelector("td:nth-child(2)")).toHaveAttribute("data-align", "end");
  });

  it("names the state of a task and keeps loose content in its item", () => {
    const root = dom("- [x] done\n- [ ] open\n- none");
    expect(root.querySelector("ul")).toHaveAttribute("role", "list");
    const names = [...root.querySelectorAll("[role=img]")].map((box) => box.getAttribute("aria-label"));
    expect(names).toEqual(["Completed", "Not completed"]);
    expect(root.querySelectorAll("li.cf-markdown__task")).toHaveLength(2);
  });

  it("unwraps the paragraphs of tight lists only", () => {
    expect(content("- a\n- b")).toBe("<ul><li>a</li><li>b</li></ul>");
    expect(content("- a\n\n- b")).toBe("<ul><li><p>a</p></li><li><p>b</p></li></ul>");
  });

  it("shows line breaks if breaks is on", () => {
    expect(content("a\nb")).toBe("<p>a\nb</p>");
    expect(content("a\nb", { breaks: true })).toBe("<p>a<br>b</p>");
  });

  it("numbers footnotes by use, and links both ways", () => {
    const root = dom("B[^b] a[^a] b[^b] x[^missing]\n\n[^a]: A\n[^b]: See[^c]\n[^c]: C\n[^d]: Unused");
    const items = [...root.querySelectorAll(".cf-markdown__footnotes li")];
    expect(items.map((item) => item.id)).toEqual(["fn-1", "fn-2", "fn-3"]);
    expect(items.map((item) => item.textContent?.replace(/\s|↩\ufe0e/gu, ""))).toEqual(["See3", "A", "C"]);
    for (const link of root.querySelectorAll<HTMLAnchorElement>("a[href^='#']")) {
      expect(root.querySelector(`[id="${link.hash.slice(1)}"]`), link.outerHTML).not.toBeNull();
    }
    expect(items[0]?.querySelectorAll("[aria-label^='Back']")).toHaveLength(2);
    expect(dom("a[^1]\n\n[^1]: x", { idPrefix: "post-" }).querySelector("#post-fn-1")).not.toBeNull();
  });

  it("does not nest links", () => {
    const root = dom("[text[^1] www.a.example ![i](/i.png)](/x)\n\n[^1]: note");
    expect(root.querySelector("a a")).toBeNull();
    for (const link of root.querySelectorAll("a[href^='#']")) {
      expect(root.querySelector(link.getAttribute("href") ?? "")).not.toBeNull();
    }
  });

  it("turns features off", () => {
    const off = {
      tables: false,
      taskLists: false,
      strikethrough: false,
      autolinks: false,
      footnotes: false,
      images: false,
    };
    const root = dom("| a |\n| - |\n\n- [x] t\n\n~~s~~ www.a.example a@b.example ![alt](/i.png)[^1]", {
      features: off,
    });
    expect(root.querySelector("table, del, a, img, sup, .cf-checkbox")).toBeNull();
    for (const text of ["| - |", "[x] t", "~~s~~", "www.a.example", "a@b.example", "alt[^1]"]) {
      expect(root).toHaveTextContent(text);
    }
  });

  it("renders no blocks in inline mode", () => {
    expect(
      renderMarkdown("1. **a** `b`\n\n# c\n\n- d ![](/i.png)", { inline: true, features: { images: false } }),
    ).toBe(
      '<span class="cf-markdown" data-inline="true">1. <strong>a</strong> <code>b</code> # c - d </span>',
    );
    const root = dom(everything, { inline: true });
    expect(root.querySelector("p, div, ul, ol, table, pre, blockquote, hr, h1, h2")).toBeNull();
  });

  it("offsets headings up to level 6", () => {
    expect(content("# a\n\n##### b", { headingOffset: 2 })).toMatch(/^<h3 [^>]*>a<\/h3><h6 [^>]*>b<\/h6>$/u);
    expect(content("# a", { headingOffset: Number.NaN })).toMatch(/^<h1 /u);
  });

  it("gives headings unique IDs that match getMarkdownHeadings", () => {
    const source = "# Привет, *мир*!\n\n## A\n\n## A\n\n## A-1\n\n## !!!\n\n> ### In `quote`";
    const options = { headingIds: true, headingOffset: 1, idPrefix: "p-" };
    const headings = getMarkdownHeadings(source, options);
    expect(headings.map(({ id }) => id)).toEqual([
      "p-привет-мир",
      "p-a",
      "p-a-1",
      "p-a-1-1",
      "p-section",
      "p-in-quote",
    ]);
    expect(headings[0]).toEqual({ id: "p-привет-мир", level: 2, text: "Привет, мир!" });
    const rendered = [...dom(source, options).querySelectorAll("h1, h2, h3, h4")];
    expect(rendered.map(({ id }) => id)).toEqual(headings.map(({ id }) => id));
    expect(rendered.map((item) => Number(item.tagName.slice(1)))).toEqual(headings.map(({ level }) => level));
    expect(content("# a")).not.toContain("id=");
  });

  it("links to headings", () => {
    const root = dom("# Мир\n\n[go](#мир) [encoded](#%D0%BC%D0%B8%D1%80) [other](#x)", {
      headingLinks: true,
      idPrefix: "p-",
    });
    const link = root.querySelector(".cf-markdown__heading-link");
    expect(link).toHaveAttribute("aria-label", "Link to Мир");
    expect(decodeURIComponent(link?.getAttribute("href") ?? "")).toBe("#p-мир");
    const hrefs = [...root.querySelectorAll("p a")].map((item) => item.getAttribute("href"));
    expect(hrefs).toEqual(["#p-мир", "#p-мир", "#x"]);
  });

  it("opens other sites in a new tab and sets rel", () => {
    const root = dom("[a](https://a.example) [b](/b) [c](//c.example) [d](mailto:d@d.example)", {
      externalLinks: "new-tab",
      linkRel: "nofollow ugc",
    });
    const links = [...root.querySelectorAll("a")];
    expect(links.map((link) => link.target)).toEqual(["_blank", "", "_blank", ""]);
    expect(links[0]).toHaveAttribute("rel", "noreferrer noopener nofollow ugc");
    expect(links[0]).toHaveTextContent("a (opens in a new tab)");
    expect(links[1]).not.toHaveAttribute("rel");
    expect(dom("<https://a.example>", { linkRel: "nofollow" }).querySelector("a")?.rel).toBe("nofollow");
  });

  it("transforms URLs before the protocol check", () => {
    const options = {
      transformLinkUrl: (url: string) =>
        url.startsWith("wiki:") ? `/wiki/${url.slice(5)}` : url === "bad" ? "javascript:alert(1)" : null,
      transformImageUrl: (url: string) => (url === "/no.png" ? null : `https://cdn.example${url}`),
      imageLoading: "eager",
    } as const;
    const root = dom("[a](wiki:Page) [b](bad) [c](/c) ![d](/d.png) ![e](/no.png)", options);
    expect([...root.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual(["/wiki/Page"]);
    expect([...root.querySelectorAll("img")].map((image) => image.src)).toEqual([
      "https://cdn.example/d.png",
    ]);
    expect(root.querySelector("img")?.getAttribute("loading")).toBe("eager");
    expect(root).toHaveTextContent("a b c e");
  });

  it("highlights code with tokens and survives a highlighter that throws", () => {
    const highlight = vi.fn((code: string, language?: string) => {
      if (language === "nope") throw new Error("Unknown language");
      return [
        { value: code.slice(0, 1), kind: "command" },
        { value: code.slice(1), className: "x", style: { "--c": "red", "font-weight": "700" } },
      ];
    });
    const root = dom('```js a=1\na<b\n```\n\n```nope\n"x"\n```', { highlight });
    expect(highlight).toHaveBeenCalledWith("a<b", "js", "a=1");
    const [first, second] = root.querySelectorAll("[data-cf-copy-source]");
    expect(first?.innerHTML).toBe(
      '<span class="cf-syntax-token" data-token="command">a</span><span class="x" style="--c: red; font-weight: 700">&lt;b</span>',
    );
    expect(second?.innerHTML).toBe('"x"');
  });

  it("replaces nodes with custom components", () => {
    const html = content("# *T*\n\n[a **b**](/x?a=1&b=2)\n\n- [x] t\n\n```js\n1<2\n```\n\n@me", {
      components: {
        heading: ({ level, text, children }) =>
          `<h${level} title="${escapeHtml(text)}">${children}</h${level}>`,
        link: ({ href, children }) => `<a href="${escapeHtml(href)}">${children}</a>`,
        listItem: ({ checked, children }) => `<li>${checked ? "yes" : "no"} ${children}</li>`,
        code: ({ code, language }) => `<pre class="${language}">${escapeHtml(code)}</pre>`,
        strong: ({ children }) => `<b>${children}</b>`,
        text: ({ value }) => escapeHtml(value.replace("@me", "@you")),
      },
    });
    expect(html).toBe(
      '<h1 title="T"><em>T</em></h1><p><a href="/x?a=1&amp;b=2">a <b>b</b></a></p>' +
        '<ul role="list"><li>yes t</li></ul><pre class="js">1&lt;2</pre><p>@you</p>',
    );
  });

  it("translates labels and ignores undefined ones", () => {
    const root = dom("```js\na\n```\n\n- [x] a", {
      labels: { copy: "Kopieren", copied: "Kopiert", taskDone: "Erledigt", code: undefined },
    } as unknown as MarkdownHtmlOptions);
    const button = root.querySelector("button");
    expect(button).toHaveAttribute("aria-label", "Kopieren");
    expect(button).toHaveAttribute("data-copied-aria-label", "Kopiert");
    expect(button).toHaveAttribute("data-copied-message", "Kopiert");
    expect(root.querySelector("[role=img]")).toHaveAttribute("aria-label", "Erledigt");
    expect(root.querySelector("pre")).toHaveAttribute("aria-label", "js code");
  });

  it("limits the empty cells that short rows of a table get", () => {
    expect(content("| a | b |\n| - | - |\n| c |")).toContain("<td>c</td><td></td>");
    const columns = 2_000;
    const table = `${"a|".repeat(columns)}\n${"-|".repeat(columns)}\n${"a\n".repeat(2_000)}`;
    const cells = (source: string) => renderMarkdown(source).match(/<td/gu)?.length ?? 0;
    expect(cells(table)).toBe(2_000 + 10_000);
    // The limit is for the document, not for each table.
    expect(cells(`${table}\n${table}`)).toBe(4_000 + 10_000);
  });

  it("numbers equal headings", () => {
    const ids = (source: string) => getMarkdownHeadings(source).map(({ id }) => id);
    expect(ids("# a\n# a-1\n# a\n# a\n# A")).toEqual(["a", "a-1", "a-2", "a-3", "a-4"]);
    const many = ids("#\n".repeat(20_000));
    expect(new Set(many).size).toBe(20_000);
    expect(many.at(-1)).toBe("section-19999");
  });

  it("does not give a heading the ID of a footnote", () => {
    const root = dom("# fn 1\n\n# fnref-1\n\na[^1]\n\n[^1]: b", { headingIds: true });
    const ids = Array.from(root.querySelectorAll("[id]"), ({ id }) => id);
    expect(ids).toEqual(["section-fn-1", "section-fnref-1", "fnref-1", "fn-1"]);
  });

  it("removes tags and complete HTML blocks in omit mode", () => {
    expect(content("a <b>b</b>\n\n<div>c</div>\n\nd", { html: "omit" })).toBe("<p>a b</p><p>d</p>");
  });

  it("accepts a parsed tree", () => {
    const tree = parseMarkdown("# A\n\nText");
    tree.children.push({ type: "html", value: "<script>alert(1)</script>" });
    tree.children.push({ type: "custom", value: "x" } as never);
    expect(renderMarkdown(tree)).toContain("&lt;script&gt;alert(1)&lt;/script&gt;x");
    expect(renderMarkdown(tree, { html: "omit" })).not.toContain("script");
    expect(getMarkdownHeadings(tree)).toEqual([{ id: "a", level: 1, text: "A" }]);
  });
});
