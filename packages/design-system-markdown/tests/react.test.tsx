import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Markdown, type MarkdownComponents } from "../src/react/index.js";
import { everything } from "./fixtures.js";

const writeText = vi.fn(async () => undefined);

beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
});
afterEach(() => vi.restoreAllMocks());

describe("React Markdown", () => {
  it("forwards attributes, class, style, and ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Markdown ref={ref} source="Text" className="mine" style={{ color: "red" }} lang="de" size="full" />,
    );
    expect(ref.current).toHaveClass("cf-markdown", "cf-prose", "mine");
    expect(ref.current).toHaveAttribute("lang", "de");
    expect(ref.current).toHaveAttribute("data-size", "full");
    expect(ref.current?.style.color).toBe("red");
  });

  it("renders and hydrates without warnings", async () => {
    const error = vi.spyOn(console, "error");
    const element = (
      <StrictMode>
        <Markdown source={everything} headingLinks externalLinks="new-tab" />
      </StrictMode>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    const pre = container.querySelector("pre");
    const root = await act(async () => hydrateRoot(container, element));
    expect(container.querySelector("pre")).toBe(pre);
    expect(container.querySelector("button")).toHaveAttribute("data-cf-copy-managed", "true");
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("replaces nodes with components that keep their state while the source grows", () => {
    function Counter({ href, children }: { href: string; children?: React.ReactNode }) {
      const [count, setCount] = useState(0);
      return (
        <button data-href={href} onClick={() => setCount(count + 1)}>
          {children} {count}
        </button>
      );
    }
    const components: MarkdownComponents = {
      link: Counter,
      code: ({ code, language }) => <output data-language={language}>{code}</output>,
      text: ({ value }) => value.replace("@me", "@you"),
    };
    const view = render(<Markdown source="[**a**](/x) @me" components={components} />);
    fireEvent.click(screen.getByRole("button"));
    view.rerender(<Markdown source={"[**a**](/x) @me more\n\n```js\n1"} components={components} />);
    expect(screen.getByRole("button")).toHaveTextContent("a 1");
    expect(view.container).toHaveTextContent("@you more");
    expect(screen.getByRole("status")).toHaveAttribute("data-language", "js");
  });

  it("copies the current code and keeps the block while it grows", async () => {
    const view = render(<Markdown source={"```js\na"} />);
    const button = screen.getByRole("button", { name: "Copy js code" });
    view.rerender(<Markdown source={"```js\na = 1"} />);
    await act(async () => fireEvent.click(button));
    expect(writeText).toHaveBeenCalledExactlyOnceWith("a = 1");
    expect(button).toHaveTextContent("Copied");
    expect(view.container.querySelector("[data-cf-copy-status]")).toHaveTextContent("Copied to clipboard.");
    view.rerender(<Markdown source={"```js\na = 1\nb"} />);
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute("data-copy-state", "copied");
    writeText.mockRejectedValueOnce(new Error("denied"));
    await act(async () => fireEvent.click(button));
    expect(button).toHaveAccessibleName("Could not copy code. Try again");
  });

  it("does not build the content again if the props are the same", () => {
    const transformLinkUrl = vi.fn((url: string) => url);
    const view = render(<Markdown source="[a](/x)" transformLinkUrl={transformLinkUrl} />);
    const calls = transformLinkUrl.mock.calls.length;
    view.rerender(<Markdown source="[a](/x)" transformLinkUrl={transformLinkUrl} className="b" />);
    expect(transformLinkUrl).toHaveBeenCalledTimes(calls);
  });
});
