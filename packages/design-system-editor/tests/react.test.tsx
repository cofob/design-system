import { act, cleanup, render, screen } from "@testing-library/react";
import { TextSelection } from "prosemirror-state";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { RichTextEditorController } from "../src/index.js";
import { RichTextEditor, type RichTextEditorProps } from "../src/react/index.js";

function type(editor: RichTextEditorController, text: string) {
  act(() => editor.view.dispatch(editor.view.state.tr.insertText(text)));
}

function setup(props: RichTextEditorProps) {
  const editors: RichTextEditorController[] = [];
  const element = (next: RichTextEditorProps) => (
    <RichTextEditor label="Text" {...next} onReady={(editor) => editors.push(editor)} />
  );
  const view = render(element(props));
  return {
    editors,
    get editor() {
      return editors.at(-1)!;
    },
    rerender: (next: RichTextEditorProps) => view.rerender(element(next)),
    unmount: view.unmount,
  };
}

afterEach(cleanup);

describe("React RichTextEditor", () => {
  it("server-renders a labelled textarea and the toolbar", () => {
    const html = renderToString(
      <RichTextEditor label="Text" name="text" defaultValue="**a**" hint="Help" maxLength={20} required />,
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    const textarea = page.querySelector("textarea")!;
    expect(textarea.value).toBe("**a**");
    expect(textarea.required).toBe(true);
    expect(page.querySelector("label")).toHaveAttribute("for", "text");
    expect(page.querySelector(`#${textarea.getAttribute("aria-describedby")}`)).toHaveTextContent("Help");
    expect(page.querySelectorAll("[role=toolbar] button:disabled")).toHaveLength(16);
    expect(page).toHaveTextContent("5 of 20 characters");
  });

  it("hydrates without a mismatch", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const element = (
      <StrictMode>
        <RichTextEditor label="Text" defaultValue={"# a\n\nb"} maxLength={20} />
      </StrictMode>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(element);
    const root = await act(async () => hydrateRoot(container, element));
    expect(screen.getByRole("textbox", { name: "Text" })).toHaveTextContent("ab");
    expect(container.querySelectorAll(".cf-rich-text-editor__viewport")).toHaveLength(1);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
    error.mockRestore();
  });

  it("forwards attributes and the ref to the root", () => {
    const ref = vi.fn();
    const { unmount } = render(
      <RichTextEditor ref={ref} className="own" style={{ color: "red" }} data-own="a" minHeight="5rem" />,
    );
    const root = ref.mock.calls[0]![0] as HTMLElement;
    expect(root).toHaveClass("cf-rich-text-editor", "own");
    expect(root).toHaveAttribute("data-own", "a");
    expect(root).toHaveStyle({ color: "rgb(255, 0, 0)", "--cf-rich-text-editor-min-height": "5rem" });
    unmount();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  it("keeps its own value", () => {
    const onValueChange = vi.fn();
    const current = setup({ defaultValue: "a", onValueChange });
    type(current.editor, "b");
    expect(onValueChange).toHaveBeenLastCalledWith("ba");
    current.rerender({ defaultValue: "a", onValueChange });
    expect(current.editor.getValue()).toBe("ba");
    expect(current.editors).toHaveLength(1);
  });

  it("follows a controlled value, which can reject a change", () => {
    const onValueChange = vi.fn();
    const current = setup({ value: "a", onValueChange });
    type(current.editor, "b");
    expect(onValueChange).toHaveBeenLastCalledWith("ba");
    expect(current.editor.getValue()).toBe("a");
    current.rerender({ value: "**c**", onValueChange });
    expect(current.editor.getValue()).toBe("**c**");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("keeps the cursor while the parent accepts each change", () => {
    let editor!: RichTextEditorController;
    function Parent() {
      const [value, setValue] = useState("ac");
      return (
        <>
          <RichTextEditor value={value} onValueChange={setValue} onReady={(ready) => (editor = ready)} />
          <p data-testid="value">{value}</p>
        </>
      );
    }
    render(<Parent />);
    const { tr } = editor.view.state;
    act(() => editor.view.dispatch(tr.setSelection(TextSelection.create(tr.doc, 2)).insertText("b")));
    expect(screen.getByTestId("value")).toHaveTextContent("abc");
    expect(editor.view.state.selection.from).toBe(3);
    act(() => void editor.execute("undo"));
    expect(screen.getByTestId("value")).toHaveTextContent("ac");
  });

  it("uses new callbacks without a new editor, and a new editor for new formats", () => {
    const first = vi.fn();
    const second = vi.fn();
    const toolbar = (run: () => void) => [["bold"], [{ id: "x", label: "X", run }]] as const;
    const current = setup({ defaultValue: "a", toolbar: toolbar(first), labels: { bold: "Fett" } });
    current.rerender({ defaultValue: "a", toolbar: toolbar(second), labels: { bold: "Fett" } });
    act(() => screen.getByRole("button", { name: "X" }).click());
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    expect(current.editors).toHaveLength(1);

    type(current.editor, "b");
    current.rerender({ defaultValue: "a", formats: ["italic"] });
    expect(current.editors).toHaveLength(2);
    expect(current.editor.getValue()).toBe("ba");
    expect(screen.queryByRole("button", { name: "Bold" })).toBeNull();
    expect(screen.getByRole("button", { name: "Italic" })).toBeEnabled();
  });

  it("updates the state of the field", async () => {
    const current = setup({ hint: "Help" });
    current.rerender({ error: "Wrong", readOnly: true, placeholder: "Write" });
    const text = screen.getByRole("textbox", { name: "Text" });
    await vi.waitFor(() => expect(text).toHaveAttribute("aria-readonly", "true"));
    expect(text).toHaveAttribute("aria-invalid", "true");
    expect(text).toHaveAccessibleDescription(expect.stringContaining("Wrong"));
    expect(text.querySelector("p")).toHaveAttribute("data-placeholder", "Write");
    current.rerender({ disabled: true });
    await vi.waitFor(() => expect(text).toHaveAttribute("aria-disabled", "true"));
    expect(current.editors).toHaveLength(1);
  });
});
