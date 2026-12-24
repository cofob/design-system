import { screen } from "@testing-library/dom";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RichTextEditor } from "../src/svelte/index.js";
import SvelteHarness from "./SvelteHarness.svelte";

afterEach(() => document.body.replaceChildren());

function setup(props: { initial?: string; reject?: string; onValueChange?: () => void; onRun?: () => void }) {
  const component = mount(SvelteHarness, { target: document.body, props });
  flushSync();
  const type = (text: string) => {
    const { view } = component.getEditor()!;
    view.dispatch(view.state.tr.insertText(text));
    flushSync();
  };
  return { component, type };
}

describe("Svelte RichTextEditor", () => {
  it("binds the value and the controller, and cleans up", async () => {
    const onValueChange = vi.fn();
    const { component, type } = setup({ initial: "a", onValueChange });
    const editor = component.getEditor()!;
    const root = document.querySelector(".cf-rich-text-editor")!;
    expect(root).toHaveClass("own");
    expect(root).toHaveAttribute("data-own", "a");

    type("b");
    expect(component.getValue()).toBe("ba");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("ba");
    component.setValue("**c**");
    flushSync();
    expect(editor.getValue()).toBe("**c**");
    expect(onValueChange).toHaveBeenCalledTimes(1);

    await unmount(component);
    expect(editor.view.isDestroyed).toBe(true);
    expect(document.body.childElementCount).toBe(0);
  });

  it("lets the parent reject a change", () => {
    const { component, type } = setup({ initial: "a", reject: "x" });
    type("x");
    expect(component.getEditor()!.getValue()).toBe("a");
    type("b");
    expect(component.getEditor()!.getValue()).toBe("ba");
  });

  it("keeps the editor for new callbacks and makes a new one for new formats", () => {
    const onRun = vi.fn();
    const { component, type } = setup({ onRun });
    const editor = component.getEditor();
    component.rerender();
    flushSync();
    expect(component.getEditor()).toBe(editor);
    screen.getByRole("button", { name: "X" }).click();
    expect(onRun).toHaveBeenCalledTimes(1);

    type("a");
    component.setFormats(["italic"]);
    flushSync();
    expect(component.getEditor()).not.toBe(editor);
    expect(component.getEditor()!.getValue()).toBe("a");
    expect(screen.queryByRole("button", { name: "Bold" })).toBeNull();
    expect(screen.getByRole("button", { name: "Italic" })).toBeEnabled();
  });

  it("updates the state of the field", async () => {
    const { component } = setup({});
    component.setError("Wrong");
    flushSync();
    const text = screen.getByRole("textbox", { name: "Text" });
    await vi.waitFor(() => expect(text).toHaveAttribute("aria-invalid", "true"));
    expect(text).toHaveAccessibleDescription(expect.stringContaining("Wrong"));
  });

  it("restores the first value on form reset", async () => {
    const form = document.createElement("form");
    document.body.append(form);
    const onValueChange = vi.fn();
    let editor: { setValue(value: string): void; getValue(): string } | undefined;
    const component = mount(RichTextEditor, {
      target: form,
      props: { name: "text", defaultValue: "a", onValueChange, onReady: (ready) => (editor = ready) },
    });
    flushSync();
    editor!.setValue("b");
    expect(new FormData(form).get("text")).toBe("b");
    form.reset();
    await vi.waitFor(() => expect(editor!.getValue()).toBe("a"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("a");
    await unmount(component);
  });
});
