import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { CodeBlock } from "./client.js";
import { Code, Highlight } from "./static.js";

const files = [
  { name: "a.ts", code: "first", highlightLines: [1] },
  { name: "b.ts", code: "second\nline" },
  { name: "c.ts", code: "third" },
];

describe("Code and Highlight", () => {
  it("forwards attributes and refs", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Code ref={ref} className="custom" id="command">
        npm ci
      </Code>,
    );
    expect(ref.current).toHaveClass("cf-code", "custom");
    expect(ref.current).toHaveAttribute("id", "command");
  });

  it.each(["click", "button", "hover"] as const)("copies the text of the code: %s", async (copyable) => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const states: string[] = [];
    const ref = createRef<HTMLElement>();
    render(
      <Code ref={ref} copyable={copyable} title="Command" onCopyStateChange={(state) => states.push(state)}>
        npm <b>ci</b>
      </Code>,
    );
    expect(ref.current).toHaveAttribute("title", "Command");
    const button = screen.getByRole("button", { name: "Copy npm ci" });
    expect(button.contains(ref.current)).toBe(copyable === "click");
    fireEvent.click(button);
    await screen.findByRole("button", { name: "Copied npm ci" });
    expect(writeText).toHaveBeenCalledExactlyOnceWith("npm ci");
    expect(states).toEqual(["copied"]);
    vi.unstubAllGlobals();
  });

  it("copies copyValue and reports a failure", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(
      <Code copyable copyValue="4f1c2ab9" copyErrorLabel="Failed" id="commit">
        4f1c
      </Code>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy 4f1c" }));
    await screen.findByRole("button", { name: "Failed 4f1c" });
    expect(writeText).toHaveBeenCalledExactlyOnceWith("4f1c2ab9");
    vi.unstubAllGlobals();
  });

  it("marks the matches", () => {
    const { container, rerender } = render(<Highlight text="C++ and c++" query="c++" />);
    const marks = () => [...container.querySelectorAll("mark")].map((mark) => mark.textContent);
    expect(marks()).toEqual(["C++", "c++"]);
    rerender(<Highlight text="C++ and c++" query="c++" caseSensitive />);
    expect(marks()).toEqual(["c++"]);
    rerender(<Highlight text="C++ and c++" />);
    expect(marks()).toEqual([]);
    expect(container).toHaveTextContent("C++ and c++");
  });
});

describe("CodeBlock lines and files", () => {
  it("renders lines without changing the source text", () => {
    const code = "a\n\nb\n";
    const { container } = render(<CodeBlock code={code} lineNumbers highlightLines={[3]} />);
    expect(container.firstChild).toHaveAttribute("data-line-numbers", "true");
    expect(container.querySelector("[data-cf-copy-source]")?.textContent).toBe(code);
    const lines = [...container.querySelectorAll(".cf-code-block__line")];
    expect(lines.map((line) => line.hasAttribute("data-highlighted"))).toEqual([false, false, true]);
  });

  it("switches files with the keyboard and copies the selected file", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<CodeBlock files={files} aria-label="Sources" />);
    const tab = (name: string) => screen.getByRole("tab", { name });
    expect(screen.getByRole("tablist", { name: "Sources" })).toBeInTheDocument();
    expect(screen.getByRole("tabpanel", { name: "a.ts" })).toHaveTextContent("first");

    tab("a.ts").focus();
    fireEvent.keyDown(tab("a.ts"), { key: "ArrowLeft" });
    expect(tab("c.ts")).toHaveFocus();
    fireEvent.keyDown(tab("c.ts"), { key: "Home" });
    fireEvent.keyDown(tab("a.ts"), { key: "ArrowRight" });
    expect(tab("b.ts")).toHaveAttribute("aria-selected", "true");
    expect(tab("b.ts")).toHaveFocus();
    expect(tab("a.ts")).toHaveAttribute("tabindex", "-1");

    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("second\nline"));
    vi.unstubAllGlobals();
  });
});
