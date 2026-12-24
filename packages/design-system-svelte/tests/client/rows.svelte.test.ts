import { createRawSnippet, flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { moveBoardItems, type BoardColumnModel, type BoardMove } from "@cofob/design-system-css";
import { Board, FieldList } from "../../src/lib/index.js";

let app: Record<string, unknown> | undefined;
const button = (name: string) => document.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!;

afterEach(async () => {
  if (app) await unmount(app);
  app = undefined;
  document.body.innerHTML = "";
});

describe("FieldList", () => {
  it("adds, removes, and restores rows", async () => {
    const onValueChange = vi.fn();
    const form = document.createElement("form");
    document.body.append(form);
    app = mount(FieldList, {
      target: form,
      props: {
        label: "Guests",
        defaultValue: [{ id: "a" }],
        max: 2,
        createItem: () => ({ id: "new" }),
        onValueChange,
        children: createRawSnippet<[{ id: string | number }, { index: number }]>((item, row) => ({
          render: () => `<input id="${item().id}" name="guest-${row().index}" />`,
        })),
      },
    });
    flushSync();
    const add = form.querySelector<HTMLButtonElement>(".cf-field-list__add")!;
    add.click();
    flushSync();
    expect(document.activeElement!.id).toBe("new");
    expect(add.disabled).toBe(true);
    button("Remove Row 1").click();
    flushSync();
    expect(onValueChange).toHaveBeenLastCalledWith([{ id: "new" }]);
    expect(document.activeElement).toBe(button("Remove Row 1"));
    form.reset();
    await new Promise((resolve) => setTimeout(resolve));
    flushSync();
    expect([...form.querySelectorAll("input")].map(({ id }) => id)).toEqual(["a"]);
  });
});

describe("Board", () => {
  it("moves a card with the keyboard and announces it", () => {
    const props = $state({
      columns: [
        { id: "a", label: "Open", items: [{ id: "1", label: "Tent" }] },
        { id: "b", label: "Done", items: [] },
      ] as BoardColumnModel[],
      onMove: (move: BoardMove) => {
        props.columns = moveBoardItems(props.columns, move);
      },
      children: createRawSnippet(() => ({ render: () => "<span>Card</span>" })),
    });
    app = mount(Board, { target: document.body, props });
    flushSync();
    button("Move Tent").focus();
    button("Move Tent").dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true, cancelable: true }),
    );
    flushSync();
    expect(document.querySelector("[aria-live]")!.textContent).toBe("Tent: Done, 1 of 1");
    expect(button("Move Tent").closest(".cf-board__column")!.getAttribute("data-value")).toBe("b");
    expect(document.activeElement).toBe(button("Move Tent"));
  });
});
