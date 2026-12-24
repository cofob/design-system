import { flushSync, mount, unmount, type Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Combobox, TagsInput } from "../../src/lib/index.js";

const frameworks = [
  { value: "astro", label: "Astro", group: "Sites" },
  { value: "react", label: "React", group: "Apps" },
  { value: "svelte", label: "Svelte", group: "Apps" },
];
const mounted: Record<string, unknown>[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>) {
  const form = document.createElement("form");
  document.body.append(form);
  mounted.push(mount(component, { target: form, props }));
  flushSync();
  return {
    form,
    input: form.querySelector<HTMLInputElement>("input:not([type='hidden'])")!,
    submitted: (name: string) => new FormData(form).getAll(name),
    status: () => form.querySelector("[aria-live]")!.textContent,
  };
}
const send = (element: Element, event: Event) => {
  element.dispatchEvent(event);
  flushSync();
};
const press = (element: Element, key: string, init: KeyboardEventInit = {}) =>
  send(element, new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  send(input, new Event("input", { bubbles: true }));
};
const button = (name: string) => document.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!;
const click = (element: HTMLElement) => {
  element.click();
  flushSync();
};

afterEach(async () => {
  for (const instance of mounted.splice(0)) await unmount(instance);
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe("Combobox", () => {
  it("selects, toggles, removes, and restores several values", async () => {
    const onValueChange = vi.fn();
    const { form, input, submitted, status } = show(Combobox, {
      label: "Frameworks",
      name: "framework",
      options: frameworks,
      defaultValue: ["astro"],
      multiple: true,
      required: true,
      onValueChange,
    });
    expect(input.required).toBe(false);
    input.focus();
    type(input, "sv");
    expect(status()).toBe("1 result");
    press(input, "Enter");
    expect(submitted("framework")).toEqual(["astro", "svelte"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["astro", "svelte"], [frameworks[0], frameworks[2]]);
    expect(input.value).toBe("");
    expect(status()).toBe("Added Svelte");
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(document.querySelector("[data-active]")?.textContent).toContain("Svelte");
    press(input, "Backspace", { repeat: true });
    press(input, "Backspace");
    expect(status()).toBe("Removed Svelte");
    click(button("Remove Astro"));
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(submitted("framework")).toEqual([]);
    form.reset();
    await vi.waitFor(() => expect(submitted("framework")).toEqual(["astro"]));
  });

  it("clears one value", () => {
    const onValueChange = vi.fn();
    const { input } = show(Combobox, {
      label: "Framework",
      options: frameworks,
      defaultValue: "react",
      clearable: true,
      onValueChange,
    });
    click(button("Clear"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("", { value: "", label: "" });
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(button("Clear")).toBeNull();
  });

  it("loads options, drops late answers, and shows errors", async () => {
    vi.useFakeTimers();
    const answers = new Map<string, { resolve: (options: unknown[]) => void; reject: () => void }>();
    const loadOptions = (query: string) =>
      new Promise((resolve, reject) => answers.set(query, { resolve, reject }));
    const { form, input } = show(Combobox, { label: "City", loadOptions, multiple: true });
    const listbox = form.querySelector("[role='listbox']")!;
    const search = async (value: string) => {
      type(input, value);
      expect(listbox.textContent).toContain("Loading options");
      await vi.advanceTimersByTimeAsync(250);
    };
    input.focus();
    flushSync();
    expect(input.getAttribute("aria-expanded")).toBe("false");
    await search("ta");
    await search("tal");
    answers.get("tal")!.resolve([{ value: "tll", label: "Tallinn" }]);
    answers.get("ta")!.resolve([{ value: "tmp", label: "Tampere" }]);
    await vi.advanceTimersByTimeAsync(0);
    flushSync();
    expect([...listbox.querySelectorAll("[role='option']")].map((item) => item.textContent?.trim())).toEqual([
      "Tallinn",
    ]);
    press(input, "Enter");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(button("Remove Tallinn")).not.toBeNull();
    await search("x");
    answers.get("x")!.reject();
    await vi.advanceTimersByTimeAsync(0);
    flushSync();
    expect(listbox.textContent).toContain("Could not load the options");
  });
});

describe("TagsInput", () => {
  it("adds, ignores duplicates, validates, removes, and resets", async () => {
    const onValueChange = vi.fn();
    const { form, input, submitted, status } = show(TagsInput, {
      label: "Topics",
      name: "topic",
      defaultValue: ["a"],
      max: 3,
      validate: (value: string) => (value === "bad" ? "Not allowed." : undefined),
      onValueChange,
    });
    type(input, "b");
    press(input, "Enter");
    type(input, "a,");
    expect(input.value).toBe("");
    expect(status()).toBe("a is already added");
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: { getData: () => "bad, c" } });
    send(input, paste);
    expect(submitted("topic")).toEqual(["a", "b", "c"]);
    expect(input.value).toBe("bad");
    expect(input.validationMessage).toBe("Not allowed.");
    type(input, "d");
    press(input, "Enter");
    expect(document.querySelector("[role='alert']")?.textContent).toBe("Add no more than 3.");
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
    click(button("Remove a"));
    expect(document.activeElement).toBe(button("Remove b"));
    form.reset();
    await vi.waitFor(() => expect(submitted("topic")).toEqual(["a"]));
    expect(input.value).toBe("");
  });
});
