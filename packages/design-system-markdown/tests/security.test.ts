import { describe, expect, it } from "vitest";

import { parseMarkdown, renderMarkdown, type MarkdownHtmlOptions } from "../src/index.js";
import { isAllowedUrl } from "../src/url.js";

const safeProtocols = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Parses the output as a browser does, and reads the protocols that the browser would use. */
function expectSafe(source: string, options?: MarkdownHtmlOptions): HTMLElement {
  const parsed = new DOMParser().parseFromString(renderMarkdown(source, options), "text/html");
  expect(
    parsed.querySelector("script, iframe, svg, style, object, embed, form, math, base, meta"),
    source,
  ).toBeNull();
  for (const element of parsed.body.querySelectorAll("*")) {
    for (const { name } of element.attributes)
      expect(name, source).not.toMatch(/^on|^srcdoc$|^formaction$/iu);
  }
  for (const element of parsed.body.querySelectorAll("[href], [src]")) {
    const url = element.getAttribute("href") ?? element.getAttribute("src") ?? "";
    expect(safeProtocols, `${source} -> ${url}`).toContain(new URL(url, "https://site.example/a/").protocol);
  }
  return parsed.body;
}

const urls = [
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  "javascript&#58;alert(1)",
  "javascript&colon;alert(1)",
  "&#106;avascript:alert(1)",
  "&#x6A;&#x61;vascript&#x3A;alert(1)",
  "java&#10;script:alert(1)",
  "java&Tab;script:alert(1)",
  "java&NewLine;script:alert(1)",
  "&#1;javascript:alert(1)",
  "&#x20;&#x0b;javascript:alert(1)",
  "javascript\\:alert(1)",
  "vbscript:msgbox(1)",
  "VBScript:msgbox(1)",
  "data:text/html,<script>alert(1)</script>",
  "DATA:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
  "data&colon;text/html,x",
  "file:///etc/passwd",
  "blob:https://a.example/1",
  "view-source:javascript:alert(1)",
  "feed:javascript:alert(1)",
  "filesystem:https://a.example/x",
];

describe("untrusted source", () => {
  it.each(urls)("does not link to %s", (url) => {
    for (const source of [
      `[a](${url})`,
      `[a](<${url}>)`,
      `[a](${url} "title")`,
      `[a][r]\n\n[r]: <${url}>`,
      `[r]\n\n[r]: ${url}`,
      `[a][]\n\n[A]: ${url} 'x'`,
      `<${url}>`,
      url,
      `[![a](${url})](${url})`,
      `[a[^1]](/x)\n\n[^1]: [b](${url})`,
      `| [a](${url}) |\n| - |\n| ![a](${url}) |`,
    ]) {
      const body = expectSafe(source);
      expect(body.querySelector("a[href*='alert'], img[src*='alert']"), source).toBeNull();
    }
    for (const source of [`![a](${url})`, `![a](<${url}>)`, `![a][r]\n\n[r]: <${url}>`]) {
      expect(expectSafe(source).querySelector("img"), source).toBeNull();
    }
  });

  it.each([
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "text <img src=x onerror=alert(1)> text",
    "<svg/onload=alert(1)>",
    "<iframe srcdoc='<script>alert(1)</script>'></iframe>",
    "<a href='javascript:alert(1)'>x</a>",
    "<!-- --><script>alert(1)</script>",
    "<![CDATA[<script>alert(1)</script>]]>",
    "<?php <script>alert(1)</script> ?>",
    "<div>\n\n<script>alert(1)</script>\n\n</div>",
    '[a](/x "\\" onmouseover=\\"alert(1)")',
    "[a](/x '\" onmouseover=\"alert(1)')",
    '![" onerror="alert(1)](/x)',
    '![a](/x" onerror="alert(1))',
    '![a](</x" onerror="alert(1)>)',
    '```"onclick="alert(1)\nx\n```',
    '``` js"><script>alert(1)</script>\n</code></pre><script>alert(1)</script>\n```',
    "`<script>alert(1)</script>`",
    "# <img src=x onerror=alert(1)>",
    '[^"><script>alert(1)</script>]\n\n[^"><script>alert(1)</script>]: x',
    "&lt;script&gt;alert(1)&lt;/script&gt;",
    '<https://a.example/"onmouseover="alert(1)>',
    'https://a.example/"onmouseover="alert(1)',
  ])("shows %s without markup", (source) => {
    expectSafe(source, { headingLinks: true });
    expectSafe(source, { html: "omit", headingLinks: true });
    expectSafe(source, { inline: true });
    expectSafe(source, { features: { autolinks: false, footnotes: false } });
  });

  it("parses Markdown around escaped HTML, and removes tags in omit mode", () => {
    expect(renderMarkdown("<b>**x**</b>")).toContain("<p>&lt;b&gt;<strong>x</strong>&lt;/b&gt;</p>");
    expect(renderMarkdown("<b>**x**</b>\n\n<div>gone</div>", { html: "omit" })).toContain(
      "<p><strong>x</strong></p></div>",
    );
    expect(JSON.stringify(parseMarkdown("<b>x</b>"))).not.toContain('"html"');
  });

  it("checks protocols as a browser reads them", () => {
    const allowed = ["http", "HTTPS:", "mailto"];
    for (const url of [
      "/a:b",
      "a",
      "",
      "#a:b",
      "?q=a:b",
      "./x:y",
      "//a.example",
      "HTTP://a",
      "mailto:a",
      "a/b:c",
    ]) {
      expect(isAllowedUrl(url, allowed), url).toBe(true);
    }
    for (const url of [
      "ftp://a",
      "java\nscript:x",
      "\u0000javascript:x",
      "java\u200bscript:x",
      ":x",
      "x:y",
    ]) {
      expect(isAllowedUrl(url, allowed), url).toBe(false);
    }
    for (const url of ["//a.example", "\\\\a.example", "/\\a.example", "/\t/a.example"]) {
      expect(isAllowedUrl(url, []), url).toBe(false);
    }
    expect(isAllowedUrl("/a", [])).toBe(true);
  });

  it("allows other protocols for links and images separately", () => {
    const options = { linkProtocols: ["irc"], imageProtocols: ["data"] };
    const html = renderMarkdown(
      "[a](irc://a) [b](https://b) ![c](data:image/png;base64,AA) ![d](https://d)",
      options,
    );
    expect(html).toContain('href="irc://a"');
    expect(html).toContain('src="data:image/png;base64,AA"');
    expect(html).not.toContain("https://");
  });

  it.each<[string, string]>([
    ["empty", ""],
    ["whitespace", " \n\t\n "],
    ["null characters", "a\u0000b"],
    ["an unclosed fence", "```js\nconst a = 1;"],
    ["an unclosed link", "[a](https://"],
    ["an unclosed table", "| a | b |\n| - |"],
    ["a lone surrogate", "\ud800 # a \udc00"],
    ["a long line", "a".repeat(300_000)],
    ["a long line of words", "word **bold** ".repeat(5_000)],
    ["deep quotes", ">".repeat(2_000) + " a"],
    ["very deep quotes", ">".repeat(12_000) + " a"],
    ["deep lists", "- ".repeat(600) + "a"],
    ["deep emphasis", "*a ".repeat(500) + "a*".repeat(500)],
    ["deep markers", "*".repeat(2_000) + "a" + "*".repeat(2_000)],
    ["deep links", "[".repeat(2_000) + "a" + "](b)".repeat(200)],
    ["many brackets", "![[".repeat(5_000)],
    ["a cycle of footnotes", "[^a]\n\n[^a]: [^b]\n\n[^b]: [^a]"],
    ["prototype names", "[a][__proto__] [^constructor]\n\n[__proto__]: /x\n[^constructor]: x\n\n# toString"],
  ])("renders %s", (_name, source) => {
    expect(() => expectSafe(source, { headingLinks: true })).not.toThrow();
  });

  it("accepts a missing source", () => {
    expect(renderMarkdown(undefined as unknown as string)).toContain("cf-markdown");
    expect(renderMarkdown(null as unknown as string)).toContain("cf-markdown");
    expect(renderMarkdown(12 as unknown as string)).toContain("<p>12</p>");
  });

  it("limits the depth of the output, and keeps the text", () => {
    const html = renderMarkdown(">".repeat(1_000) + " deep");
    expect(html.match(/<blockquote>/gu)?.length).toBeLessThanOrEqual(101);
    expect(html).toContain("deep");
  });
});
