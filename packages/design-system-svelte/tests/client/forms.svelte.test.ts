import { createRawSnippet, flushSync, mount, tick, unmount, type Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AnimatedSticker,
  AnimatedStickerToggle,
  AudioPlayer,
  Avatar,
  ChatThread,
  Checkbox,
  CircularProgress,
  CodeBlock,
  Combobox,
  Field,
  FileUpload,
  IconButton,
  Link,
  Pagination,
  Progress,
  Radio,
  RadioGroup,
  SearchResultCard,
  Select,
  Slider,
  Stepper,
  Switch,
  TerminalCodeBlock,
  Textarea,
  TextField,
} from "../../src/lib/index.js";

const frameworks = [
  { value: "astro", label: "Astro" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte" },
];
const mounted: Record<string, unknown>[] = [];

function show<Props extends Record<string, unknown>>(
  // Component prop types are contravariant, so a shared helper has to accept any of them.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any, any, any>,
  props: Props,
  target: HTMLElement = document.body,
) {
  const instance = mount(component, { target, props });
  mounted.push(instance);
  flushSync();
  return instance;
}

function form(): HTMLFormElement {
  const element = document.createElement("form");
  document.body.append(element);
  return element;
}

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const submitted = (element: HTMLFormElement, name: string) => new FormData(element).get(name);
const press = (element: Element, key: string, init: KeyboardEventInit = {}) => {
  element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  flushSync();
};
const type = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const click = (element: Element, init: MouseEventInit = {}) => {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  flushSync();
};
const describedBy = (element: Element) =>
  (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent?.trim())
    .filter(Boolean);

afterEach(async () => {
  for (const instance of mounted.splice(0)) await unmount(instance);
  document.body.replaceChildren();
  document.documentElement.removeAttribute("data-cf-animated-stickers");
  // Node may expose an unavailable localStorage in place of the jsdom one.
  globalThis.localStorage?.clear();
  vi.restoreAllMocks();
});

describe("labelled controls", () => {
  it.each([
    ["TextField", TextField, "input"],
    ["Textarea", Textarea, "textarea"],
    ["Select", Select, "select"],
  ])("names %s by its label only and describes it separately", (_, component, selector) => {
    show(component, { label: "Email", description: "Never shared" });
    const control = get<HTMLInputElement>(selector);
    expect(Array.from(control.labels!, (label) => label.textContent)).toEqual(["Email"]);
    expect(describedBy(control)).toEqual(["Never shared"]);
  });

  it("derives Field description ids from forId", () => {
    show(Field, { label: "Slug", forId: "slug", error: "Taken" });
    expect(get(".cf-field__error").id).toBe("slug-error");
  });

  it("selects the first option without a placeholder and the placeholder with one", () => {
    show(Select, { options: frameworks });
    expect(get<HTMLSelectElement>("select").value).toBe("astro");
    document.body.replaceChildren();
    show(Select, { options: frameworks, placeholder: "Choose" });
    expect(get<HTMLSelectElement>("select").selectedOptions[0]?.textContent).toBe("Choose");
  });

  it("resolves the reported mixed state once the checkbox is activated", () => {
    const onchange = vi.fn();
    show(Checkbox, { label: "All", indeterminate: true, onchange });
    const input = get<HTMLInputElement>("input");
    expect(input.getAttribute("aria-checked")).toBe("mixed");
    input.click();
    flushSync();
    expect(input.getAttribute("aria-checked")).toBe("true");
    expect(get("label").dataset.state).toBe("checked");
    expect(onchange).toHaveBeenCalledTimes(1);
  });

  it("describes a switch that names itself by label only", () => {
    show(Switch, { label: "Sync", description: "Every hour" });
    expect(describedBy(get("input"))).toEqual(["Every hour"]);
  });
});

describe("Combobox", () => {
  it("gives symbolic values distinct option ids", () => {
    show(Combobox, {
      label: "Language",
      options: [
        { value: "c++", label: "C++" },
        { value: "c#", label: "C#" },
      ],
    });
    const ids = Array.from(document.querySelectorAll("[role='option']"), (option) => option.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("keeps the selection on Enter, ignores IME input, and reopens on the first option", () => {
    const onValueChange = vi.fn();
    show(Combobox, { label: "Framework", options: frameworks, defaultValue: "svelte", onValueChange });
    const input = get<HTMLInputElement>("[role='combobox']");
    input.focus();
    flushSync();
    press(input, "Enter", { isComposing: true });
    expect(input.getAttribute("aria-expanded")).toBe("true");
    press(input, "Enter");
    expect(input.value).toBe("Svelte");
    expect(onValueChange.mock.calls.every(([value]) => value === "svelte")).toBe(true);
    click(input);
    expect(input.getAttribute("aria-expanded")).toBe("true");
  });

  it("clears, reverts, disables, and resets its submitted value", async () => {
    const element = form();
    const onValueChange = vi.fn();
    show(
      Combobox,
      {
        label: "Framework",
        name: "framework",
        options: frameworks,
        defaultValue: "svelte",
        onValueChange,
      },
      element,
    );
    const input = get<HTMLInputElement>("[role='combobox']");
    input.focus();
    type(input, "sve nonsense");
    input.blur();
    flushSync();
    expect(input.value).toBe("Svelte");
    type(input, "");
    expect(submitted(element, "framework")).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith("", { value: "", label: "" });

    element.reset();
    await vi.waitFor(() => expect(submitted(element, "framework")).toBe("svelte"));
    expect(input.value).toBe("Svelte");
  });

  it("does not submit while disabled", () => {
    const element = form();
    show(Combobox, { label: "F", name: "f", options: frameworks, value: "astro", disabled: true }, element);
    expect(submitted(element, "f")).toBeNull();
  });
});

describe("Slider", () => {
  it("composes the consumer input handler, descriptions, clamping, and spoken value", () => {
    const oninput = vi.fn();
    show(Slider, {
      label: "Volume",
      min: 10,
      max: 50,
      hint: "Arrow keys",
      "aria-describedby": "extra",
      formatValue: (value: number) => `${value}%`,
      oninput,
    });
    const input = get<HTMLInputElement>("input");
    expect(get("output").textContent).toBe("10%");
    expect(input.getAttribute("aria-valuetext")).toBe("10%");
    expect(input.getAttribute("aria-describedby")).toMatch(/^extra .+-hint$/);
    type(input, "20");
    expect(oninput).toHaveBeenCalledTimes(1);
    expect(get("output").textContent).toBe("20%");
  });

  it("restores its initial value on form reset", async () => {
    const element = form();
    show(Slider, { label: "Volume", name: "volume", value: 40 }, element);
    type(get<HTMLInputElement>("input"), "80");
    expect(submitted(element, "volume")).toBe("80");
    element.reset();
    await vi.waitFor(() => expect(get("output").textContent).toBe("40"));
    expect(submitted(element, "volume")).toBe("40");
  });
});

it("restores the initial RadioGroup choice on form reset", async () => {
  const element = form();
  show(RadioGroup, { name: "f", label: "Framework", options: frameworks, defaultValue: "react" }, element);
  get<HTMLInputElement>("input[value='svelte']").click();
  flushSync();
  expect(submitted(element, "f")).toBe("svelte");
  element.reset();
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(submitted(element, "f")).toBe("react");
});

describe("FileUpload", () => {
  const png = new File(["a"], "a.png", { type: "image/png" });
  const exe = new File(["b"], "b.exe", { type: "application/x-msdownload" });
  const pick = (files: File[]) => {
    const input = get<HTMLInputElement>("input[type='file']");
    Object.defineProperty(input, "files", { configurable: true, value: files, writable: true });
    input.dispatchEvent(new Event("change", { bubbles: true }));
    flushSync();
  };

  it("keeps the current file when a replacement is rejected", () => {
    show(FileUpload, { label: "Avatar", accept: "image/*,", defaultFiles: [png] });
    pick([exe]);
    expect(get(".cf-file-upload__file").textContent).toContain("a.png");
    pick([new File(["c"], "unknown")]);
    expect(get(".cf-file-upload__file").textContent).toContain("a.png");
  });

  it("runs consumer drop handlers without losing the dropped files", () => {
    const ondrop = vi.fn();
    show(FileUpload, { label: "Files", ondrop });
    const event = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: { files: [png] } });
    get(".cf-file-upload").dispatchEvent(event);
    flushSync();
    expect(ondrop).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    expect(get(".cf-file-upload__file").textContent).toContain("a.png");
  });

  it("keeps focus in the field after removing a file", () => {
    show(FileUpload, { label: "Files", defaultFiles: [png] });
    click(get(".cf-file-upload__remove"));
    expect(document.activeElement).toBe(get("input[type='file']"));
  });
});

describe("Pagination", () => {
  const labels = () =>
    Array.from(get("nav").children, (element) => element.textContent!.trim()).filter(
      (label) => label !== "Previous" && label !== "Next",
    );

  it.each([
    [{ totalPages: 0 }, []],
    [{ totalPages: 1 }, ["1"]],
    [{ totalPages: 7, page: 4 }, ["1", "2", "3", "4", "5", "6", "7"]],
    [{ totalPages: 20, page: 10 }, ["1", "…", "9", "10", "11", "…", "20"]],
  ])("generates pages for %j", (props, expected) => {
    show(Pagination, props);
    expect(labels()).toEqual(expected);
  });

  it("steps back into range from a stale page", () => {
    const onPageChange = vi.fn();
    show(Pagination, { page: 9, totalPages: 3, onPageChange });
    click(get("nav").firstElementChild!);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("links Previous and Next from item hrefs and leaves modified clicks alone", async () => {
    const onPageChange = vi.fn();
    const items = [1, 2, 3, 4].map((page) => ({ page, href: `#${page}` }));
    show(Pagination, { items, page: 2, onPageChange });
    const next = get("nav").lastElementChild!;
    expect(next.getAttribute("href")).toBe("#3");
    click(next, { ctrlKey: true });
    expect(onPageChange).not.toHaveBeenCalled();
    click(next);
    await tick();
    // The browser follows the link after handlers and microtasks have run.
    expect(next.getAttribute("href")).toBe("#3");
    await vi.waitFor(() => expect(get("[aria-current='page']").textContent).toBe("3"));
  });
});

it("announces complete steps and exposes disabled ones", () => {
  const items = [
    { id: "a", label: "Account" },
    { id: "b", label: "Details" },
    { id: "c", label: "Review", disabled: true },
  ];
  show(Stepper, { items, currentStep: "b", onStepChange: () => undefined });
  const buttons = document.querySelectorAll<HTMLButtonElement>("button.cf-stepper__trigger");
  expect(buttons[0]!.textContent).toContain("Completed");
  expect(buttons[1]!.textContent).not.toContain("Completed");
  expect(buttons[2]!.disabled).toBe(true);
});

it("normalizes progress and speaks a custom circular value", () => {
  show(Progress, { value: Number.NaN });
  expect(get(".cf-progress__value").textContent).toBe("0%");
  show(Progress, { value: 50, max: 0 });
  expect(document.querySelectorAll("progress")[1]!.value).toBe(50);
  show(CircularProgress, {
    value: 3,
    max: 5,
    label: "Files",
    formatValue: (_: number, value: number, max: number) => `${value} of ${max}`,
  });
  expect(get("[role='progressbar']").getAttribute("aria-valuetext")).toBe("3 of 5");
});

it("adopts media state that changed before hydration or outside the controls", () => {
  vi.spyOn(HTMLMediaElement.prototype, "duration", "get").mockReturnValue(3725);
  show(AudioPlayer, { src: "/a.ogg", audioProps: { muted: true } });
  expect(get(".cf-audio-player__time").textContent).toBe("0:00 / 1:02:05");
  expect(get(".cf-audio-player").dataset.muted).toBe("true");
  const audio = get<HTMLAudioElement>("audio");
  audio.muted = false;
  audio.dispatchEvent(new Event("volumechange"));
  flushSync();
  expect(get(".cf-audio-player").dataset.muted).toBe("false");
});

it("keeps independent uncontrolled sticker toggles in sync after both were used", () => {
  show(AnimatedStickerToggle, {});
  show(AnimatedStickerToggle, {});
  const [first, second] = document.querySelectorAll<HTMLInputElement>("input");
  first!.click();
  flushSync();
  expect(second!.checked).toBe(false);
  second!.click();
  flushSync();
  expect(first!.checked).toBe(true);
});

it("reloads an animated sticker when its source changes", () => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
  vi.spyOn(HTMLMediaElement.prototype, "load").mockReturnValue();
  const props = $state({ sticker: { src: "/one.webm", width: 1, height: 1 }, alt: "One" });
  show(AnimatedSticker, props);
  expect(get("video").getAttribute("src")).toBe("/one.webm");
  props.sticker = { src: "/two.webm", width: 1, height: 1 };
  flushSync();
  expect(get("video").getAttribute("src")).toBe("/two.webm");
});

it("exposes one region per labelled code block and none otherwise", () => {
  const entries = [{ command: "a", output: "b" }];
  show(CodeBlock, { code: "a", language: "css" });
  show(TerminalCodeBlock, { entries });
  expect(document.querySelectorAll("[role='region']")).toHaveLength(0);
  show(CodeBlock, { code: "a", language: "css", "aria-label": "Theme" });
  show(TerminalCodeBlock, { entries, label: "Install" });
  const regions = document.querySelectorAll("[role='region']");
  expect(Array.from(regions, (region) => region.getAttribute("aria-label"))).toEqual(["Theme", "Install"]);
  expect(regions[0]!.matches(".cf-code-block__pre")).toBe(true);
});

it("reflects Link and IconButton appearance and announces external links", () => {
  const children = createRawSnippet(() => ({ render: () => "<span>guide</span>" }));
  show(Link, { href: "/guide", quiet: true, underline: "none", children });
  show(Link, { href: "https://example.com", external: true, children });
  const [guide, external] = document.querySelectorAll("a");
  expect(guide!.textContent).toBe("guide");
  expect(guide!.dataset).toMatchObject({ quiet: "true", underline: "none" });
  expect(external!.textContent).toBe("guide ↗ (opens in a new tab)");
  expect(external!.hasAttribute("data-underline")).toBe(false);
  show(IconButton, { label: "Archive", tone: "success" });
  show(IconButton, { label: "Delete", variant: "danger", tone: "success" });
  const buttons = Array.from(document.querySelectorAll("button"), (button) => button.dataset.tone);
  expect(buttons).toEqual(["success", "danger"]);
});

it("claims its copy buttons once mounted", () => {
  show(CodeBlock, { code: "a" });
  show(TerminalCodeBlock, { entries: [{ command: "a" }] });
  expect(document.querySelectorAll("button[data-cf-copy-managed='true']")).toHaveLength(2);
});

it("renders repeated tags and emoji initials", () => {
  show(SearchResultCard, { result: { title: "Post", href: "/", tags: ["css", "css"] } });
  expect(document.querySelectorAll(".cf-tag")).toHaveLength(2);
  show(Avatar, { name: "🦊 Fox" });
  expect(get(".cf-avatar").textContent?.trim()).toBe("🦊F");
  show(ChatThread, { messages: [{ id: "1", author: "🦊 Fox", text: "Hi" }] });
  expect(get(".cf-chat__avatar").textContent).toBe("🦊F");
});

it("applies default values and restores them on form reset", async () => {
  const element = form();
  show(TextField, { name: "name", defaultValue: "Mira" }, element);
  show(Textarea, { name: "note", defaultValue: "Hello" }, element);
  show(Select, { name: "framework", options: frameworks, defaultValue: "svelte" }, element);
  show(Checkbox, { name: "drafts", value: "yes", defaultChecked: true }, element);
  show(Switch, { name: "backup", value: "yes", defaultChecked: true }, element);
  show(Radio, { name: "format", value: "csv", defaultChecked: true }, element);
  const values = () => Object.fromEntries(new FormData(element));
  const initial = {
    name: "Mira",
    note: "Hello",
    framework: "svelte",
    drafts: "yes",
    backup: "yes",
    format: "csv",
  };
  expect(values()).toEqual(initial);

  const input = element.querySelector<HTMLInputElement>("[name=name]")!;
  input.value = "Jonas";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  element.querySelector<HTMLInputElement>("[name=drafts]")!.click();
  flushSync();
  expect(values()).toMatchObject({ name: "Jonas" });
  element.reset();
  await new Promise((resolve) => setTimeout(resolve));
  flushSync();
  expect(values()).toMatchObject({ name: "Mira", drafts: "yes" });
});
