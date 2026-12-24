import { render } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Heading, Inline, Navbar, Split, Stack, Text } from "./static.js";

describe("Split", () => {
  it("places the side in reading order and maps the options to the shared contract", () => {
    const ref = createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <Split ref={ref} side="Side" sideWidth="10rem" className="custom" style={{ color: "red" }} id="split">
        Content
      </Split>,
    );
    const split = container.firstElementChild as HTMLElement;
    expect(ref.current).toBe(split);
    expect(split).toHaveClass("cf-split", "custom");
    expect(split).toHaveAttribute("id", "split");
    expect(split).toHaveAttribute("data-gap", "lg");
    expect(split).not.toHaveAttribute("data-sticky");
    expect(split.style.getPropertyValue("--cf-split-side-width")).toBe("10rem");
    expect(split.style.color).toBe("red");
    const parts = () => Array.from(split.children, (child) => `${child.className}:${child.textContent}`);
    expect(parts()).toEqual(["cf-split__side:Side", "cf-split__content:Content"]);

    rerender(
      <Split side="Side" sidePosition="end" sticky gap="none">
        Content
      </Split>,
    );
    expect(parts()).toEqual(["cf-split__content:Content", "cf-split__side:Side"]);
    expect(split).toHaveAttribute("data-sticky", "true");
    expect(split).toHaveAttribute("data-gap", "none");
  });
});

describe("base options", () => {
  it("renders lines, sticky, and every gap", () => {
    const { container } = render(
      <Stack gap="xl">
        <Inline gap="none" align="stretch" />
        <Text lines={3} />
        <Text />
        <Heading lines={1}>Title</Heading>
        <Navbar links={[]} sticky />
        <Navbar links={[]} />
      </Stack>,
    );
    const stack = container.firstElementChild!;
    expect(stack).toHaveAttribute("data-gap", "xl");
    expect(Array.from(stack.children, (child) => child.getAttribute("data-lines"))).toEqual([
      null,
      "3",
      null,
      "1",
      null,
      null,
    ]);
    expect(stack.children[0]).toHaveAttribute("data-align", "stretch");
    expect(stack.children[4]).toHaveAttribute("data-sticky", "true");
    expect(stack.children[5]).not.toHaveAttribute("data-sticky");
  });
});
