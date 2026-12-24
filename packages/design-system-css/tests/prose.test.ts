import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCopyController, initDesignSystem, splitCodeLines, splitHighlight } from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
});

const marks = (text: string, query?: string, caseSensitive = false) =>
  splitHighlight(text, query, { caseSensitive })
    .filter((part) => part.match)
    .map((part) => part.value);

describe("splitHighlight", () => {
  it("finds each match and keeps the text", () => {
    expect(splitHighlight("Back up the backup", "back")).toEqual([
      { value: "Back", match: true },
      { value: " up the ", match: false },
      { value: "back", match: true },
      { value: "up", match: false },
    ]);
    expect(marks("IT works, it does", "IT", true)).toEqual(["IT"]);
    expect(marks("Дом и дом", " ДОМ ")).toEqual(["Дом", "дом"]);
  });

  it("reads regular expression characters as text", () => {
    for (const query of [".*", "a+b", "(x)", "[0-9]", "$1", "^", "|", "\\d", "{2}", "a/b", "c-d", "?"]) {
      expect(marks(`before ${query} after`, query), query).toEqual([query]);
    }
    expect(marks("abc", ".")).toEqual([]);
  });

  it("marks nothing for an empty query", () => {
    for (const query of [undefined, "", "  "])
      expect(splitHighlight("a b", query)).toEqual([{ value: "a b", match: false }]);
    expect(splitHighlight("", "a")).toEqual([]);
  });
});

describe("highlight controller", () => {
  it("follows data-query and restores the content", async () => {
    const html = '<span data-cf-highlight data-query="lo">Log <b>level</b> &lt;low&gt;</span>';
    document.body.innerHTML = html;
    const root = document.querySelector<HTMLElement>("[data-cf-highlight]")!;
    const controller = initDesignSystem(document);
    const found = () => [...root.querySelectorAll("mark")].map((mark) => mark.textContent);
    expect(found()).toEqual(["Lo", "lo"]);

    root.dataset.query = "<";
    await vi.waitFor(() => expect(found()).toEqual(["<"]));
    root.dataset.query = "l";
    root.dataset.caseSensitive = "true";
    await vi.waitFor(() => expect(found()).toEqual(["l", "l", "l"]));
    expect(root.textContent).toBe("Log level <low>");

    controller.destroy();
    expect(root.querySelector("b")?.textContent).toBe("level");
    expect(found()).toEqual([]);
  });
});

describe("code lines", () => {
  it("keeps the text of each line", () => {
    expect(splitCodeLines("a\n\nb")).toEqual(["a\n", "\n", "b"]);
    expect(splitCodeLines("a\n")).toEqual(["a\n"]);
    expect(splitCodeLines("")).toEqual([]);
  });

  it("copies the file in the visible tab", async () => {
    document.body.innerHTML = `<div data-cf-copy-scope>
      <button data-cf-copy-button>Copy</button>
      <pre hidden><code data-cf-copy-source>first</code></pre>
      <pre><code data-cf-copy-source>second</code></pre>
    </div>`;
    const writeText = vi.fn(async () => undefined);
    const controller = createCopyController(document, { writeText });
    document.querySelector("button")!.click();
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("second"));
    controller.destroy();
  });
});

describe("Shiki colors", () => {
  it("sets each variable of the CSS variables theme for Shiki and Astro", () => {
    const css = readFileSync("src/styles/shiki.css", "utf8");
    const names = (prefix: string) =>
      [...css.matchAll(new RegExp(`--${prefix}-([a-z-]+): var\\(--cf-`, "g"))].map((match) => match[1]);
    expect(names("shiki").sort()).toEqual(
      [
        "background",
        "foreground",
        "token-comment",
        "token-constant",
        "token-function",
        "token-keyword",
        "token-link",
        "token-parameter",
        "token-punctuation",
        "token-string",
        "token-string-expression",
      ].sort(),
    );
    expect(names("astro-code").sort()).toEqual(names("shiki").sort());
  });
});
