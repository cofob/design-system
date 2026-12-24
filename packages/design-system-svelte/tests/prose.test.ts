import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { Code, CodeBlock, Highlight } from "../src/lib/index.js";

const html = (output: { body: string }) => output.body.replaceAll(/<!--[\s\S]*?-->/gu, "");

describe("Code and Highlight", () => {
  it("server-renders the shared contract", () => {
    const children = createRawSnippet(() => ({ render: () => "<b>npm ci</b>" }));
    expect(html(render(Code, { props: { children, class: "custom", id: "command" } }))).toBe(
      '<code class="cf-code custom" id="command"><b>npm ci</b></code>',
    );
    for (const copyable of ["click", "button", "hover"] as const) {
      const body = html(render(Code, { props: { children, copyable, id: "command", copyLabel: "Take" } }));
      expect(body).toContain(`data-copyable="${copyable}"`);
      expect(body).toMatch(/<code [^>]*data-cf-copy-source[^>]*><b>npm ci<\/b><\/code>/u);
      expect(body).toMatch(/aria-labelledby="\S+-label command"/u);
      expect(body).toContain("Take</span></button>");
      expect(body.indexOf("<button") < body.indexOf("<code")).toBe(copyable === "click");
    }
    expect(html(render(Highlight, { props: { text: "C++ and c++ <", query: "c++" } }))).toBe(
      '<span class="cf-highlight"><mark>C++</mark> and <mark>c++</mark> &lt;</span>',
    );
    expect(html(render(Highlight, { props: { text: "Ab ab", query: "ab", caseSensitive: true } }))).toBe(
      '<span class="cf-highlight">Ab <mark>ab</mark></span>',
    );
  });
});

describe("CodeBlock lines and files", () => {
  it("server-renders lines without changing the source text", () => {
    const body = html(
      render(CodeBlock, { props: { code: "a\n\nb", lineNumbers: true, highlightLines: [3] } }),
    );
    expect(body).toContain('data-line-numbers="true"');
    expect(body).toMatch(
      /<code data-cf-copy-source(?:="")?><span class="cf-code-block__line">a\n<\/span><span class="cf-code-block__line">\n<\/span><span class="cf-code-block__line" data-highlighted="true">b<\/span><\/code>/u,
    );
  });

  it("server-renders files as tabs", () => {
    const body = html(
      render(CodeBlock, {
        props: {
          files: [
            { name: "a.ts", code: "first" },
            { name: "b.ts", code: "second" },
          ],
        },
      }),
    );
    expect(body).toContain('role="tablist" aria-label="Files"');
    expect(body.match(/role="tab"/gu)).toHaveLength(2);
    expect(body.match(/role="tabpanel"[^>]*hidden/gu)).toHaveLength(1);
    expect(body).toContain('aria-label="Copy code"');
  });
});
