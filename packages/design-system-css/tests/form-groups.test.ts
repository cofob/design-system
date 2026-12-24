// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createComboboxController,
  createFileUploadController,
  createFormController,
  createTagsInputController,
  createToggleGroupController,
  focusFormField,
} from "../src/index.js";

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const settle = () => new Promise((resolve) => setTimeout(resolve));

function mountForm(fields: string): HTMLFormElement {
  document.body.innerHTML = `<form data-cf-form>
    <div data-cf-form-summary hidden><ul data-cf-form-summary-list></ul></div>${fields}</form>`;
  const form = document.querySelector("form")!;
  form.addEventListener("submit", (event) => event.preventDefault());
  return form;
}

const submit = (form: HTMLFormElement) =>
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

describe("createFormController", () => {
  it("shows errors at every kind of field and restores the markup", async () => {
    const form = mountForm(`
      <div class="cf-field"><label for="a">A</label><input id="a" name="a" aria-describedby="a-hint">
        <div class="cf-field__hint" id="a-hint">Hint</div></div>
      <fieldset class="cf-radio-group"><legend>B</legend>
        <input type="radio" name="b" value="1"><input type="radio" name="b" value="2" checked></fieldset>
      <label class="cf-checkbox"><input type="checkbox" name="c"></label>
      <div class="cf-combobox"><input id="d" role="combobox"><input type="hidden" name="d" value=""></div>
      <fieldset class="cf-fieldset" name="e"><legend>E</legend><input name="e1"></fieldset>`);
    const before = form.outerHTML;
    const controller = createFormController(form);
    form.dataset.cfErrors = JSON.stringify({ a: "A!", b: "B!", c: "C!", d: "D!", e: "E!", f: "" });
    await settle();

    expect(form.querySelectorAll("[role='alert']")).toHaveLength(5);
    expect(form.querySelectorAll("[data-cf-form-summary] a")).toHaveLength(5);
    const describes = (element: Element) =>
      (element.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent);
    expect(describes(form.querySelector("#a")!)).toEqual(["A!"]);
    expect(form.querySelector<HTMLElement>("#a-hint")!.hidden).toBe(true);
    expect(describes(form.querySelector(".cf-radio-group")!)).toEqual(["B!"]);
    expect(describes(form.querySelector("#d")!)).toEqual(["D!"]);
    expect(describes(form.querySelector(".cf-fieldset")!)).toEqual(["E!"]);

    // A component writes its hidden input without an event.
    form.querySelector<HTMLInputElement>("[name='d']")!.value = "x";
    // A field in the group changes.
    form.querySelector("[name='e1']")!.dispatchEvent(new Event("input", { bubbles: true }));
    await settle();
    expect(form.querySelectorAll("[role='alert']")).toHaveLength(3);

    controller.destroy();
    form.removeAttribute("data-cf-errors");
    form.querySelector<HTMLInputElement>("[name='d']")!.value = "";
    expect(form.outerHTML).toBe(before);
  });

  it("moves the focus only after a submit and blocks a submit while it is pending", async () => {
    const form = mountForm(`<input name="first"><input name="second"><button>Save</button>`);
    const onSubmit = vi.fn();
    createFormController(form);
    form.addEventListener("submit", onSubmit);
    form.dataset.cfErrors = `{"second":"No"}`;
    await settle();
    expect(document.activeElement).toBe(document.body);

    submit(form);
    form.dataset.cfErrors = `{"second":"No"}`;
    await settle();
    expect((document.activeElement as HTMLInputElement).name).toBe("second");

    form.dataset.pending = "true";
    await settle();
    expect(form.getAttribute("aria-busy")).toBe("true");
    submit(form);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    form.reset();
    await settle();
    expect(form.querySelectorAll("[role='alert']")).toHaveLength(0);
  });

  it("ignores invalid JSON and names without a field", async () => {
    const form = mountForm(`<input name="a">`);
    form.dataset.cfErrors = "{";
    createFormController(form);
    form.dataset.cfErrors = `{"missing":"No field"}`;
    await settle();
    expect(form.querySelector("[data-cf-form-summary]")!.textContent).toContain("No field");
  });

  it("shows, focuses, and clears an error of a field with several values", async () => {
    const form = mountForm(`
      <div class="cf-field cf-tags-input"><label for="tags">Tags</label>
        <div class="cf-chips"><input id="tags" data-cf-tags-input-control></div>
        <select name="tags" multiple hidden data-cf-tags-input-value><option selected>one</option></select></div>
      <div class="cf-combobox"><label for="combos">Combos</label>
        <div class="cf-chips"><input id="combos" role="combobox" data-cf-combobox-input></div>
        <select name="combos" multiple hidden data-cf-combobox-value></select>
        <div id="options" data-cf-combobox-listbox hidden><div role="option" data-value="a">A</div></div></div>`);
    const tags = createTagsInputController(form.querySelector(".cf-tags-input")!);
    createComboboxController(form.querySelector(".cf-combobox")!);
    createFormController(form);
    submit(form);
    form.dataset.cfErrors = JSON.stringify({ combos: "Combos!", tags: "Tags!" });
    await settle();
    expect(document.activeElement!.id).toBe("tags");
    for (const id of ["tags", "combos"]) {
      const input = form.querySelector(`#${id}`)!;
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(document.getElementById(input.getAttribute("aria-describedby")!)).not.toBeNull();
    }

    tags.setValue(["one", "two"]);
    form.querySelector<HTMLElement>("[role='option']")!.click();
    await settle();
    expect(form.querySelector("[role='alert']")).toBeNull();
  });

  it("keeps an error that a component shows itself", async () => {
    const form = mountForm(`
      <div class="cf-field cf-tags-input"><label for="tags">Tags</label>
        <div class="cf-chips"><input id="tags" aria-describedby="tags-hint" data-cf-tags-input-control></div>
        <select name="tags" multiple hidden data-cf-tags-input-value></select>
        <div class="cf-field__hint" id="tags-hint">Hint</div></div>
      <div class="cf-file-upload"><label for="files">Files</label>
        <div class="cf-file-upload__dropzone">
          <input id="files" type="file" name="files" multiple accept=".txt" aria-describedby="files-hint"></div>
        <div class="cf-field__hint" id="files-hint">Hint</div></div>`);
    const validate = () => "Not allowed";
    createTagsInputController(form.querySelector(".cf-tags-input")!, { validate });
    createFileUploadController(form.querySelector(".cf-file-upload")!);
    createFormController(form);
    form.dataset.cfErrors = JSON.stringify({ tags: "Tags!", files: "Files!" });
    await settle();
    const texts = (element: Element) =>
      element
        .getAttribute("aria-describedby")!
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent);
    const alerts = () => Array.from(form.querySelectorAll("[role='alert']"), (alert) => alert.textContent);

    const tags = form.querySelector<HTMLInputElement>("#tags")!;
    tags.value = "bad,";
    tags.dispatchEvent(new Event("input", { bubbles: true }));
    expect(alerts()).toEqual(["Not allowed", "Files!"]);
    expect(tags.getAttribute("aria-invalid")).toBe("true");
    expect(texts(tags)).toContain("Not allowed");
    expect(form.querySelector<HTMLElement>("#tags-hint")!.hidden).toBe(true);

    const files = form.querySelector<HTMLInputElement>("#files")!;
    Object.defineProperty(files, "files", { configurable: true, get: () => [], set: () => undefined });
    const drop = new Event("drop", { bubbles: true, cancelable: true });
    const dropped = [new File([""], "a.png"), new File([""], "a.txt")];
    Object.defineProperty(drop, "dataTransfer", { value: { files: dropped } });
    files.dispatchEvent(drop);
    expect(alerts()).toEqual(["Not allowed", "1 file was not accepted."]);
    expect(texts(files)).toEqual(["Hint", "1 file was not accepted."]);
    expect(form.querySelector<HTMLElement>("#files-hint")!.hidden).toBe(false);
  });

  it("focuses the selected radio and the control behind a named wrapper", () => {
    const form =
      mountForm(`<input type="radio" name="r" value="1"><input type="radio" name="r" value="2" checked>
      <input id="tags" data-cf-field-name="tags">`);
    expect(focusFormField(form, "r")).toBe(true);
    expect((document.activeElement as HTMLInputElement).value).toBe("2");
    focusFormField(form, "tags");
    expect(document.activeElement!.id).toBe("tags");
    expect(focusFormField(form, "none")).toBe(false);
  });
});

describe("createToggleGroupController", () => {
  const markup = `<div role="toolbar">${["a", "b", "c"]
    .map(
      (value) =>
        `<button class="cf-toggle-group__item" data-value="${value}" aria-pressed="false">x</button>`,
    )
    .join("")}</div>`;

  it("supports single and multiple selection and restores the buttons", () => {
    document.body.innerHTML = markup;
    const root = document.querySelector("div")!;
    const buttons = [...root.querySelectorAll("button")];
    const before = root.outerHTML;
    const onValueChange = vi.fn();
    const single = createToggleGroupController(root, { onValueChange });
    buttons[0]!.click();
    buttons[1]!.click();
    expect(single.getValue()).toEqual(["b"]);
    buttons[1]!.click();
    expect(onValueChange.mock.calls).toEqual([[["a"]], [["b"]], [[]]]);
    single.destroy();
    expect(root.outerHTML).toBe(before);

    const multiple = createToggleGroupController(root, { multiple: true });
    buttons[0]!.click();
    buttons[2]!.click();
    expect(multiple.getValue()).toEqual(["a", "c"]);
  });
});

describe("createFileUploadController", () => {
  it("lists files, revokes thumbnails, and removes everything on destroy", () => {
    const create = vi.fn(() => "blob:1");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    document.body.innerHTML = `<div data-thumbnails="true"><input type="file" multiple></div>`;
    const root = document.querySelector("div")!;
    const before = root.outerHTML;
    const onFilesChange = vi.fn();
    const upload = createFileUploadController(root, { onFilesChange });
    const image = new File(["x"], "a.png", { type: "image/png" });
    upload.setFiles([image, new File(["x"], "b.txt")]);
    upload.setFileState(image, { error: "Failed" });
    expect(root.querySelectorAll("li")).toHaveLength(2);
    expect(root.querySelector("[role='alert']")!.textContent).toBe("Failed");
    // Without onRetry there is nothing to retry.
    expect(root.querySelector(".cf-file-upload__retry")).toBeNull();
    root.querySelector<HTMLButtonElement>(".cf-file-upload__remove")!.click();
    expect(revoke).toHaveBeenCalledWith("blob:1");
    expect(onFilesChange.mock.calls[0]![0]).toHaveLength(1);
    upload.destroy();
    expect(root.outerHTML).toBe(before);
  });
});
