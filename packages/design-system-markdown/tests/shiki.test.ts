import { codeToHtml } from "shiki";
import { describe, expect, it } from "vitest";
import { createShikiTransformer, parseCodeMeta, renderMarkdown } from "../src/index.js";

const parse = (html: string) => new DOMParser().parseFromString(html, "text/html").body;

describe("parseCodeMeta", () => {
  it.each([
    [`title="src/main.ts" {1,4-6}`, { title: "src/main.ts", highlightLines: [1, 4, 5, 6] }],
    [`{2} title='a "b"'`, { title: 'a "b"', highlightLines: [2] }],
    ["{0, 3-2, 5}", { highlightLines: [5] }],
    [`subtitle="no" title=""`, {}],
    [undefined, {}],
  ])("reads %s", (meta, expected) => {
    expect(parseCodeMeta(meta)).toEqual(expected);
  });

  it("limits a wrong range", () => {
    expect(parseCodeMeta("{1-999999999999}").highlightLines).toHaveLength(10_000);
    expect(parseCodeMeta(`{${"5000-9999,".repeat(1_000)}1}`).highlightLines).toHaveLength(5_001);
    expect(parseCodeMeta("{4-6,1,5-7,1}").highlightLines).toEqual([1, 4, 5, 6, 7]);
  });
});

describe("createShikiTransformer", () => {
  const code = 'const a = 1;\n\nconst b = "<x>";';
  const render = (raw?: string, options = {}) =>
    codeToHtml(code, {
      lang: "ts",
      theme: "github-light",
      ...(raw ? { meta: { __raw: raw } } : {}),
      transformers: [createShikiTransformer(options)],
    }).then(parse);

  it("makes the markup of CodeBlock", async () => {
    const body = await render(`title="main.ts" {3}`);
    const block = body.querySelector(".cf-code-block")!;
    expect(body.children).toHaveLength(1);
    expect(block.querySelector(".cf-code-block__title")!.textContent).toBe("main.ts");
    expect(block.querySelector("[data-cf-copy-button]")!.getAttribute("aria-label")).toBe("Copy main.ts");
    expect(block.querySelector("[data-cf-copy-source]")!.textContent).toBe(code);
    const lines = [...block.querySelectorAll<HTMLElement>(".cf-code-block__line")];
    expect(lines.map((line) => line.dataset.highlighted)).toEqual([undefined, undefined, "true"]);
    expect(lines[0]!.querySelector("span[style]")).not.toBeNull();
    expect(block.querySelector("pre")!.getAttribute("tabindex")).toBe("0");
  });

  it("accepts options", async () => {
    const body = await render(undefined, { copyable: false, showLanguage: false });
    expect(body.querySelector(".cf-code-block__toolbar")).toBeNull();
    const translated = await render(undefined, { labels: { copy: "Kopieren" } });
    expect(translated.querySelector("[data-cf-copy-button]")!.textContent!.trim()).toBe("Kopieren");
    expect(translated.querySelector(".cf-code-block__language")!.textContent).toBe("ts");
  });
});

describe("renderMarkdown", () => {
  it("reads the title and the marked lines", () => {
    const body = parse(renderMarkdown('```ts title="a.ts" {2}\none\n\ttwo\n```'));
    expect(body.querySelector(".cf-code-block__title")!.textContent).toBe("a.ts");
    const lines = [...body.querySelectorAll(".cf-code-block__line")];
    expect(lines.map((line) => line.textContent)).toEqual(["one\n", "\ttwo"]);
    expect(lines[1]!.getAttribute("data-highlighted")).toBe("true");
  });

  it("splits a token over several lines", () => {
    const body = parse(
      renderMarkdown("```ts {2}\n/* a\nb */ c\n```", {
        highlight: () => [{ value: "/* a\nb */", kind: "comment" }, { value: " c" }],
      }),
    );
    const lines = [...body.querySelectorAll(".cf-code-block__line")];
    expect(lines.map((line) => [line.textContent, line.children.length])).toEqual([
      ["/* a\n", 1],
      ["b */ c", 1],
    ]);
  });

  it("keeps the markup of code without them", () => {
    expect(renderMarkdown("```ts\none\n```")).not.toContain("cf-code-block__line");
  });
});
