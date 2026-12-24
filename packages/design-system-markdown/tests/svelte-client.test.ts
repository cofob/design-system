import { flushSync, mount, tick, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SvelteHarness from "./SvelteHarness.svelte";
import { everything } from "./fixtures.js";
import { reactiveProps } from "./reactive.svelte.js";

const writeText = vi.fn(async () => undefined);

beforeEach(() => {
  writeText.mockClear();
  document.body.innerHTML = "";
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});
afterEach(() => vi.restoreAllMocks());

const button = () => document.querySelector("button")!;

describe("Svelte Markdown", () => {
  it("forwards attributes, class, and style to the root, and removes everything", async () => {
    const component = mount(SvelteHarness, {
      target: document.body,
      props: { source: "Text", size: "full" },
    });
    flushSync();
    const root = document.querySelector<HTMLElement>(".cf-markdown");
    expect(root).toHaveClass("cf-prose", "mine");
    expect(root).toHaveAttribute("lang", "de");
    expect(root).toHaveAttribute("data-size", "full");
    expect(root?.style.color).toBe("red");
    await unmount(component);
    expect(document.querySelector(".cf-markdown")).toBeNull();
  });

  it("replaces nodes with snippets that keep their elements while the source grows", () => {
    const props = reactiveProps({ source: "[**a**](/x) @me", custom: true });
    const component = mount(SvelteHarness, { target: document.body, props });
    flushSync();
    const first = button();
    first.click();
    props.source = "[**a**](/x) @me more\n\n```js\n1";
    flushSync();
    expect(button()).toBe(first);
    expect(first).toHaveTextContent("a 1");
    expect(document.body).toHaveTextContent("@you more");
    expect(document.querySelector("output")).toHaveAttribute("data-language", "js");
    void unmount(component);
  });

  it("copies the current code and keeps the block while it grows", async () => {
    const props = reactiveProps({ source: "```js\na" });
    const component = mount(SvelteHarness, { target: document.body, props });
    flushSync();
    const first = button();
    expect(first).toHaveAttribute("data-cf-copy-managed", "true");
    props.source = "```js\na = 1";
    flushSync();
    first.click();
    await vi.waitFor(() => expect(first).toHaveTextContent("Copied"));
    expect(writeText).toHaveBeenCalledExactlyOnceWith("a = 1");
    props.source = "```js\na = 1\nb";
    await tick();
    expect(button()).toBe(first);
    expect(first).toHaveAttribute("data-copy-state", "copied");
    expect(document.querySelector("[data-cf-copy-source]")).toHaveTextContent("a = 1 b");
    void unmount(component);
  });

  // It renders the document again for every step, which takes more than 5 seconds on a slow CI machine.
  it("streams a document that contains every node", { timeout: 30_000 }, () => {
    const warn = vi.spyOn(console, "warn");
    const props = reactiveProps({ source: "" });
    const component = mount(SvelteHarness, { target: document.body, props });
    for (let end = 0; end <= everything.length; end += 11) {
      props.source = everything.slice(0, end);
      flushSync();
    }
    props.source = everything;
    flushSync();
    expect(document.querySelectorAll(".cf-markdown__footnotes li")).toHaveLength(3);
    expect(warn).not.toHaveBeenCalled();
    void unmount(component);
  });
});
