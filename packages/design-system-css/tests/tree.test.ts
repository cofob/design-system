import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createListboxController,
  createTreeController,
  expandTreeParents,
  getTreeRows,
  initDesignSystem,
  moveTreeItems,
  type TreeController,
  type TreeControllerOptions,
  type TreeItemModel,
} from "../src/index.js";

const item = (id: string, attributes = "", children = "") =>
  `<li class="cf-tree__item"><div class="cf-tree__row" data-value="${id}" ${attributes}><span class="cf-tree__label">${id}</span></div>${children ? `<ul class="cf-tree__group">${children}</ul>` : ""}</li>`;
const markup = `<ul class="cf-tree" aria-label="Files" data-cf-tree>${item(
  "a",
  'data-expanded="true"',
  item("a1") + item("a2", 'data-disabled="true"') + item("a3", "", item("deep")),
)}${item("b", 'data-selected="true"')}${item("c")}</ul>`;

let controller: TreeController | undefined;
function start(options: TreeControllerOptions = {}, html = markup) {
  document.body.innerHTML = `<button id="before">Before</button>${html}`;
  const root = document.querySelector<HTMLElement>(".cf-tree")!;
  controller = createTreeController(root, options);
  return {
    root,
    tree: controller,
    row: (id: string) => root.querySelector<HTMLElement>(`[data-value="${id}"]`)!,
    order: () => [...root.querySelectorAll(".cf-tree__label")].map((label) => label.textContent),
  };
}
const press = (key: string, init: KeyboardEventInit = {}) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
  );
const click = (element: Element, init: MouseEventInit = {}) =>
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));

afterEach(() => {
  controller?.destroy();
  controller = undefined;
  document.body.innerHTML = "";
});

describe("tree items", () => {
  const items: TreeItemModel[] = [
    { id: "a", label: "A", children: [{ id: "a1", label: "A1", children: [{ id: "a11", label: "A11" }] }] },
    { id: "b", label: "B" },
    { id: "c", label: "C" },
  ];
  const outline = (list: readonly TreeItemModel[]): string =>
    list.map(({ id, children }) => (children?.length ? `${id}(${outline(children)})` : id)).join(" ");

  it("lists the visible rows", () => {
    expect(
      getTreeRows(items, new Set(["a"])).map(({ id, parent, expanded }) => [id, parent, expanded]),
    ).toEqual([
      ["a", null, true],
      ["a1", "a", false],
      ["b", null, undefined],
      ["c", null, undefined],
    ]);
  });

  it("opens the parents of items", () => {
    expect(expandTreeParents(items, ["a11", "b"], [])).toEqual(["a", "a1"]);
    const open = ["a"];
    expect(expandTreeParents(items, ["a1", "missing"], open)).toBe(open);
  });

  it("moves items before, after, and into another one", () => {
    const move = (ids: string[], target: string, place: "before" | "inside" | "after") =>
      outline(moveTreeItems(items, { ids, target, place }));
    expect(move(["c"], "a", "before")).toBe("c a(a1(a11)) b");
    expect(move(["b", "c"], "a1", "after")).toBe("a(a1(a11) b c)");
    expect(move(["a1"], "b", "inside")).toBe("a b(a1(a11)) c");
    expect(move(["a"], "a11", "inside")).toBe("a(a1(a11)) b c");
    expect(move(["b"], "missing", "after")).toBe("a(a1(a11)) b c");
  });
});

describe("createTreeController", () => {
  it("adds roles, positions, and one tab stop, and restores the markup", () => {
    document.body.innerHTML = markup;
    const before = document.body.innerHTML;
    const { root, row } = start();
    expect(root.getAttribute("role")).toBe("tree");
    expect(row("a").getAttribute("aria-expanded")).toBe("true");
    expect(row("a3").getAttribute("aria-expanded")).toBe("false");
    expect(row("a3").getAttribute("aria-level")).toBe("2");
    expect(row("a3").getAttribute("aria-posinset")).toBe("3");
    expect(row("a3").getAttribute("aria-setsize")).toBe("3");
    expect(row("a2").getAttribute("aria-disabled")).toBe("true");
    expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(row("b").tabIndex).toBe(0);
    controller!.destroy();
    controller = undefined;
    expect(root.outerHTML).toBe(before);
  });

  it("starts with initDesignSystem", () => {
    document.body.innerHTML = markup;
    const system = initDesignSystem();
    expect(document.querySelector(".cf-tree")!.getAttribute("role")).toBe("tree");
    system.destroy();
    expect(document.querySelector(".cf-tree")!.hasAttribute("role")).toBe(false);
  });

  it("skips the selection of a disabled row, but not its focus", () => {
    const onValueChange = vi.fn();
    const { row } = start({ onValueChange });
    row("a1").focus();
    press("ArrowDown");
    expect(document.activeElement).toBe(row("a2"));
    expect(onValueChange).not.toHaveBeenCalled();
    click(row("a2"));
    press("ArrowDown");
    expect(onValueChange.mock.calls).toEqual([[["a3"]]]);
  });

  it("selects ranges and single rows", () => {
    const { tree, row } = start({ multiple: true });
    click(row("a1"));
    click(row("b"), { shiftKey: true });
    expect(tree.getValue()).toEqual(["a1", "a3", "b"]);
    click(row("a3"), { ctrlKey: true });
    expect(tree.getValue()).toEqual(["a1", "b"]);
    // Shift continues from the row of the last click.
    click(row("c"), { shiftKey: true });
    expect(tree.getValue()).toEqual(["a3", "b", "c"]);
  });

  it("adds rows with a touch", () => {
    const { tree, row } = start({ multiple: true });
    const touch = new MouseEvent("click", { bubbles: true });
    Object.defineProperty(touch, "pointerType", { value: "touch" });
    row("c").dispatchEvent(touch);
    expect(tree.getValue()).toEqual(["b", "c"]);
  });

  it("shows a value from outside without taking the focus", () => {
    const onExpandedChange = vi.fn();
    const { tree, row } = start({ onExpandedChange });
    document.querySelector<HTMLElement>("#before")!.focus();
    tree.setValue(["deep"]);
    expect(onExpandedChange).toHaveBeenCalledWith(["a", "a3"]);
    expect(row("deep").tabIndex).toBe(0);
    expect(document.activeElement!.id).toBe("before");
    // A group that the user closes stays closed.
    tree.setExpanded([]);
    expect(tree.getExpanded()).toEqual([]);
  });

  it("changes a name and cancels with Escape", () => {
    const onRename = vi.fn();
    const { tree, row, root } = start({ onRename });
    row("b").focus();
    press("F2");
    const input = root.querySelector("input")!;
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("b");
    input.value = "  new ";
    press("Enter");
    expect(onRename.mock.calls).toEqual([["b", "new"]]);
    expect(row("b").textContent).toBe("new");
    expect(document.activeElement).toBe(row("b"));
    tree.rename("c");
    root.querySelector("input")!.value = "x";
    press("Escape");
    tree.rename("c");
    root.querySelector("input")!.value = " ";
    press("Enter");
    expect(onRename).toHaveBeenCalledTimes(1);
  });

  it("moves items with Alt and the arrow keys", () => {
    const onMove = vi.fn();
    const canMove = vi.fn(({ target }) => target !== "a");
    const { row, order } = start({ onMove, canMove });
    row("c").focus();
    press("ArrowUp", { altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({ ids: ["c"], target: "b", place: "before" });
    expect(order()).toEqual(["a", "a1", "a2", "a3", "deep", "c", "b"]);
    expect(document.activeElement).toBe(row("c"));
    press("ArrowUp", { altKey: true });
    expect(onMove).toHaveBeenCalledTimes(1);
    row("b").focus();
    press("ArrowRight", { altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({ ids: ["b"], target: "c", place: "inside" });
    expect(row("b").getAttribute("aria-level")).toBe("2");
    expect(row("c").getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(row("b"));
  });

  it("returns the focus after the row was removed", async () => {
    const { row } = start();
    row("b").focus();
    row("b").parentElement!.remove();
    await vi.waitFor(() => expect(document.activeElement).toBe(row("c")));
  });

  it("leaves single letters to the page without typeahead", () => {
    const { row } = start({ typeahead: false });
    row("a").focus();
    expect(press("b")).toBe(true);
    expect(document.activeElement).toBe(row("a"));
  });
});

describe("createListboxController", () => {
  it("selects options and reports open", () => {
    document.body.innerHTML = `<ul class="cf-listbox" role="listbox" aria-label="Region">
      <li class="cf-listbox__option" role="option" data-value="a" aria-selected="true">New York</li>
      <li class="cf-listbox__option" role="option" data-value="b">New Delhi</li>
      <li class="cf-listbox__option" role="option" data-value="c" aria-disabled="true">Nice</li>
    </ul>`;
    const before = document.body.innerHTML;
    const onValueChange = vi.fn();
    const onOpen = vi.fn();
    const root = document.querySelector<HTMLElement>(".cf-listbox")!;
    const listbox = createListboxController(root, { onValueChange, onOpen });
    const [first, second, third] = root.querySelectorAll<HTMLElement>("li");
    first!.focus();
    // The space belongs to the text here.
    for (const key of "new d") press(key);
    expect(document.activeElement).toBe(second);
    expect(onValueChange.mock.calls).toEqual([[["b"]]]);
    press("Enter");
    expect(onOpen).toHaveBeenCalledWith("b");
    press("ArrowDown");
    press("Enter");
    expect(document.activeElement).toBe(third);
    expect(onOpen).toHaveBeenCalledTimes(1);
    listbox.setValue(["a"]);
    expect(first!.getAttribute("aria-selected")).toBe("true");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    listbox.destroy();
    expect(document.body.innerHTML).toBe(before);
  });
});
