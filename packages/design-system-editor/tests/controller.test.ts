import { NodeSelection, TextSelection } from "prosemirror-state";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createRichTextEditorController,
  type RichTextEditorController,
  type RichTextEditorOptions,
} from "../src/index.js";

const controllers: RichTextEditorController[] = [];

function mount(markdown = "", options: RichTextEditorOptions = {}, attributes = "") {
  document.body.innerHTML = `
    <form>
      <fieldset>
        <div class="cf-field cf-rich-text-editor" data-cf-rich-text-editor>
          <label for="text">Text</label>
          <div class="cf-rich-text-editor__control">
            <textarea id="text" name="text" data-cf-rich-text-editor-source ${attributes}></textarea>
          </div>
        </div>
      </fieldset>
    </form>`;
  const form = document.querySelector("form")!;
  const root = document.querySelector<HTMLElement>("[data-cf-rich-text-editor]")!;
  const source = document.querySelector("textarea")!;
  source.defaultValue = markdown;
  const editor = createRichTextEditorController(root, options);
  controllers.push(editor);
  const button = (name: string) =>
    root.querySelector<HTMLButtonElement>(`[data-cf-rich-text-editor-item="${name}"]`)!;
  return { editor, root, source, form, button, text: root.querySelector<HTMLElement>("[role=textbox]")! };
}

/** Sends each character through the input rules, as the browser does. */
function type(editor: RichTextEditorController, text: string) {
  for (const character of text) {
    const { view } = editor;
    if (character === "\n") {
      const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      view.someProp("handleKeyDown", (handle) => handle(view, event));
      continue;
    }
    const { from, to } = view.state.selection;
    if (
      !view.someProp("handleTextInput", (handle) => handle(view, from, to, character, () => view.state.tr))
    ) {
      view.dispatch(view.state.tr.insertText(character));
    }
  }
}

function press(editor: RichTextEditorController, key: string, init: KeyboardEventInit = {}): boolean {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  editor.view.dom.dispatchEvent(event);
  return event.defaultPrevented;
}

function paste(editor: RichTextEditorController, data: Record<string, string>, files: File[] = []) {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  const clipboardData = {
    files,
    getData: (type: string) => data[type] ?? "",
    items: [],
    types: Object.keys(data),
  };
  editor.view.dom.dispatchEvent(Object.assign(event, { clipboardData }));
}

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 5));

afterEach(() => {
  for (const controller of controllers.splice(0)) controller.destroy();
  document.body.replaceChildren();
});

describe("createRichTextEditorController", () => {
  it("replaces the textarea and puts everything back", () => {
    const { editor, root, source, text } = mount("**a**");
    expect(text).toHaveAccessibleName("Text");
    expect(text.querySelector("strong")).toHaveTextContent("a");
    expect(root.dataset.state).toBe("ready");
    expect(source).toHaveAttribute("aria-hidden", "true");

    editor.focus("end");
    type(editor, "b");
    editor.destroy();
    editor.destroy();
    expect(root.dataset.state).toBeUndefined();
    expect(source).not.toHaveAttribute("aria-hidden");
    expect(source).not.toHaveAttribute("tabindex");
    expect(source.value).toBe("**ab**");
    expect(root.querySelectorAll("*")).toHaveLength(3);
  });

  it("returns an unchanged value as it was written", () => {
    const { editor } = mount("* a\n* b");
    expect(editor.getValue()).toBe("* a\n* b");
    editor.focus("end");
    type(editor, "c");
    expect(editor.getValue()).toBe("- a\n- bc");
    editor.execute("undo");
    expect(editor.getValue()).toBe("* a\n* b");
  });

  it.each([
    ["# a", "# a"],
    ["### a", "### a"],
    ["- a\nb", "- a\n- b"],
    ["* a", "- a"],
    ["1. a\nb\n\nc", "1. a\n2. b\n\nc"],
    ["3. a", "3. a"],
    ["[ ] a\nb", "- [ ] a\n- [ ] b"],
    ["[x] a", "- [x] a"],
    ["- [ ] a", "- [ ] a"],
    ["> a", "> a"],
    ["```ts\na", "```ts\na\n```"],
    ["``` a", "```\na\n```"],
    ["---a", "---\n\na"],
    ["**a** b", "**a** b"],
    ["__a__ b", "**a** b"],
    ["*a* b", "*a* b"],
    ["_a_ b", "*a* b"],
    ["**a *b* c** d", "**a *b* c** d"],
    ["~~a~~ b", "~~a~~ b"],
    ["`a*b*c` d", "`a*b*c` d"],
    ["snake_case_name", "snake_case_name"],
    ["слово_два_три", "слово_два_три"],
    ["2 * 3 * 4", "2 \\* 3 \\* 4"],
    ["[a](example.com) b", "[a](https://example.com) b"],
    ["[a](javascript:b) c", "\\[a\\](javascript:b) c"],
    ["![a](/b.png)", "![a](/b.png)"],
    ["https://example.com/a. b", "<https://example.com/a>. b"],
  ])("converts %j while typing", (input, output) => {
    const { editor } = mount();
    editor.focus();
    type(editor, input);
    expect(editor.getValue()).toBe(output);
  });

  it("removes a converted format with Backspace", () => {
    const { editor } = mount();
    type(editor, "# ");
    expect(editor.isActive("heading", { level: 1 })).toBe(true);
    press(editor, "Backspace");
    expect(editor.getValue()).toBe("\\#");
  });

  it("indents list items with Tab, and leaves the editor after Escape", () => {
    const { editor } = mount("- a\n- b");
    editor.focus("end");
    expect(press(editor, "Tab")).toBe(true);
    expect(editor.getValue()).toBe("- a\n  - b");
    expect(press(editor, "Tab", { shiftKey: true })).toBe(true);
    expect(press(editor, "Escape")).toBe(true);
    expect(press(editor, "Tab")).toBe(false);
    expect(editor.getValue()).toBe("* a\n* b".replaceAll("*", "-"));
  });

  it("does not capture Tab outside lists and tables", () => {
    const { editor } = mount("a");
    editor.focus("end");
    expect(press(editor, "Tab")).toBe(false);
    expect(press(editor, "Escape")).toBe(false);
  });

  it("changes the list type and task state", () => {
    const { editor, root } = mount("- a\n- b");
    editor.focus("end");
    editor.execute("task-list");
    expect(editor.getValue()).toBe("- [ ] a\n- [ ] b");
    press(editor, "Enter", { ctrlKey: true });
    expect(editor.getValue()).toBe("- [ ] a\n- [x] b");
    root.querySelector<HTMLInputElement>("input[type=checkbox]")!.click();
    expect(editor.getValue()).toBe("- [x] a\n- [x] b");
    editor.execute("ordered-list");
    expect(editor.getValue()).toBe("1. a\n2. b");
    editor.execute("ordered-list");
    expect(editor.getValue()).toBe("1. a\n\nb");
  });

  it("edits tables", () => {
    const { editor } = mount();
    editor.execute("table");
    type(editor, "a");
    expect(press(editor, "Tab")).toBe(true);
    type(editor, "b");
    editor.execute("delete-column");
    editor.execute("add-row-after");
    expect(editor.getValue()).toBe("| a |  |\n| --- | --- |\n|  |  |\n|  |  |\n|  |  |");
    editor.execute("delete-row");
    // The next row becomes the header.
    expect(editor.view.dom.querySelectorAll("tr:first-child > th")).toHaveLength(2);
    editor.execute("delete-table");
    expect(editor.getValue()).toBe("");
  });

  it("goes down the column with Enter and leaves the table after the last row", () => {
    const { editor } = mount("| a |\n| --- |\n| b |");
    editor.focus("start");
    type(editor, "\n1\n2");
    expect(editor.getValue()).toBe("| a |\n| --- |\n| 1b |\n\n2");
  });

  it("reduces pasted HTML to the allowed formats", () => {
    const { editor } = mount("", { formats: ["bold", "link"] });
    paste(editor, {
      "text/html": `<h1 onclick="x()">A</h1><p style="color:red"><b>b</b> <i>c</i> <a href="javascript:x()">d</a>
       <a href="/e">e</a></p><script>f</script><img src="/g">`,
    });
    expect(editor.getValue()).toBe("A\n\n**b** c d [e](/e)");
  });

  it("converts pasted Markdown, unless the option is off", () => {
    const { editor } = mount("a");
    editor.focus("end");
    paste(editor, { "text/plain": " **b**" });
    expect(editor.getValue()).toBe("a **b**");
    editor.setValue("");
    paste(editor, { "text/plain": "# c\n\nd\ne" });
    expect(editor.getValue()).toBe("# c\n\nd\\\ne");
    const { editor: plain } = mount("", { pasteMarkdown: false });
    paste(plain, { "text/plain": "**b**" });
    expect(plain.getValue()).toBe("\\*\\*b\\*\\*");
  });

  it("keeps pasted blocks inside a table cell", () => {
    const { editor } = mount("| a |\n| --- |\n| b |");
    editor.focus("start");
    paste(editor, { "text/html": "<p>c</p><ul><li>d</li></ul>" });
    expect(editor.getValue()).toBe("| c da |\n| --- |\n| b |");
  });

  it.each([
    ["a separator", "---", "| ---a |\n| --- |\n| b |"],
    ["text and a table", "c\n\n| d |\n| - |\n| e |", "| c d ea |\n| --- |\n| b |"],
    ["one table", "| d |\n| - |\n| e |", "| d |\n| --- |\n| e |"],
    ["a footnote", "c[^1]\n\n[^1]: d", "| c[^1] \\[^1\\]: da |\n| --- |\n| b |"],
  ])("does not split a table when the user pastes %s into a cell", (_name, text, output) => {
    const { editor } = mount("| a |\n| --- |\n| b |");
    editor.focus("start");
    paste(editor, { "text/plain": text });
    expect(editor.getValue()).toBe(output);
  });

  it("inserts a table into a cell as text", () => {
    const { editor } = mount("| a |\n| --- |\n| b |");
    editor.focus("start");
    editor.insert("| d |\n| - |\n| e |");
    expect(editor.getValue()).toBe("| d ea |\n| --- |\n| b |");
  });

  it.each([
    ["a", "a\n\n---\n\nX"],
    ["", "---\n\nX"],
    ["- a", "- a\n\n  ___\n\n  X"],
  ])("continues after a new separator in %j", (value, output) => {
    const { editor } = mount(value);
    editor.focus("end");
    editor.execute("separator");
    type(editor, "X");
    expect(editor.getValue()).toBe(output);
  });

  it("keeps footnotes and comments when the text changes", () => {
    const source = "a[^1]\n\n[^1]: *b*\n\n[//]: # (c)";
    const { editor, text } = mount(source);
    expect(text).toHaveTextContent("a[^1][^1]: *b*[//]: # (c)");
    editor.focus("start");
    type(editor, "X");
    expect(editor.getValue()).toBe(`X${source}`);
    editor.focus("end");
    type(editor, "Y");
    expect(editor.getValue()).toBe(`X${source}\n\nY`);
  });

  it("copies footnotes, and pastes only text that is one definition", () => {
    const { editor } = mount("a[^1]\n\n[^1]: b");
    const html = editor.getHTML();
    const { editor: other } = mount();
    paste(other, { "text/html": html });
    expect(other.getValue()).toBe("a[^1]\n\n[^1]: b");
    other.setValue("");
    paste(other, {
      "text/html": "<div data-cf-definition># a</div><p><sup data-cf-footnote>[^1] *b*</sup></p>",
    });
    expect(other.getValue()).toBe("\\# a\n\n\\[^1\\] \\*b\\*");
  });

  it("keeps the title when the URL of a link or image changes", () => {
    const { editor } = mount('[a](/b "T")');
    editor.focus("start");
    editor.execute("link", { href: "/c" });
    expect(editor.getValue()).toBe('[a](/c "T")');
    editor.setValue('![a](/b "T")');
    const { state } = editor.view;
    editor.view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, 1)));
    editor.execute("image", { src: "/c", alt: "d" });
    expect(editor.getValue()).toBe('![d](/c "T")');
  });

  it("keeps the text style when the user selects it again in the menu", () => {
    const { editor, root } = mount("## a");
    editor.focus("end");
    const item = (name: string) =>
      Array.from(root.querySelectorAll<HTMLElement>("[role=menuitemradio]")).find(
        ({ textContent }) => textContent === name,
      )!;
    expect(item("Heading 2")).toHaveAttribute("aria-checked", "true");
    item("Heading 2").click();
    expect(editor.getValue()).toBe("## a");
    item("Heading 3").click();
    expect(editor.getValue()).toBe("### a");
    item("Text").click();
    expect(editor.getValue()).toBe("a");
  });

  it("limits headings, shortcuts, and commands", () => {
    const { editor, root } = mount("", { formats: ["bold"], headingLevels: [2] });
    expect(
      Array.from(root.querySelectorAll("[data-cf-rich-text-editor-item]"), (item) =>
        item.getAttribute("data-cf-rich-text-editor-item"),
      ),
    ).toEqual(["undo", "redo", "bold"]);
    expect(editor.execute("italic")).toBe(false);
    expect(press(editor, "i", { ctrlKey: true })).toBe(false);
    type(editor, "# a *b*");
    expect(editor.getValue()).toBe("\\# a \\*b\\*");
  });

  it("reports changes and keeps the textarea current", () => {
    const onValueChange = vi.fn();
    const onInput = vi.fn();
    const { editor, form, source } = mount("a", { onValueChange });
    form.addEventListener("input", onInput);
    editor.focus("end");
    type(editor, "b");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("ab");
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(source.value).toBe("ab");
    editor.setValue("c");
    expect(source.value).toBe("c");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("keeps the cursor and the undo steps when the value is set", () => {
    const { editor } = mount("abc");
    editor.focus("end");
    type(editor, "d");
    editor.setValue("abc");
    expect(editor.view.state.selection.from).toBe(4);
    type(editor, "e");
    editor.setValue("# X\n\nabce");
    expect(editor.view.state.selection.$from.parent.textContent).toBe("abce");
    expect(editor.view.state.selection.$from.parentOffset).toBe(4);
    editor.execute("undo");
    expect(editor.getValue()).toBe("# X\n\nabc");
  });

  it("restores the initial value on form reset", async () => {
    const onValueChange = vi.fn();
    const { editor, form } = mount("a", { onValueChange });
    editor.focus("end");
    type(editor, "b");
    form.reset();
    await nextTask();
    expect(editor.getValue()).toBe("a");
    expect(onValueChange).toHaveBeenLastCalledWith("a");
  });

  it("shows the native validation message in the field", async () => {
    const { editor, form, text, root } = mount("", {}, "required");
    expect(text).toHaveAttribute("aria-required", "true");
    expect(form.checkValidity()).toBe(false);
    expect(root.querySelector("[role=alert]")).not.toBeEmptyDOMElement();
    expect(text).toHaveAttribute("aria-invalid", "true");
    type(editor, "a");
    expect(root.querySelector("[role=alert]")).toBeEmptyDOMElement();
    expect(text).not.toHaveAttribute("aria-invalid");
    expect(form.checkValidity()).toBe(true);
  });

  it("counts characters and rejects a value that is too long", () => {
    const { editor, form, text, root } = mount("ab", {}, 'maxlength="3"');
    expect(text).toHaveAccessibleDescription(expect.stringContaining("2 of 3 characters"));
    editor.focus("end");
    type(editor, "cd");
    expect(root).toHaveTextContent("4 of 3 characters");
    expect(form.checkValidity()).toBe(false);
    editor.setValue("a");
    expect(form.checkValidity()).toBe(true);
  });

  it("follows the attributes of the textarea and its fieldset", async () => {
    const { editor, source, text, button, form } = mount("a");
    source.readOnly = true;
    source.setAttribute("aria-invalid", "true");
    await nextTask();
    expect(text).toHaveAttribute("contenteditable", "false");
    expect(text).toHaveAttribute("aria-readonly", "true");
    expect(text).toHaveAttribute("tabindex", "0");
    expect(text).toHaveAttribute("aria-invalid", "true");
    expect(editor.execute("bold")).toBe(false);
    source.readOnly = false;
    form.querySelector("fieldset")!.disabled = true;
    await nextTask();
    expect(text).toHaveAttribute("aria-disabled", "true");
    expect(button("bold")).toBeDisabled();
    form.querySelector("fieldset")!.disabled = false;
    await nextTask();
    expect(text).toHaveAttribute("contenteditable", "true");
    expect(button("bold")).toBeEnabled();
  });

  it("runs custom buttons and shows their state", () => {
    let on = false;
    const run = vi.fn((editor: RichTextEditorController) => {
      on = !on;
      editor.insert("**x**");
    });
    const { editor, button } = mount("", {
      toolbar: ["bold", { id: "x", label: "Insert X", shortcut: "mod+shift+d", run, isActive: () => on }],
    });
    expect(button("x")).toHaveAccessibleName("Insert X");
    expect(button("x")).toHaveTextContent("Insert X");
    button("x").click();
    expect(button("x")).toHaveAttribute("aria-pressed", "true");
    press(editor, "d", { ctrlKey: true, shiftKey: true });
    expect(editor.getValue()).toBe("**xx**");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("uploads images and ignores a result after destroy", async () => {
    const results: ((src: string) => void)[] = [];
    let signal: AbortSignal | undefined;
    const { editor, root } = mount("a", {
      onImageUpload: (_file, context) => {
        signal = context.signal;
        return new Promise((resolve) => results.push(resolve));
      },
    });
    const file = new File(["x"], "cat.png", { type: "image/png" });
    editor.focus("end");
    paste(editor, {}, [file]);
    expect(root).toHaveAttribute("aria-busy", "true");
    expect(root.querySelector("[role=status]")).toHaveTextContent("Uploading cat.png");
    editor.focus("start");
    type(editor, "b");
    results[0]!("/cat.png");
    await nextTask();
    expect(editor.getValue()).toBe("ba![](/cat.png)");
    expect(root).not.toHaveAttribute("aria-busy");

    paste(editor, {}, [file]);
    results[1]!("javascript:x");
    await nextTask();
    expect(root.querySelector("[role=status]")).toHaveTextContent("cat.png was not uploaded.");

    paste(editor, {}, [file]);
    editor.destroy();
    expect(signal?.aborted).toBe(true);
    results[2]!("/late.png");
    await nextTask();
    expect(editor.getValue()).toBe("ba![](/cat.png)");
  });

  it.each([["abc"], ["acb"], ["bac"], ["bca"], ["cab"], ["cba"]])(
    "keeps the order of the files when the uploads end in the order %s",
    async (order) => {
      const results: Record<string, (src: string) => void> = {};
      const { editor } = mount("xy", {
        onImageUpload: (file) => new Promise((resolve) => (results[file.name] = resolve)),
      });
      editor.view.dispatch(editor.view.state.tr.setSelection(TextSelection.create(editor.view.state.doc, 2)));
      paste(
        editor,
        {},
        ["a", "b", "c"].map((name) => new File(["x"], name, { type: "image/png" })),
      );
      for (const name of order) {
        results[name]!(`/${name}`);
        await nextTask();
      }
      expect(editor.getValue()).toBe("x![](/a)![](/b)![](/c)y");
      expect(editor.view.dom.querySelector(".cf-rich-text-editor__upload")).toBeNull();
    },
  );

  it("puts an uploaded image after a code block", async () => {
    const { editor } = mount("```\nab\n```\n\nc", {
      onImageUpload: (file) => Promise.resolve(`/${file.name}`),
    });
    editor.focus("start");
    const files = ["a", "b"].map((name) => new File(["x"], name, { type: "image/png" }));
    paste(editor, {}, files);
    await nextTask();
    expect(editor.getValue()).toBe("```\nab\n```\n\n![](/a)\n\n![](/b)\n\nc");
  });

  it("returns HTML without editor elements", () => {
    const { editor } = mount("# a\n\n- [x] **b**\n\n```js\n<c>\n```");
    expect(editor.getHTML()).toBe(
      '<h1>a</h1><ul><li><input type="checkbox" disabled="" checked=""><div><p><strong>b</strong></p></div></li></ul><pre><code class="language-js">&lt;c&gt;</code></pre>',
    );
  });
});
