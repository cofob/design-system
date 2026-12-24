import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Listbox, Tree } from "./client.js";
import type { TreeItem, TreeProps } from "./index.js";

const items: TreeItem[] = [
  {
    id: "a",
    label: "Car",
    children: [
      { id: "a1", label: "Body" },
      { id: "a2", label: "Wheels", children: [{ id: "a21", label: "Bolt" }] },
    ],
  },
  { id: "b", label: "Lamp" },
  { id: "c", label: "Camera" },
];
const row = (name: string) => screen.getByRole("treeitem", { name });

describe("Tree", () => {
  it("renders only open children, and opens the parents of the first value", () => {
    const html = renderToString(<Tree label="Scene" items={items} defaultValue={["a21"]} />);
    expect(html).toContain("Bolt");
    render(<Tree label="Scene" items={items} />);
    expect(screen.getAllByRole("treeitem")).toHaveLength(3);
    expect(screen.queryByText("Body")).toBeNull();
  });

  it("shows a value from outside and moves the tab stop, but not the focus", () => {
    const onExpandedChange = vi.fn();
    const tree = (value: string[]) => (
      <>
        <button type="button">Other</button>
        <Tree label="Scene" items={items} value={value} onExpandedChange={onExpandedChange} />
      </>
    );
    const { rerender } = render(tree(["b"]));
    screen.getByRole("button", { name: "Other" }).focus();
    rerender(tree(["a21"]));
    expect(onExpandedChange).toHaveBeenCalledWith(["a", "a2"]);
    expect(row("Bolt").tabIndex).toBe(0);
    expect(row("Lamp").tabIndex).toBe(-1);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Other" }));
  });

  it("reports changes and keeps a controlled state", () => {
    const onValueChange = vi.fn();
    const onExpandedChange = vi.fn();
    render(
      <Tree
        label="Scene"
        items={items}
        value={["b"]}
        expanded={[]}
        onValueChange={onValueChange}
        onExpandedChange={onExpandedChange}
      />,
    );
    fireEvent.click(row("Camera"));
    expect(onValueChange).toHaveBeenCalledWith(["c"]);
    expect(row("Lamp").getAttribute("aria-selected")).toBe("true");
    fireEvent.click(row("Lamp"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    row("Car").focus();
    fireEvent.keyDown(row("Car"), { key: "ArrowRight" });
    expect(onExpandedChange).toHaveBeenCalledWith(["a"]);
    expect(row("Car").getAttribute("aria-expanded")).toBe("false");
  });

  it("lets the page handle an event first", () => {
    const onValueChange = vi.fn();
    render(
      <Tree
        label="Scene"
        items={items}
        onValueChange={onValueChange}
        onKeyDown={(event) => event.preventDefault()}
      />,
    );
    row("Car").focus();
    fireEvent.keyDown(row("Car"), { key: "ArrowDown" });
    expect(document.activeElement).toBe(row("Car"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("gives the focus to the next row after its row was removed", () => {
    const props: TreeProps = { label: "Scene", items };
    const { rerender } = render(<Tree {...props} />);
    row("Lamp").focus();
    rerender(<Tree {...props} items={items.filter(({ id }) => id !== "b")} />);
    expect(document.activeElement).toBe(row("Camera"));
  });

  it("does not take the focus back after it left the rows", async () => {
    const props: TreeProps = { label: "Scene", items };
    const { rerender } = render(<Tree {...props} />);
    row("Lamp").focus();
    row("Lamp").blur();
    await Promise.resolve();
    rerender(<Tree {...props} items={items.filter(({ id }) => id !== "b")} />);
    expect(document.activeElement).toBe(document.body);
  });

  it("selects the row before it reports a right click", () => {
    const calls: string[] = [];
    render(
      <Tree
        label="Scene"
        items={items}
        onValueChange={(value) => calls.push(`value ${value.join()}`)}
        onItemContextMenu={(id, event) => calls.push(`${event.type} ${id}`)}
      />,
    );
    fireEvent.contextMenu(row("Lamp"));
    expect(calls).toEqual(["value b", "contextmenu b"]);
  });

  it("keeps the names of its rows free of the buttons", () => {
    const onSelect = vi.fn();
    const onValueChange = vi.fn();
    const action = { id: "hide", label: "Hide Lamp", icon: "x", onSelect };
    render(
      <Tree
        label="Scene"
        onValueChange={onValueChange}
        items={[{ id: "b", label: "Lamp", actions: [action] }]}
      />,
    );
    expect(row("Lamp")).toBeTruthy();
    const button = screen.getByRole("button", { name: "Hide Lamp" });
    expect(button.tabIndex).toBe(-1);
    act(() => row("Lamp").focus());
    expect(button.tabIndex).toBe(0);
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("Listbox", () => {
  it("moves the tab stop to a value from outside", () => {
    const options = [
      { id: "a", label: "Steel" },
      { id: "b", label: "Glass", trailing: 0 },
    ];
    function Example() {
      const [value, setValue] = useState<readonly string[]>(["a"]);
      return (
        <>
          <button type="button" onClick={() => setValue(["b"])}>
            Next
          </button>
          <Listbox label="Materials" items={options} value={value} onValueChange={setValue} />
        </>
      );
    }
    render(<Example />);
    const glass = screen.getByRole("option", { name: "Glass 0" });
    fireEvent.click(screen.getByRole("option", { name: "Steel" }));
    screen.getByRole("button").focus();
    fireEvent.click(screen.getByRole("button"));
    expect(glass.getAttribute("aria-selected")).toBe("true");
    expect(glass.tabIndex).toBe(0);
    expect(document.activeElement).toBe(screen.getByRole("button"));
  });
});
