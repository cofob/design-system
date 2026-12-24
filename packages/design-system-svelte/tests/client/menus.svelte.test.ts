import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ContextMenu, DropdownMenu, IconButton, Kbd, MenuBar, ToggleGroup } from "../../src/lib/index.js";

const menus = [
  { id: "file", label: "File", submenu: [{ id: "new", label: "New", shortcut: "mod+n" }] },
  { id: "edit", label: "Edit", submenu: [{ id: "undo", label: "Undo" }] },
];
const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const items = () => [...document.querySelectorAll<HTMLElement>("[role=menuitem]")];
const item = (label: string) => items().find((entry) => entry.textContent?.trim().startsWith(label))!;
const press = (key: string) => {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  flushSync();
};

let instance: Record<string, unknown> | undefined;
beforeEach(() => {
  document.body.innerHTML = "";
});
afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  Reflect.deleteProperty(navigator, "platform");
});

it("opens ContextMenu at a position and closes before it calls onSelect", () => {
  const props = $state({
    label: "Canvas",
    items: [{ id: "add", label: "Add" }],
    position: null as { x: number; y: number } | null,
    onPositionChange: vi.fn(),
    onSelect: vi.fn(() => expect(find("[role=menu]").dataset.state).toBe("closed")),
  });
  instance = mount(ContextMenu, { target: document.body, props });
  flushSync();
  props.position = { x: 4, y: 5 };
  flushSync();
  expect(find("[role=menu]").dataset.state).toBe("open");
  expect(document.activeElement).toBe(item("Add"));
  item("Add").click();
  flushSync();
  expect(props.onSelect).toHaveBeenCalledOnce();
  expect(props.onPositionChange.mock.calls).toEqual([[null]]);
});

it("moves between the menus of MenuBar", () => {
  const onSelect = vi.fn();
  instance = mount(MenuBar, { target: document.body, props: { label: "Editor", items: menus, onSelect } });
  flushSync();
  item("File").focus();
  press("ArrowDown");
  expect(document.activeElement).toBe(item("New"));
  expect(item("New").textContent).toContain("Ctrl+N");
  press("ArrowRight");
  expect(document.activeElement).toBe(item("Undo"));
  item("Undo").click();
  flushSync();
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "undo" }));
  expect(document.activeElement).toBe(item("Edit"));
  expect(item("File").tabIndex).toBe(-1);
});

it("opens a submenu of DropdownMenu", () => {
  const onSelect = vi.fn();
  instance = mount(DropdownMenu, {
    target: document.body,
    props: { label: "Menu", items: menus, defaultOpen: true, onSelect },
  });
  flushSync();
  item("File").click();
  expect(item("File").getAttribute("aria-expanded")).toBe("true");
  expect(onSelect).not.toHaveBeenCalled();
  item("New").click();
  flushSync();
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "new" }));
  expect(item("File").getAttribute("aria-expanded")).toBe("false");
});

it("shows Apple signs and replaces the title with a tooltip", () => {
  Object.defineProperty(navigator, "platform", { configurable: true, value: "MacIntel" });
  mount(Kbd, { target: document.body, props: { shortcut: "mod+k" } });
  const props = $state({ label: "Tip", tooltip: true as const, shortcut: "mod+d", size: "xs" as const });
  mount(IconButton, { target: document.body, props });
  mount(ToggleGroup, {
    target: document.body,
    props: {
      label: "Tool",
      iconOnly: true,
      tooltip: true,
      items: [{ value: "move", label: "Move", shortcut: "W" }],
    },
  });
  flushSync();
  expect(find(".cf-kbd").textContent).toContain("⌘");
  const button = find(".cf-icon-button");
  expect(button.hasAttribute("title")).toBe(false);
  expect(button.getAttribute("aria-keyshortcuts")).toBe("Control+D Meta+D");
  expect(find(".cf-toggle-group__item").getAttribute("aria-keyshortcuts")).toBe("W");
});
