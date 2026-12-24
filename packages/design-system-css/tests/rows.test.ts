import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createBoardController,
  createFieldListController,
  createMessageComposerController,
  findSuggestionQuery,
  findTreeMove,
  insertText,
  moveBoardItems,
  type Controller,
  type MessageSuggestionModel,
} from "../src/index.js";

let controller: Controller | undefined;
afterEach(() => {
  controller?.destroy();
  controller = undefined;
  document.body.innerHTML = "";
});
const tick = () => new Promise((resolve) => setTimeout(resolve));
const press = (key: string, init: KeyboardEventInit = {}) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }),
  );

describe("FieldList", () => {
  const row = (index: string | number) => `<div class="cf-field-list__row">
    <div class="cf-field-list__fields"><input id="link-${index}" name="links.${index}.url" /></div>
    <button class="cf-field-list__remove" type="button"></button></div>`;
  const markup = `<form><fieldset class="cf-field-list" data-item-label="Link {position}" data-max="3">
    <div class="cf-field-list__rows">${row(0)}${row(1)}</div><template>${row("{index}")}</template>
    <button class="cf-field-list__add" type="button">Add</button></fieldset></form>`;
  const start = (options = {}) => {
    document.body.innerHTML = markup;
    const root = document.querySelector<HTMLElement>(".cf-field-list")!;
    controller = createFieldListController(root, options);
    return {
      root,
      add: root.querySelector<HTMLButtonElement>(".cf-field-list__add")!,
      inputs: () => [...root.querySelectorAll("input")],
      remove: () => [...root.querySelectorAll<HTMLButtonElement>(".cf-field-list__remove")],
    };
  };

  it("keeps the names in order and the IDs unique", () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    const { add, inputs, remove, root } = start({ onAdd, onRemove });
    expect(remove()[1]!.getAttribute("aria-label")).toBe("Remove Link 2");
    remove()[0]!.click();
    expect(document.activeElement).toBe(remove()[0]);
    expect(root.querySelector("[aria-live]")!.textContent).toBe("Removed Link 1");
    add.click();
    expect(document.activeElement).toBe(inputs()[1]);
    expect(inputs().map(({ name, id }) => [name, id])).toEqual([
      ["links.0.url", "link-1"],
      ["links.1.url", "link-2"],
    ]);
    add.click();
    expect(add.disabled).toBe(true);
    expect(onAdd).toHaveBeenCalledTimes(2);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("brings the first rows back after a form reset", async () => {
    const { add, inputs, remove, root } = start();
    remove()[0]!.click();
    add.click();
    root.closest("form")!.reset();
    await tick();
    expect(inputs().map(({ id }) => id)).toEqual(["link-0", "link-1"]);
    controller!.destroy();
    controller = undefined;
    expect(document.body.innerHTML).not.toContain("aria-");
  });

  it("removes one row for a key that stays down", () => {
    const { remove } = start();
    remove()[0]!.focus();
    expect(press("Enter")).toBe(true);
    expect(press("Enter", { repeat: true })).toBe(false);
  });
});

describe("Board", () => {
  const columns = [
    { id: "a", label: "A", items: [{ id: "1" }, { id: "2" }] },
    { id: "b", label: "B", items: [{ id: "3" }] },
  ];
  const ids = (list: typeof columns) => list.map(({ items }) => items.map(({ id }) => id).join("")).join("|");
  const markup = `<div class="cf-board"><div class="cf-board__columns">${columns
    .map(
      ({ id, label, items }) => `<div class="cf-board__column" data-value="${id}">
        <h2 class="cf-board__title">${label}</h2><span class="cf-board__count">${items.length}</span>
        <ul class="cf-board__list">${items.map((item) => `<li class="cf-board__card" data-value="${item.id}">Card ${item.id}</li>`).join("")}</ul></div>`,
    )
    .join("")}</div></div>`;

  it("moves items in the data", () => {
    expect(ids(moveBoardItems(columns, { id: "1", column: "b", before: "3" }))).toBe("2|13");
    expect(ids(moveBoardItems(columns, { id: "1", column: "a", before: null }))).toBe("21|3");
    expect(ids(moveBoardItems(columns, { id: "1", column: "a", before: "1" }))).toBe("12|3");
    expect(ids(moveBoardItems(columns, { id: "1", column: "x", before: null }))).toBe("12|3");
    expect(ids(moveBoardItems(columns, { id: "9", column: "b", before: null }))).toBe("12|3");
  });

  it("moves the elements and restores the markup", () => {
    document.body.innerHTML = markup;
    const root = document.querySelector<HTMLElement>(".cf-board")!;
    const before = root.outerHTML;
    const onMove = vi.fn();
    controller = createBoardController(root, { onMove });
    const button = root.querySelector<HTMLElement>('[aria-label="Move Card 2"]')!;
    button.focus();
    press("ArrowUp", { altKey: true });
    expect(onMove).toHaveBeenLastCalledWith({ id: "2", column: "a", before: "1" });
    expect(root.querySelector("[aria-live]")!.textContent).toBe("Card 2: A, 1 of 2");
    press("ArrowUp", { altKey: true });
    press("ArrowUp");
    expect(onMove).toHaveBeenCalledTimes(1);
    press("ArrowDown", { altKey: true });
    expect(document.activeElement).toBe(button);
    controller.destroy();
    controller = undefined;
    expect(root.outerHTML).toBe(before);
  });
});

describe("suggestions", () => {
  it("finds the word before the cursor", () => {
    expect(findSuggestionQuery("Hi @ad", ["#", "@"])).toEqual({ sign: "@", query: "ad", start: 3 });
    expect(findSuggestionQuery("@", ["@"])).toEqual({ sign: "@", query: "", start: 0 });
    expect(findSuggestionQuery("me@mail", ["@"])).toBeNull();
    expect(findSuggestionQuery("@ada ", ["@"])).toBeNull();
  });

  it("drops the answer to older text", async () => {
    document.body.innerHTML = `<form><textarea></textarea></form>`;
    const input = document.querySelector("textarea")!;
    const answers: ((items: MessageSuggestionModel[]) => void)[] = [];
    const signals: AbortSignal[] = [];
    controller = createMessageComposerController(document.querySelector("form")!, {
      suggestions: [
        {
          sign: "#",
          label: "Channels",
          search: (_query, signal) => {
            signals.push(signal);
            return new Promise((resolve) => answers.push(resolve));
          },
        },
      ],
    });
    insertText(input, "#");
    insertText(input, "a");
    expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
    answers[1]!([{ id: "art", label: "art" }]);
    answers[0]!([{ id: "old", label: "old" }]);
    await tick();
    expect([...document.querySelectorAll("[role=option]")].map((option) => option.textContent)).toEqual([
      "art",
    ]);
    expect(document.querySelector("[aria-live]")!.textContent).toBe("1 suggestion");
    press("Enter");
    expect(input.value).toBe("#art ");
    controller.destroy();
    controller = undefined;
    expect(document.querySelector("form")!.children).toHaveLength(1);
    expect(input.hasAttribute("aria-autocomplete")).toBe(false);
  });
});

describe("findTreeMove", () => {
  const items = [
    {
      id: "a",
      label: "A",
      children: [
        { id: "a1", label: "A1" },
        { id: "a2", label: "A2" },
      ],
    },
    { id: "b", label: "B" },
  ];
  it("finds one step", () => {
    expect(findTreeMove(items, ["a2"], "up")).toEqual({ ids: ["a2"], target: "a1", place: "before" });
    expect(findTreeMove(items, ["a1"], "out")).toEqual({ ids: ["a1"], target: "a", place: "after" });
    expect(findTreeMove(items, ["b"], "in")).toEqual({ ids: ["b"], target: "a", place: "inside" });
    expect(findTreeMove(items, ["b"], "down")).toBeNull();
    expect(findTreeMove(items, [], "down")).toBeNull();
  });
});
