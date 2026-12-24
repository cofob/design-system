import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { DescriptionList, FieldLayout, FieldRow, Panel, Splitter, StatusBar, Tabs } from "./index.js";

it("Splitter has a named line for each pane with a size, on the side of the flexible pane", () => {
  render(
    <Splitter
      panes={[
        { id: "left", label: "Files", size: 200, content: "A" },
        { id: "center", content: "B" },
        { id: "right", label: "Details", size: "30%", content: "C" },
      ]}
    />,
  );
  const lines = screen.getAllByRole("separator");
  expect(lines.map((line) => line.getAttribute("aria-label"))).toEqual(["Files", "Details"]);
  expect(lines[0]!.previousElementSibling).toHaveTextContent("A");
  expect(lines[1]!.nextElementSibling).toHaveTextContent("C");
  expect(lines[1]!.getAttribute("aria-controls")).toBe(lines[1]!.nextElementSibling!.id);
});

it("Splitter has its sizes in the server output", () => {
  const html = renderToString(
    <Splitter
      defaultValue={{ a: 120 }}
      panes={[
        { id: "a", size: 200, content: "A" },
        { id: "b", content: "B" },
      ]}
    />,
  );
  expect(html).toContain("--cf-splitter-size:120px");
  expect(html).toContain('aria-valuenow="120"');
});

it("Panel has a second line and content before the title", () => {
  render(
    <Panel title="Ada" description="Online" leading={<button>Back</button>}>
      Text
    </Panel>,
  );
  const region = screen.getByRole("region", { name: "Ada" });
  expect(region.querySelector(".cf-panel__heading")).toHaveTextContent("AdaOnline");
  expect(region.querySelector(".cf-panel__leading")).toHaveTextContent("Back");
});

it("Panel has the name of its title and no empty bar", () => {
  const { rerender, container } = render(<Panel title="Notes">Text</Panel>);
  expect(screen.getByRole("region", { name: "Notes" })).toHaveTextContent("Text");
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Notes");
  rerender(<Panel>Text</Panel>);
  expect(container.querySelector(".cf-panel__bar")).toBeNull();
  expect(container.querySelector("section")).not.toHaveAttribute("aria-labelledby");
});

it("FieldRow is a group with its label and message", () => {
  render(
    <FieldLayout labelWidth="5em">
      <FieldRow label="Size" error="Too large." hint="In pixels.">
        <input aria-label="Width" />
      </FieldRow>
    </FieldLayout>,
  );
  const group = screen.getByRole("group", { name: "Size" });
  expect(group).toHaveAccessibleDescription("Too large.");
  expect(screen.queryByText("In pixels.")).toBeNull();
  expect(group.parentElement!.style.getPropertyValue("--cf-field-label-width")).toBe("5em");
});

it("StatusBar, Tabs, and DescriptionList render their attributes", () => {
  const { container } = render(
    <>
      <StatusBar end="End">Start</StatusBar>
      <Tabs fullHeight items={[{ id: "a", label: "A", content: "A" }]} />
      <DescriptionList align="end" items={[{ term: "A", description: "1" }]} />
    </>,
  );
  expect(screen.getByRole("group", { name: "Status" })).toHaveTextContent("StartEnd");
  expect(container.querySelector(".cf-tabs")).toHaveAttribute("data-full-height", "true");
  expect(container.querySelector("dl")).toHaveAttribute("data-align", "end");
});
