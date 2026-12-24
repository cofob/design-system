import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { Heading, Navbar, Split, Text } from "../src/lib/index.js";

const text = (html: string) => createRawSnippet(() => ({ render: () => html }));
const withoutComments = (html: string) => html.replaceAll(/<!--[\s\S]*?-->/gu, "");

describe("Split", () => {
  const side = text("<i>Side</i>");
  const children = text("<b>Content</b>");

  it("server-renders the side in reading order", () => {
    const { body } = render(Split, {
      props: { side, children, sideWidth: "10rem", style: "color:red", class: "custom" },
    });
    expect(withoutComments(body).replaceAll(/>\s+</gu, "><")).toBe(
      '<div class="cf-split custom" data-gap="lg" style="--cf-split-side-width:10rem;color:red">' +
        '<div class="cf-split__side"><i>Side</i></div><div class="cf-split__content"><b>Content</b></div></div>',
    );
  });

  it("server-renders the side at the end, sticky", () => {
    const { body } = render(Split, {
      props: { side, children, sidePosition: "end", sticky: true, gap: "none" },
    });
    expect(body).toContain('data-gap="none" data-sticky="true"');
    expect(body.indexOf("Content")).toBeLessThan(body.indexOf("Side"));
  });
});

describe("base options", () => {
  it("server-renders lines and sticky only when they are set", () => {
    expect(render(Text, { props: { lines: 2 } }).body).toContain('data-lines="2"');
    expect(render(Text, { props: {} }).body).not.toContain("data-lines");
    expect(render(Heading, { props: { lines: 1 } }).body).toContain('data-lines="1"');
    expect(render(Navbar, { props: { sticky: true } }).body).toContain('data-sticky="true"');
    expect(render(Navbar, { props: {} }).body).not.toContain("data-sticky");
  });
});
