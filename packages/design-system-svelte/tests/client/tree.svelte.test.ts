import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import Listbox from "../../src/lib/components/Listbox.svelte";
import Tree from "../../src/lib/components/Tree.svelte";
import type { TreeItem } from "../../src/lib/types.js";

const items: TreeItem[] = [
  { id: "a", label: "Car", children: [{ id: "a1", label: "Body" }] },
  { id: "b", label: "Lamp" },
  { id: "c", label: "Camera" },
];
let app: Record<string, unknown> | undefined;
const row = (id: string) => document.querySelector<HTMLElement>(`[data-value="${id}"]`);
const press = (key: string) => {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  flushSync();
};

afterEach(async () => {
  if (app) await unmount(app);
  app = undefined;
  document.body.innerHTML = "";
});

describe("Tree", () => {
  it("opens the parents of a value from outside and moves the tab stop", () => {
    const onExpandedChange = vi.fn();
    const props = $state({ label: "Scene", items, value: ["b"], onExpandedChange });
    app = mount(Tree, { target: document.body, props });
    flushSync();
    expect(row("a1")).toBeNull();
    props.value = ["a1"];
    flushSync();
    expect(onExpandedChange).toHaveBeenCalledWith(["a"]);
    expect(row("a1")!.tabIndex).toBe(0);
    expect(row("a1")!.getAttribute("aria-level")).toBe("2");
    expect(document.activeElement).toBe(document.body);
  });

  it("returns the focus after the row was removed", () => {
    const props = $state({ label: "Scene", items });
    app = mount(Tree, { target: document.body, props });
    flushSync();
    row("b")!.focus();
    flushSync();
    props.items = items.filter(({ id }) => id !== "b");
    flushSync();
    expect(document.activeElement).toBe(row("c"));
  });

  it("reports a new name", () => {
    const onRename = vi.fn();
    app = mount(Tree, { target: document.body, props: { label: "Scene", items, onRename } });
    flushSync();
    row("b")!.focus();
    press("F2");
    const input = document.querySelector("input")!;
    expect(document.activeElement).toBe(input);
    input.value = "Sun";
    press("Enter");
    expect(onRename.mock.calls).toEqual([["b", "Sun"]]);
    expect(document.querySelector("input")).toBeNull();
    expect(document.activeElement).toBe(row("b"));
  });
});

describe("Listbox", () => {
  it("selects with the keyboard and reports open", () => {
    const onValueChange = vi.fn();
    const onOpen = vi.fn();
    app = mount(Listbox, {
      target: document.body,
      props: { label: "Objects", items, defaultValue: ["a"], onValueChange, onOpen },
    });
    flushSync();
    row("a")!.focus();
    press("ArrowDown");
    press("Enter");
    expect(onValueChange.mock.calls).toEqual([[["b"]]]);
    expect(onOpen).toHaveBeenCalledWith("b");
    expect(row("b")!.getAttribute("aria-selected")).toBe("true");
  });
});
