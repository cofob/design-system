import { initDesignSystem } from "@cofob/design-system-css";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMarkdownController, renderMarkdown } from "../src/index.js";
import { everything } from "./fixtures.js";

const writeText = vi.fn(async () => undefined);

beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  document.body.innerHTML = '<div id="root" class="mine" data-size="x"><b>Fallback</b></div>';
});
afterEach(() => vi.useRealTimers());

const root = () => document.querySelector<HTMLElement>("#root")!;

describe("createMarkdownController", () => {
  it("renders the same content as renderMarkdown and restores the element", () => {
    const fallback = root().firstChild;
    const controller = createMarkdownController(root(), { source: everything, idPrefix: "p-", size: "full" });
    const expected = document.createElement("div");
    expected.innerHTML = renderMarkdown(everything, { idPrefix: "p-" });
    for (const button of root().querySelectorAll("button")) button.removeAttribute("data-cf-copy-managed");
    root().normalize();
    expect(root().innerHTML).toBe(expected.firstElementChild?.innerHTML);
    expect(root()).toHaveClass("mine", "cf-markdown", "cf-prose");
    expect(root()).toHaveAttribute("data-size", "full");

    controller.destroy();
    controller.destroy();
    controller.setSource("x");
    controller.update({ source: "x" });
    expect(document.body.innerHTML).toBe('<div id="root" class="mine" data-size="x"><b>Fallback</b></div>');
    expect(root().firstChild).toBe(fallback);
  });

  it("keeps the elements of a growing source", () => {
    const controller = createMarkdownController(root());
    const kept = new Map<string, Element | null>();
    for (let end = 0; end <= everything.length; end += 7) {
      controller.setSource(everything.slice(0, end));
      const heading = root().querySelector("h1");
      if (kept.has("heading")) expect(heading).toBe(kept.get("heading"));
      if (end > 60) kept.set("heading", heading);
    }
    controller.setSource(everything);
    const pre = root().querySelector("pre");
    controller.setSource(`${everything}\n\nMore`);
    expect(root().querySelector("pre")).toBe(pre);

    controller.setSource("Text");
    expect(root().innerHTML).toBe("<p>Text</p>");
    controller.setSource("");
    expect(root().childNodes).toHaveLength(0);
  });

  it("updates options", () => {
    const controller = createMarkdownController(root(), { source: "a\nb **c**" });
    controller.update({ breaks: true });
    expect(root().querySelector("br")).not.toBeNull();
    controller.update({ inline: true });
    expect(root()).toHaveAttribute("data-inline", "true");
    expect(root()).not.toHaveClass("cf-prose");
    expect(root()).not.toHaveAttribute("data-size");
    controller.update({ components: { strong: () => "" } });
    expect(root()).toHaveTextContent("ab");
    controller.update({ components: { strong: ({ children }) => `<b>${children}</b><i></i>` } });
    expect(root().innerHTML).toBe("a<br>b <b>c</b><i></i>");
    controller.setSource("x **c** y");
    expect(root().innerHTML).toBe("x <b>c</b><i></i> y");
    controller.update({ components: undefined, source: "**d**" });
    expect(root().innerHTML).toBe("<strong>d</strong>");
  });

  it("copies code once, also next to initDesignSystem, and keeps the state during updates", async () => {
    vi.useFakeTimers();
    const page = initDesignSystem();
    const controller = createMarkdownController(root(), { source: "```js\na" });
    const button = root().querySelector("button")!;
    controller.setSource("```js\na = 1");
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith("a = 1");
    expect(button).toHaveTextContent("Copied");
    expect(button).toHaveAttribute("aria-label", "Code copied to clipboard");
    expect(root().querySelector("[data-cf-copy-status]")).toHaveTextContent("Copied to clipboard.");
    controller.setSource("```js\na = 1\nb");
    expect(root().querySelector("button")).toBe(button);
    expect(button).toHaveAttribute("data-copy-state", "copied");
    await vi.advanceTimersByTimeAsync(2000);
    expect(button).toHaveTextContent("Copy");

    writeText.mockRejectedValueOnce(new Error("denied"));
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(button).toHaveTextContent("Try again");
    controller.destroy();
    expect(vi.getTimerCount()).toBe(0);
    page.destroy();
  });

  it("lets initDesignSystem copy from the HTML string", async () => {
    root().innerHTML = renderMarkdown("```js\na<b\n```");
    const page = initDesignSystem();
    root().querySelector("button")!.click();
    await vi.waitFor(() => expect(root().querySelector("button")).toHaveTextContent("Copied"));
    expect(writeText).toHaveBeenCalledExactlyOnceWith("a<b");
    page.destroy();
  });

  it("gives each controller its own footnote IDs", () => {
    document.body.innerHTML = "<div></div><div></div>";
    const controllers = [...document.querySelectorAll("div")].map((element) =>
      createMarkdownController(element, { source: "a[^1]\n\n[^1]: b" }),
    );
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    expect(new Set(ids).size).toBe(4);
    for (const controller of controllers) controller.destroy();
  });
});
