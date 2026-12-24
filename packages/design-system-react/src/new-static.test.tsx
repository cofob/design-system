import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CheckboxGroup } from "./checkbox-group.js";
import {
  Button,
  ButtonGroup,
  DescriptionList,
  Figure,
  Grid,
  Kbd,
  Stat,
  Table,
  Timeline,
  VisuallyHidden,
} from "./static.js";

describe("layout components", () => {
  it("maps grid options to the shared contract and merges style", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <Grid
        ref={ref}
        as="ul"
        columns={3}
        minColumnWidth="10rem"
        gap="lg"
        className="custom"
        style={{ color: "red" }}
      />,
    );
    const grid = container.firstElementChild as HTMLElement;
    expect(ref.current).toBe(grid);
    expect(grid.tagName).toBe("UL");
    expect(grid).toHaveClass("cf-grid", "custom");
    expect(grid).toHaveAttribute("data-columns", "3");
    expect(grid).toHaveAttribute("data-gap", "lg");
    expect(grid.style.getPropertyValue("--cf-grid-min-column")).toBe("10rem");
    expect(grid.style.color).toBe("red");
  });

  it("sets the column width of DescriptionList and CheckboxGroup and merges style", () => {
    const style = { color: "red" };
    const { container } = render(
      <>
        <DescriptionList minColumnWidth="9rem" termWidth="6rem" style={style} />
        <CheckboxGroup name="regions" label="Regions" minColumnWidth="11rem" style={style} />
      </>,
    );
    const [list, group] = Array.from(container.children) as HTMLElement[];
    expect(list!.style.getPropertyValue("--cf-description-list-min-column")).toBe("9rem");
    expect(list!.style.getPropertyValue("--cf-description-list-term-width")).toBe("6rem");
    expect(list!.style.color).toBe("red");
    expect(group!.style.getPropertyValue("--cf-checkbox-group-min-column")).toBe("11rem");
    expect(group!.style.color).toBe("red");
    expect(renderToStaticMarkup(<DescriptionList />)).not.toContain("style=");
  });

  it("labels a button group and marks the attached look only when it is on", () => {
    const { rerender } = render(
      <ButtonGroup label="View">
        <Button>Day</Button>
      </ButtonGroup>,
    );
    const group = screen.getByRole("group", { name: "View" });
    expect(group).toHaveAttribute("data-orientation", "horizontal");
    expect(group).not.toHaveAttribute("data-attached");
    rerender(<ButtonGroup label="View" attached orientation="vertical" />);
    expect(screen.getByRole("group", { name: "View" })).toHaveAttribute("data-attached", "true");
  });

  it("reuses the visually hidden class for headings and focusable content", () => {
    render(
      <>
        <VisuallyHidden as="h2">Results</VisuallyHidden>
        <VisuallyHidden focusable data-testid="focusable">
          <a href="#next">Next section</a>
        </VisuallyHidden>
      </>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Results" })).toHaveClass("cf-visually-hidden");
    expect(screen.getByTestId("focusable")).toHaveAttribute("data-focusable", "true");
  });
});

describe("data display components", () => {
  it("reads a key combination as words and hides the key caps", () => {
    const { container } = render(<Kbd keys={["⌘", "K"]} />);
    expect(container.querySelector(".cf-visually-hidden")).toHaveTextContent("Command K");
    expect(container.querySelector(".cf-kbd__keys")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".cf-kbd__key")).toHaveLength(2);
    expect(container.querySelectorAll(".cf-kbd__separator")).toHaveLength(1);
  });

  it("renders a single key as plain text unless it has a label", () => {
    expect(renderToStaticMarkup(<Kbd>Esc</Kbd>)).toBe('<kbd class="cf-kbd">Esc</kbd>');
    expect(renderToStaticMarkup(<Kbd label="Command">⌘</Kbd>)).toBe(
      '<kbd class="cf-kbd"><span class="cf-visually-hidden">Command</span><span aria-hidden="true">⌘</span></kbd>',
    );
  });

  it("groups each term with its description, including falsy values", () => {
    const { container } = render(
      <DescriptionList
        layout="side-by-side"
        divided
        termWidth="8rem"
        items={[
          { term: "Region", description: "eu-central" },
          { term: "Errors", description: 0 },
        ]}
      />,
    );
    const list = container.querySelector("dl") as HTMLElement;
    expect(list).toHaveAttribute("data-layout", "side-by-side");
    expect(list).toHaveAttribute("data-divided", "true");
    expect(list.style.getPropertyValue("--cf-description-list-term-width")).toBe("8rem");
    expect([...list.querySelectorAll(":scope > div > dd")].map((node) => node.textContent)).toEqual([
      "eu-central",
      "0",
    ]);
  });

  it("keeps trend direction and tone independent and spells out both", () => {
    const { container } = render(
      <Stat
        label="Latency"
        value={0}
        unit="ms"
        description="vs last week"
        trend={{ value: "12%", direction: "down", tone: "success" }}
      />,
    );
    const trend = container.querySelector(".cf-stat__trend");
    expect(trend).toHaveAttribute("data-direction", "down");
    expect(trend).toHaveAttribute("data-tone", "success");
    expect(trend?.querySelector(".cf-visually-hidden")).toHaveTextContent("Down, favorable:");
    expect(trend).toHaveTextContent("↓12%✓");
    expect(container.querySelector(".cf-stat__value")).toHaveTextContent("0 ms");
  });

  it("omits the meta row without a trend or description and accepts a custom trend label", () => {
    const { container, rerender } = render(<Stat label="Posts" value="42" />);
    expect(container.querySelector(".cf-stat__meta")).toBeNull();
    rerender(
      <Stat label="Posts" value="42" trend={{ value: "3", direction: "up", label: "Increased by" }} />,
    );
    expect(container.querySelector(".cf-stat__trend .cf-visually-hidden")).toHaveTextContent("Increased by:");
  });

  it("renders timeline times, status text, and an empty neutral marker", () => {
    const { container } = render(
      <Timeline
        items={[
          { id: "a", title: "Started", time: "09:00", dateTime: "2026-07-19T09:00Z" },
          { id: "b", title: "Failed", time: "Later", tone: "danger", body: "Rolled back." },
          {
            id: "c",
            title: "Fixed",
            dateTime: "2026-07-20",
            tone: "success",
            toneLabel: "Done",
            marker: "★",
          },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]?.querySelector("time")).toHaveAttribute("datetime", "2026-07-19T09:00Z");
    expect(items[0]?.querySelector(".cf-timeline__marker")).toBeEmptyDOMElement();
    expect(items[1]?.querySelector("time")).toBeNull();
    expect(items[1]?.querySelector(".cf-timeline__title")).toHaveTextContent("Error: Failed");
    expect(items[2]?.querySelector("time")).toHaveTextContent("2026-07-20");
    expect(items[2]?.querySelector(".cf-timeline__title")).toHaveTextContent("Done: Fixed");
    expect(container.querySelectorAll(".cf-timeline__marker")[2]).toHaveTextContent("★");
  });

  it("puts a numbered caption on either side of its content", () => {
    const { container, rerender } = render(
      <Figure number={2} label="Table" caption="Build times" credit="Source: CI" captionPosition="top">
        <Table label="Build times" />
      </Figure>,
    );
    const figure = container.querySelector("figure");
    expect(figure?.firstElementChild).toHaveTextContent("Table 2. Build times Source: CI");
    expect(figure?.lastElementChild).toHaveClass("cf-table-container");
    rerender(
      <Figure caption="Landscape">
        <img src="a.png" alt="" />
      </Figure>,
    );
    expect(container.querySelector("figure")?.lastElementChild).toHaveTextContent(/^Landscape$/);
    rerender(<Figure>Only content</Figure>);
    expect(container.querySelector("figcaption")).toBeNull();
  });
});
