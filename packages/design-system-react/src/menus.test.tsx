import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContextMenu, DropdownMenu, MenuBar, ToggleGroup } from "./client.js";
import { IconButton, Kbd } from "./static.js";
import type { MenuPosition } from "./types.js";

const menus = [
  { id: "file", label: "File", submenu: [{ id: "new", label: "New", shortcut: "mod+n" }] },
  { id: "edit", label: "Edit", submenu: [{ id: "undo", label: "Undo" }] },
];
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const focused = () => document.activeElement?.textContent;

afterEach(() => {
  Reflect.deleteProperty(navigator, "platform");
});

describe("ContextMenu", () => {
  it("shows the items of the clicked element and closes before it calls onSelect", () => {
    const onSelect = vi.fn(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "B" })),
    );
    function Rows() {
      const [row, setRow] = useState("A");
      return (
        <ContextMenu label="Row" items={[{ id: "open", label: `Open ${row}` }]} onSelect={onSelect}>
          {["A", "B"].map((name) => (
            <button key={name} onContextMenu={() => setRow(name)}>
              {name}
            </button>
          ))}
        </ContextMenu>
      );
    }
    render(<Rows />);
    const row = screen.getByRole("button", { name: "B" });
    row.focus();
    expect(fireEvent.contextMenu(row, { button: 2, clientX: 5, clientY: 5 })).toBe(false);
    expect(focused()).toBe("Open B");
    fireEvent.click(document.activeElement!);
    expect(onSelect).toHaveBeenCalledOnce();
    expect(screen.getByRole("menu", { hidden: true }).dataset.state).toBe("closed");
  });

  it("follows a controlled position", () => {
    const onPositionChange = vi.fn();
    const menu = (position: MenuPosition | null) => (
      <ContextMenu
        label="Canvas"
        items={[{ id: "add", label: "Add" }]}
        position={position}
        onPositionChange={onPositionChange}
      />
    );
    const { rerender } = render(menu(null));
    const element = screen.getByRole("menu", { hidden: true });
    rerender(menu({ x: 1, y: 2 }));
    expect(element.dataset.state).toBe("open");
    press("Escape");
    expect(onPositionChange.mock.calls).toEqual([[null]]);
    rerender(menu(null));
    expect(element.dataset.state).toBe("closed");
  });
});

describe("MenuBar", () => {
  it("moves between the menus and reports the item", () => {
    const onSelect = vi.fn();
    render(<MenuBar label="Editor" items={menus} onSelect={onSelect} />);
    const file = screen.getByRole("menuitem", { name: "File" });
    file.focus();
    press("ArrowDown");
    expect(focused()).toBe("New Ctrl+N");
    press("ArrowRight");
    expect(focused()).toBe("Undo");
    fireEvent.click(document.activeElement!);
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "undo" }));
    expect(focused()).toBe("Edit");
    expect(file.tabIndex).toBe(-1);
  });
});

describe("shortcuts and tooltips", () => {
  it("renders the keys of other platforms on the server and Apple signs in the browser", () => {
    Object.defineProperty(navigator, "platform", { configurable: true, value: "MacIntel" });
    expect(renderToString(<Kbd shortcut="mod+k" />)).toContain("Ctrl");
    const { container } = render(<Kbd shortcut="mod+k" />);
    expect(container.textContent).toContain("⌘");
  });

  it("keeps the title unless a tooltip replaces it", () => {
    render(
      <>
        <IconButton label="Plain" shortcut="mod+d" />
        <IconButton label="Tip" tooltip="bottom" shortcut="mod+d" size="xs" />
        <IconButton label="Off" tooltip disabled />
        <ToggleGroup
          label="Tool"
          iconOnly
          tooltip
          size="xs"
          items={[{ value: "move", label: "Move", shortcut: "W" }]}
        />
      </>,
    );
    const button = (name: string) => screen.getByRole("button", { name });
    expect(button("Plain").title).toBe("Plain");
    expect(button("Plain").getAttribute("aria-keyshortcuts")).toBe("Control+D Meta+D");
    expect(button("Tip").hasAttribute("title")).toBe(false);
    expect(button("Tip").dataset.size).toBe("xs");
    expect(button("Off").title).toBe("Off");
    expect(button("Move").hasAttribute("title")).toBe(false);
    expect(button("Move").getAttribute("aria-keyshortcuts")).toBe("W");
  });

  it("opens a submenu of DropdownMenu", () => {
    const onSelect = vi.fn();
    render(<DropdownMenu trigger="Menu" items={menus} defaultOpen onSelect={onSelect} />);
    const file = screen.getByRole("menuitem", { name: "File", hidden: true });
    fireEvent.click(file);
    expect(file.getAttribute("aria-expanded")).toBe("true");
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("menuitem", { name: /New/, hidden: true }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "new" }));
    expect(file.getAttribute("aria-expanded")).toBe("false");
  });
});
