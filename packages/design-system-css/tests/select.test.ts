import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addTags,
  createComboboxController,
  createOptionsLoader,
  createTagsInputController,
  groupComboboxOptions,
  tagsInputLabels,
  type ComboboxControllerOptions,
  type ComboboxOption,
  type TagsInputControllerOptions,
} from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const key = (input: HTMLElement, name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  input.dispatchEvent(event);
  return event;
};
const type = (input: HTMLInputElement, text: string) => {
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const paste = (input: HTMLInputElement, text: string) => {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { getData: () => text } });
  input.dispatchEvent(event);
  return event;
};
const chipTexts = () => [...document.querySelectorAll(".cf-tag__label")].map((chip) => chip.textContent);

function mountCombobox(options: ComboboxControllerOptions = {}, { multiple = false, attributes = "" } = {}) {
  document.body.innerHTML = `
    <form>
      <div ${attributes}>
        <label for="framework">Framework</label>
        <div>
          <input id="framework" required data-cf-combobox-input>
          <button type="button" data-cf-combobox-clear hidden>x</button>
        </div>
        ${
          multiple
            ? `<select name="framework" multiple hidden data-cf-combobox-value>
                <option value="astro" selected>Astro</option></select>`
            : `<input type="hidden" name="framework" data-cf-combobox-value>`
        }
        <div data-cf-combobox-listbox>
          <div role="group"><div>Sites</div>
            <div role="option" data-value="astro">Astro</div></div>
          <div role="group"><div>Apps</div>
            <div role="option" data-value="react">React</div>
            <div role="option" data-value="svelte">Svelte</div></div>
        </div>
      </div>
    </form>
    <button id="outside">Outside</button>`;
  const root = document.querySelector<HTMLElement>("form > div")!;
  const form = document.querySelector("form")!;
  const input = document.querySelector<HTMLInputElement>("#framework")!;
  const listbox = document.querySelector<HTMLElement>("[data-cf-combobox-listbox]")!;
  const original = root.innerHTML;
  return {
    controller: createComboboxController(root, options),
    root,
    form,
    input,
    listbox,
    original,
    clear: document.querySelector<HTMLButtonElement>("[data-cf-combobox-clear]")!,
    submitted: () => new FormData(form).getAll("framework"),
    status: () => root.querySelector("[data-cf-combobox-status]")!.textContent,
    visible: () =>
      [...listbox.querySelectorAll<HTMLElement>("[role='option']:not([hidden])")].map((item) =>
        item.textContent?.trim(),
      ),
  };
}

describe("combobox controller", () => {
  it("shows and announces that no option matches", () => {
    const { input, listbox, status, controller } = mountCombobox();
    input.focus();
    type(input, "vue");
    expect(controller.isOpen()).toBe(true);
    expect(listbox.querySelector(".cf-combobox__empty")?.textContent).toBe("No results found");
    expect(status()).toBe("No results found");
    type(input, "e");
    expect(status()).toBe("2 results");
    expect(listbox.querySelector(".cf-combobox__empty")).toBeNull();
  });

  it("reads its texts from the root", () => {
    const { input, status } = mountCombobox(
      {},
      { attributes: `data-no-results-label="Nichts" data-results-label="{count} Treffer"` },
    );
    input.focus();
    type(input, "vue");
    expect(status()).toBe("Nichts");
    type(input, "sv");
    expect(status()).toBe("1 Treffer");
  });

  it("sees options that change after the start", async () => {
    const { input, listbox, visible, submitted } = mountCombobox();
    input.focus();
    type(input, "vue");
    listbox.innerHTML = `<div data-cf-combobox-option data-value="vue">Vue</div>
      <div role="option" data-value="solid">Solid</div>`;
    await vi.waitFor(() => expect(visible()).toEqual(["Vue"]));
    key(input, "Enter");
    expect(submitted()).toEqual(["vue"]);

    listbox.innerHTML = `<div role="option" data-value="lit">Lit</div>`;
    key(input, "ArrowDown");
    key(input, "Enter");
    expect(submitted()).toEqual(["lit"]);
  });

  it("hides groups without a match", () => {
    const { input, listbox } = mountCombobox();
    input.focus();
    type(input, "astro");
    const groups = [...listbox.querySelectorAll<HTMLElement>("[role='group']")];
    expect(groups.map((group) => group.hidden)).toEqual([false, true]);
  });

  it("clears the value and the text and returns focus with the list closed", () => {
    const onValueChange = vi.fn();
    const { input, clear, controller, submitted } = mountCombobox({ onValueChange });
    expect(clear.hidden).toBe(true);
    controller.select("react");
    expect(clear.hidden).toBe(false);
    clear.click();
    expect(submitted()).toEqual([""]);
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(controller.isOpen()).toBe(false);
    expect(onValueChange).toHaveBeenLastCalledWith("", "");
    expect(clear.hidden).toBe(true);
  });

  it("selects several values and keeps the list open", () => {
    const onValuesChange = vi.fn();
    const { input, submitted, status, controller, visible, listbox } = mountCombobox(
      { onValuesChange },
      { multiple: true },
    );
    expect(chipTexts()).toEqual(["Astro"]);
    expect(input.required).toBe(false);
    expect(listbox.getAttribute("aria-multiselectable")).toBe("true");
    input.focus();
    type(input, "sv");
    key(input, "Enter");
    expect(submitted()).toEqual(["astro", "svelte"]);
    expect(onValuesChange).toHaveBeenLastCalledWith(["astro", "svelte"]);
    expect(status()).toBe("Added Svelte");
    expect(input.value).toBe("");
    expect(controller.isOpen()).toBe(true);
    expect(visible()).toHaveLength(3);
    // The same option again removes the value.
    key(input, "Enter");
    expect(submitted()).toEqual(["astro"]);
    expect(status()).toBe("Removed Svelte");
  });

  it("removes chips with Backspace and with their buttons", () => {
    const { input, submitted, controller } = mountCombobox({}, { multiple: true });
    controller.select("react");
    controller.select("svelte");
    type(input, "x");
    key(input, "Backspace");
    expect(submitted()).toHaveLength(3);
    type(input, "");
    key(input, "Backspace", { repeat: true });
    expect(submitted()).toHaveLength(3);
    key(input, "Backspace");
    expect(submitted()).toEqual(["astro", "react"]);

    const button = (name: string) => document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
    button("Remove Astro").focus();
    button("Remove Astro").click();
    expect(document.activeElement).toBe(button("Remove React"));
    button("Remove React").click();
    expect(document.activeElement).toBe(input);
    expect(controller.isOpen()).toBe(false);
    expect(submitted()).toEqual([]);
    expect(input.required).toBe(true);
  });

  it("drops unfinished text on blur and restores the initial values on reset", async () => {
    const { input, form, submitted, controller } = mountCombobox({}, { multiple: true });
    input.focus();
    controller.select("react");
    type(input, "sv");
    document.querySelector<HTMLElement>("#outside")!.focus();
    expect(input.value).toBe("");
    form.reset();
    await vi.waitFor(() => expect(submitted()).toEqual(["astro"]));
    expect(chipTexts()).toEqual(["Astro"]);
  });

  it.each([false, true])("restores the markup on destroy (multiple: %s)", (multiple) => {
    const { root, input, original, controller } = mountCombobox({}, { multiple });
    input.focus();
    type(input, "vue");
    controller.destroy();
    const selected = document.createElement("template");
    selected.innerHTML = original;
    const normalize = (html: string) =>
      html
        .replaceAll(/\s+/g, " ")
        .replaceAll(/ (?:selected|value|required)=""/g, "")
        .replaceAll("> <", "><");
    expect(normalize(root.innerHTML)).toBe(normalize(selected.innerHTML));
  });

  describe("with loaded options", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it("shows the loading state, the options, and the error", async () => {
      const loadOptions = vi.fn(async (query: string): Promise<readonly ComboboxOption[]> => {
        if (query === "bad") throw new Error("Offline");
        return [
          { value: "vue", label: "Vue", group: "Apps" },
          { value: "nuxt", label: "Nuxt", group: "Sites", disabled: true },
        ];
      });
      const { input, status, visible, submitted, controller, listbox } = mountCombobox({ loadOptions });
      input.focus();
      expect(visible()).toHaveLength(3);
      type(input, "Vu");
      expect(listbox.textContent).toBe("Loading options");
      expect(key(input, "Enter").defaultPrevented).toBe(true);
      await vi.advanceTimersByTimeAsync(250);
      expect(loadOptions).toHaveBeenCalledExactlyOnceWith("Vu", expect.any(AbortSignal));
      expect(visible()).toEqual(["Vue", "Nuxt"]);
      expect(status()).toBe("2 results");
      key(input, "Enter");
      expect(submitted()).toEqual(["vue"]);
      expect(input.value).toBe("Vue");

      type(input, "bad");
      await vi.advanceTimersByTimeAsync(250);
      expect(listbox.textContent).toBe("Could not load the options");
      key(input, "Escape");
      key(input, "ArrowDown");
      expect(status()).toBe("Loading options");
      controller.destroy();
      expect(listbox.querySelectorAll("[role='option']")).toHaveLength(3);
    });

    it("keeps the labels of values that are not in the list any more", async () => {
      const loadOptions = async () => [{ value: "vue", label: "Vue" }];
      const { input, submitted, visible } = mountCombobox({ loadOptions }, { multiple: true });
      input.focus();
      type(input, "vu");
      await vi.advanceTimersByTimeAsync(250);
      key(input, "Enter");
      expect(submitted()).toEqual(["astro", "vue"]);
      expect(chipTexts()).toEqual(["Astro", "Vue"]);
      expect(visible()).toEqual(["Astro", "React", "Svelte"]);
    });
  });
});

describe("options loader", () => {
  it("waits for a pause and drops late answers of older queries", async () => {
    vi.useFakeTimers();
    const answers = new Map<string, (options: string[]) => void>();
    const signals: AbortSignal[] = [];
    const onChange = vi.fn();
    const loader = createOptionsLoader<string>({
      load: (query, signal) => {
        signals.push(signal);
        return new Promise((resolve) => answers.set(query, resolve));
      },
      onChange,
    });
    loader.search("a");
    loader.search("ab");
    await vi.advanceTimersByTimeAsync(250);
    expect([...answers.keys()]).toEqual(["ab"]);
    loader.search("abc");
    expect(signals[0]!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(250);
    answers.get("abc")!(["new"]);
    answers.get("ab")!(["old"]);
    await vi.advanceTimersByTimeAsync(0);
    expect(onChange).toHaveBeenLastCalledWith("loaded", ["new"]);
    loader.search("abcd");
    loader.search(" ");
    expect(onChange).toHaveBeenLastCalledWith("idle", []);
    await vi.advanceTimersByTimeAsync(1000);
    expect(answers.size).toBe(2);
  });
});

it("groups options by the first appearance of the heading", () => {
  const groups = groupComboboxOptions([
    { group: "B", id: 1 },
    { group: "A", id: 2 },
    { group: "B", id: 3 },
  ]);
  expect(groups.map(({ label, options }) => [label, options.map(({ id }) => id)])).toEqual([
    ["B", [1, 3]],
    ["A", [2]],
  ]);
});

describe("addTags", () => {
  it("trims, skips duplicates, and keeps the values that do not fit", () => {
    const result = addTags(["a"], " b , a,,c\nd", { max: 3, labels: tagsInputLabels });
    expect(result).toEqual({
      values: ["a", "b", "c"],
      rest: "d",
      error: "Add no more than 3.",
      announcement: "Added b, c. a is already added",
    });
  });
});

function mountTags(options: TagsInputControllerOptions = {}, attributes = "") {
  document.body.innerHTML = `
    <form>
      <div class="cf-tags-input" ${attributes}>
        <label for="topics">Topics</label>
        <div class="cf-chips"><input id="topics" required aria-describedby="hint" data-cf-tags-input-control></div>
        <select name="topics" multiple hidden data-cf-tags-input-value><option selected>Design</option></select>
        <div class="cf-field__hint" id="hint">Hint</div>
      </div>
    </form>
    <button id="outside">Outside</button>`;
  const root = document.querySelector<HTMLElement>(".cf-tags-input")!;
  const form = document.querySelector("form")!;
  return {
    root,
    form,
    input: document.querySelector<HTMLInputElement>("#topics")!,
    controller: createTagsInputController(root, options),
    submitted: () => new FormData(form).getAll("topics"),
    status: () => root.querySelector("[data-cf-tags-input-status]")!.textContent,
    error: () => root.querySelector("[role='alert']")?.textContent,
  };
}

describe("tags input controller", () => {
  it("adds values with Enter, a comma, a pasted list, and blur", () => {
    const onValueChange = vi.fn();
    const { input, submitted, status } = mountTags({ onValueChange });
    expect(key(input, "Enter").defaultPrevented).toBe(false);
    input.focus();
    type(input, "Code");
    expect(key(input, "Enter").defaultPrevented).toBe(true);
    expect(status()).toBe("Added Code");
    type(input, "Type,Mo");
    expect(input.value).toBe("Mo");
    input.setSelectionRange(2, 2);
    expect(paste(input, "tion, Color\nGrid").defaultPrevented).toBe(true);
    expect(input.value).toBe("");
    expect(paste(input, "One value").defaultPrevented).toBe(false);
    type(input, "Last");
    document.querySelector<HTMLElement>("#outside")!.focus();
    expect(submitted()).toEqual(["Design", "Code", "Type", "Motion", "Color", "Grid", "Last"]);
    expect(onValueChange).toHaveBeenLastCalledWith(submitted());
  });

  it("ignores duplicates and leaves Enter to the IME", () => {
    const { input, submitted, status } = mountTags();
    type(input, "Design");
    key(input, "Enter", { isComposing: true });
    expect(input.value).toBe("Design");
    key(input, "Enter");
    expect(input.value).toBe("");
    expect(submitted()).toEqual(["Design"]);
    expect(status()).toBe("Design is already added");
  });

  it("reports invalid values and the maximum, and blocks the form", () => {
    const validate = (value: string) => (value.length < 3 ? "Too short." : undefined);
    const { input, submitted, error, root } = mountTags(
      { validate },
      `data-max="2" data-max-label="Max {max}"`,
    );
    type(input, "ab,");
    expect(error()).toBe("Too short.");
    expect(input.value).toBe("ab");
    expect(input.validationMessage).toBe("Too short.");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(root.querySelector<HTMLElement>(".cf-field__hint")!.hidden).toBe(true);
    type(input, "abc");
    expect(error()).toBeUndefined();
    expect(input.getAttribute("aria-describedby")).toBe("hint");
    key(input, "Enter");
    type(input, "abcd");
    key(input, "Enter");
    expect(error()).toBe("Max 2");
    expect(submitted()).toEqual(["Design", "abc"]);
  });

  it("submits its values after a reset without changes", async () => {
    const { form, submitted } = mountTags();
    form.reset();
    await new Promise((resolve) => setTimeout(resolve));
    expect(submitted()).toEqual(["Design"]);
  });

  it("removes the last value, resets, and cleans up", async () => {
    const { input, form, submitted, root, controller } = mountTags();
    key(input, "Backspace");
    expect(submitted()).toEqual([]);
    expect(input.required).toBe(true);
    form.reset();
    await vi.waitFor(() => expect(submitted()).toEqual(["Design"]));
    expect(input.required).toBe(false);
    controller.destroy();
    expect(input.required).toBe(true);
    expect(root.querySelector("ul, [aria-live]")).toBeNull();
  });
});
