import { describe, expect, it } from "vitest";

import { createMarkdownCodec } from "../src/markdown.js";
import { completeLinkUrl } from "../src/url.js";

const codec = createMarkdownCodec({ headingLevels: [1, 2, 3, 4, 5, 6] });
const roundTrip = (markdown: string) => codec.serialize(codec.parse(markdown));

const { schema } = codec;
const p = (...content: (string | ReturnType<typeof schema.text>)[]) =>
  schema.node(
    "paragraph",
    null,
    content.map((item) => (typeof item === "string" ? schema.text(item) : item)),
  );
const doc = (...content: ReturnType<typeof p>[]) => schema.node("doc", null, content);

/** Writes the document, and expects that Markdown reads the same document again. */
function expectStable(document: ReturnType<typeof doc>): string {
  const markdown = codec.serialize(document);
  expect(codec.parse(markdown).toJSON(), markdown).toEqual(document.toJSON());
  return markdown;
}

describe("Markdown", () => {
  it.each([
    ["paragraphs", "One\n\nTwo"],
    ["headings", "# A\n\n## B\n\n### C\n\n#### D\n\n##### E\n\n###### F"],
    ["numbered heading", "## 1. Setup"],
    ["bold", "a **b** c"],
    ["italic", "a *b* c"],
    ["strikethrough", "a ~~b~~ c"],
    ["nested marks", "**a *b* ~~c~~**"],
    ["inline code", "a `b * c` d"],
    ["inline code with backticks", "``a`b``"],
    ["bold code", "**`a`**"],
    ["link", "[a](https://example.com/b)"],
    ["link with title", '[a](https://example.com "Title")'],
    ["link with marks", "[a **b** `c`](/d)"],
    ["link with parentheses", "[a](https://example.com/b_\\(c\\))"],
    ["URL link", "<https://example.com/a_b_c>"],
    ["image", '![A cat](/cat.webp "Cat")'],
    ["linked image", "[![A cat](/cat.webp)](/cats)"],
    ["hard break", "a\\\nb"],
    ["bulleted list", "- a\n- b"],
    ["loose list", "- a\n\n- b"],
    ["numbered list", "3. a\n4. b"],
    ["long numbered list", "9. a\n10. b\n    - c"],
    ["nested list", "- a\n  - b\n    1. c\n    2. d\n- e"],
    ["task list", "- [ ] a\n- [x] b\n  - [ ] c"],
    ["mixed task list", "- a\n- [x] b"],
    ["numbered task list", "1. [ ] a\n2. [x] b"],
    ["blocks in a list", "- a\n\n  > b\n\n  ```js\n  c\n  ```"],
    ["quote", "> a\n>\n> > b\n>\n> - c"],
    ["code block", "```ts\nconst a = `b`;\n\n  c\n```"],
    ["code block with a fence", "````md\n```\na\n```\n````"],
    ["empty code block", "```\n```"],
    ["separator", "a\n\n---\n\nb"],
    ["table", "| a | b |\n| --- | --- |\n| c | d |\n|  | **e** |"],
    ["table alignment", "| a | b | c |\n| :--- | :---: | ---: |\n| 1 | 2 | 3 |"],
    ["table with pipes", "| a \\| b | `c \\| d` |\n| --- | --- |\n| [e](/f) | g |"],
    ["table in a list", "- a\n\n  | b |\n  | --- |\n  | c |"],
    ["adjacent lists", "- a\n\n* b\n\n- c"],
    ["escaped characters", "\\*a\\* \\_b\\_ \\[c\\] \\`d\\` \\~e\\~ f\\\\"],
    ["Cyrillic", "**Жирный** и *курсив*"],
    ["footnotes", "a[^1] **b[^Two]**\n\n[^1]: Note *c*\n\n[^Two]: https://example.com"],
    ["footnotes with several blocks", "a[^1]\n\n[^1]: b\nc\n\n    - d\n\n    ```\n    e\n    ```\n\nf"],
    ["footnotes in other blocks", "- a[^1]\n\n  [^1]: b\n      c\n\n> [^2]: d\n\n| [^2] |\n| --- |"],
    ["a colon after a footnote", "[^1]\\: a\n\n[^1]: b"],
    ["comments", "[//]: # (A comment)\n\na\n\n[//]: # (b)"],
    ["unused link definitions", '[Foo]: <https://example.com> "Title"\n\na\n\n[bar]: /b\n  "c"'],
  ])("keeps %s", (_name, markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
  });

  it.each([
    ["setext headings", "A\n===\n\nB\n---", "# A\n\n## B"],
    ["other markers", "* a\n* b\n\n__c__ _d_", "- a\n- b\n\n**c** *d*"],
    ["indented code", "    a", "```\na\n```"],
    ["reference links", "[a][b]\n\n[b]: https://example.com", "[a](https://example.com)"],
    ["reference images", "![a][b]\n\n[b]: /c.png\n[d]: /e", "![a](/c.png)\n\n[d]: /e"],
    ["footnotes without a definition", "a[^1]", "a\\[^1\\]"],
    ["headings that look like tasks", "- # [x] a", "- # \\[x\\] a"],
    ["footnotes directly after a paragraph", "a[^1]\n[^1]: b\n# c", "a[^1]\n\n[^1]: b\n\n# c"],
    ["bare URLs", "See https://example.com now", "See <https://example.com> now"],
    ["soft breaks", "a\nb", "a b"],
    ["two-space breaks", "a  \nb", "a\\\nb"],
    ["uneven tables", "|a|b|\n|-|-|\n|c|", "| a | b |\n| --- | --- |\n| c |  |"],
  ])("normalizes %s", (_name, input, output) => {
    expect(roundTrip(input)).toBe(output);
    expect(roundTrip(output)).toBe(output);
  });

  it.each([
    "# a",
    "#",
    "- a",
    "-",
    "---",
    "+ a",
    "* a",
    "1. a",
    "1) a",
    "> a",
    ">a",
    "```",
    "~~~",
    "===",
    "[ ] a",
    "| a |",
    "<b>a</b>",
    "<!-- a -->",
    "&amp; &#35;",
    "a & b < c",
    "[a](b)",
    "![a](b)",
    "a\\",
    "**a**",
    "snake_case_name",
    "___ a ___ b __c",
    "- - -",
    "2 * 3 * 4",
    "-5 °C",
  ])("keeps the text %j as text", (text) => {
    expectStable(doc(p(text)));
    expectStable(doc(p("a", schema.node("hard_break"), text)));
    expectStable(doc(p(schema.text(text, [schema.mark("strong")]))));
    expectStable(doc(schema.node("heading", { level: 2 }, [schema.text(text)])));
    expectStable(doc(schema.node("blockquote", null, [p(text)])));
    for (const checked of [null, true]) {
      const item = schema.node("list_item", { checked }, [p(text)]);
      expectStable(doc(schema.node("bullet_list", null, [item])));
    }
    expectStable(
      doc(
        schema.node("table", null, [
          schema.node("table_row", null, [schema.node("table_header", null, [schema.text(text)])]),
          schema.node("table_row", null, [schema.node("table_cell", null, [schema.text(text)])]),
        ]),
      ),
    );
  });

  it("keeps lists that begin with another block, or that have an empty item", () => {
    const item = (checked: boolean | null, ...content: ReturnType<typeof p>[]) =>
      schema.node("list_item", { checked }, content);
    const list = (...items: ReturnType<typeof item>[]) => schema.node("bullet_list", null, items);
    expect(codec.serialize(doc(list(item(null, p("a"))), list(item(true, p("b")))))).toBe("- a\n\n* [x] b");
    const rule = schema.node("horizontal_rule");
    const heading = schema.node("heading", { level: 2 }, [schema.text("a")]);
    expectStable(doc(list(item(null, rule))));
    expectStable(doc(list(item(null, list(item(null, list(item(null, p()))))))));
    const structure = (markdown: string) => codec.parse(markdown).toString();
    const nested = doc(list(item(null, p("a"), list(item(null, list(item(null, p("b"))))))));
    expect(structure(codec.serialize(nested))).toBe(nested.toString());
    expect(structure(codec.serialize(doc(list(item(true, heading)))))).toBe(
      'doc(bullet_list(list_item(paragraph, heading("a"))))',
    );
    expect(structure(codec.serialize(doc(list(item(null, p("a"))), p(), list(item(null, p("b"))))))).toBe(
      'doc(bullet_list(list_item(paragraph("a"))), bullet_list(list_item(paragraph("b"))))',
    );
  });

  it("does not turn a paragraph into a heading when an empty nested list follows it", () => {
    const list = (...content: ReturnType<typeof p>[]) =>
      schema.node("bullet_list", null, [schema.node("list_item", null, content)]);
    const markdown = codec.serialize(doc(list(p("a"), list(p()))));
    expect(codec.parse(markdown).toString()).toBe(
      'doc(bullet_list(list_item(paragraph("a"), bullet_list(list_item(paragraph)))))',
    );
  });

  it("does not write escapes into a URL that is not a link yet", () => {
    const write = (text: string) => codec.serialize(doc(p(text)));
    expect(write("a https://b.example/~c_, d_")).toBe("a <https://b.example/~c_>, d\\_");
    expect(write("https://b.example/c_d")).toBe("https://b.example/c_d");
    expect(codec.parse(write("https://b.example/~c")).textContent).toBe("https://b.example/~c");
  });

  it("keeps an image whose alternative text has line breaks", () => {
    const image = schema.node("image", { src: "/a", alt: "b\n\n c]" });
    expect(codec.serialize(doc(p(image as ReturnType<typeof schema.text>)))).toBe("![b c\\]](/a)");
  });

  it("shows footnotes in HTML as text, without comments and link definitions", () => {
    const parsed = codec.parse("a[^1]\n\n[^1]: <b>\n\n[//]: # (c)\n\n[d]: /e");
    expect(codec.toHTML(parsed, document)).toBe(
      '<p>a<sup data-cf-footnote="">[^1]</sup></p><div class="cf-rich-text-editor__definition" data-cf-definition="">[^1]: &lt;b&gt;</div>',
    );
  });

  it("drops empty paragraphs and spaces around marks", () => {
    const strong = schema.mark("strong");
    expect(codec.serialize(doc(p(), p("a"), p(), p("b"), p()))).toBe("a\n\nb");
    expect(codec.serialize(doc(p("a", schema.text(" b ", [strong]), "c")))).toBe("a **b** c");
    expect(codec.serialize(doc(p()))).toBe("");
  });

  it.each([
    ["[a](javascript:alert)", "\\[a\\](javascript:alert)"],
    ["[a](JaVaScRiPt&colon;alert)", "\\[a\\](JaVaScRiPt:alert)"],
    ["![a](data:text/html,b)", "!\\[a\\](data:text/html,b)"],
    ["[a](data:image/png;base64,AA)", "a"],
    ["![a](mailto:b)", "a"],
  ])("rejects the unsafe URL in %j", (input, output) => {
    expect(roundTrip(input)).toBe(output);
  });

  it("allows only the given link protocols", () => {
    const custom = createMarkdownCodec({ linkProtocols: ["https:", "IRC"] });
    const read = (markdown: string) => custom.serialize(custom.parse(markdown));
    expect(read("[a](irc://b/c)")).toBe("[a](irc://b/c)");
    expect(read("[a](/b)")).toBe("[a](/b)");
    expect(read("[a](mailto:b@c.de)")).toBe("\\[a\\](mailto:b@c.de)");
    expect(read("[a](javascript:b)")).toBe("\\[a\\](javascript:b)");
    expect(completeLinkUrl("irc://b/c", custom.linkProtocols)).toBe("irc://b/c");
    expect(completeLinkUrl("b@c.de", custom.linkProtocols)).toBeNull();
    expect(completeLinkUrl("c.de", ["irc"])).toBeNull();
    expect(completeLinkUrl("c.de")).toBe("https://c.de");
  });
});

describe("limited formats", () => {
  const markdown = [
    "# A **b**",
    "- c\n- [x] d\n\n  1. e",
    "> f",
    "```js\ng\nh\n```",
    "| i | j |\n| --- | --- |\n| k | l |",
    "---",
    "![m](/n) [o](/p) `q` ~~r~~ *s*",
  ].join("\n\n");

  it("keeps the text of removed formats", () => {
    const limited = createMarkdownCodec({ formats: ["bold", "link"] });
    expect(Object.keys(limited.schema.marks)).toEqual(["link", "strong"]);
    expect(limited.serialize(limited.parse(markdown))).toBe(
      "A **b**\n\nc\n\n\\[x\\] d\n\ne\n\nf\n\ng\\\nh\n\ni j\n\nk l\n\nm [o](/p) q r s",
    );
  });

  it("supports each format alone", () => {
    for (const format of [
      "heading",
      "bold",
      "bullet-list",
      "ordered-list",
      "task-list",
      "quote",
      "code-block",
      "table",
      "image",
      "separator",
    ] as const) {
      const limited = createMarkdownCodec({ formats: [format] });
      const once = limited.serialize(limited.parse(markdown));
      expect(limited.serialize(limited.parse(once))).toBe(once);
    }
  });

  it("moves headings to the nearest allowed level", () => {
    const limited = createMarkdownCodec({ headingLevels: [2, 3] });
    expect(limited.serialize(limited.parse("# a\n\n### b\n\n##### c"))).toBe("## a\n\n### b\n\n### c");
  });
});
