import { readFileSync } from "node:fs";
import { flushSync, hydrate, mount, unmount, type Component } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Navbar, NumberField, RadioGroup, Select, Sidebar, TabNav, TagsInput } from "../../src/lib/index.js";
import { hydrated } from "../hydrated.js";
import ReleaseReviewFixture from "./ReleaseReviewFixture.svelte";

let mounted: Record<string, unknown>[] = [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = Component<any, any, any>;
function show(component: AnyComponent, props: Record<string, unknown> = {}, target: Element = document.body) {
  const instance = mount(component, { target, props }) as Record<string, unknown>;
  mounted.push(instance);
  flushSync();
  return instance;
}
const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = <T extends Element = HTMLElement>(selector: string) => [
  ...document.querySelectorAll<T>(selector),
];
const form = () => document.body.appendChild(document.createElement("form"));
async function reset() {
  get<HTMLFormElement>("form").reset();
  await new Promise((resolve) => setTimeout(resolve));
  flushSync();
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(async () => {
  for (const instance of mounted) await unmount(instance);
  mounted = [];
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

it("RadioGroup reports a Radio in its children and restores its default on form reset", async () => {
  const onValueChange = vi.fn();
  const fixture = show(ReleaseReviewFixture, { onValueChange });
  const checked = () => all<HTMLInputElement>("input[type=radio]").map((radio) => radio.checked);
  all("input[type=radio]")[1]!.click();
  flushSync();
  expect((fixture.getValue as () => string)()).toBe("date");
  expect(onValueChange.mock.calls).toEqual([["date"]]);

  await reset();
  expect(checked()).toEqual([true, false]);
  expect((fixture.getValue as () => string)()).toBe("none");
  expect(onValueChange.mock.calls).toEqual([["date"], ["none"]]);
});

it("RadioGroup reports a radio of its options once and marks an error for assistive technology", () => {
  const onValueChange = vi.fn();
  const options = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
  show(RadioGroup, { name: "plan", label: "Plan", options, error: "Choose a plan", onValueChange });
  all("input")[1]!.click();
  expect(onValueChange.mock.calls).toEqual([["b"]]);
  expect(get("fieldset").getAttribute("aria-invalid")).toBe("true");
});

it.each([
  ["the placeholder", { placeholder: "Select a role" }, ""],
  ["the default value", { defaultValue: "viewer" }, "viewer"],
  ["the first value", { value: "viewer" }, "viewer"],
])("Select restores %s on form reset", async (_, props, initial) => {
  const options = [
    { value: "editor", label: "Editor" },
    { value: "viewer", label: "Viewer" },
    { value: "owner", label: "Owner" },
  ];
  show(Select, { label: "Role", options, ...props }, form());
  const select = get<HTMLSelectElement>("select");
  select.value = "owner";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  flushSync();
  expect(select.value).toBe("owner");
  await reset();
  expect(select.value).toBe(initial);
});

it("EmojiPicker updates the tab stops when its groups change in place", () => {
  const fixture = show(ReleaseReviewFixture);
  const search = get<HTMLInputElement>("[data-cf-emoji-search]");
  search.value = "cat";
  search.dispatchEvent(new Event("input"));
  (fixture.addItem as () => void)();
  flushSync();
  const items = all(".cf-emoji-picker__item");
  expect(items.map((item) => item.tabIndex)).toEqual([0, -1]);
  expect(items.map((item) => item.hidden)).toEqual([false, true]);
});

it("Sidebar, TabNav, Navbar, and TagsInput accept equal entries", () => {
  const links = [
    { href: "#", label: "First" },
    { href: "#", label: "Second" },
  ];
  show(Sidebar, { groups: [{ id: "all", links }] });
  show(TabNav, { label: "Pages", links });
  show(Navbar, { links });
  expect(all(".cf-sidebar__link, .cf-tabs__tab, .cf-navbar__link")).toHaveLength(6);
  show(TagsInput, { label: "Tags", name: "tags", value: ["css", "css"] });
  expect(all(".cf-chips__item")).toHaveLength(2);
  expect(all("input[type=hidden]")).toHaveLength(2);
});

describe("what a person did before hydration", () => {
  /** Hydrates the markup from `hydration.test.ts` after `change`. */
  function hydrateAfter(
    name: keyof typeof hydrated,
    change: () => void,
    props: Record<string, unknown> = {},
  ) {
    const target = document.body.appendChild(document.createElement("div"));
    target.innerHTML = readFileSync(`${import.meta.dirname}/../server-markup/${name}.txt`, "utf8");
    change();
    const [component, serverProps] = hydrated[name];
    mounted.push(
      hydrate(component, { target, props: { ...serverProps, ...props } }) as Record<string, unknown>,
    );
    flushSync();
  }

  it("stays in MessageComposer and is reported", () => {
    const onValueChange = vi.fn();
    hydrateAfter("MessageComposer", () => (get<HTMLTextAreaElement>("textarea").value = "Hello"), {
      onValueChange,
    });
    expect(get<HTMLTextAreaElement>("textarea").value).toBe("Hello");
    expect(onValueChange.mock.calls).toEqual([["Hello"]]);
    expect(get("[data-cf-message-send]").hasAttribute("aria-disabled")).toBe(false);
  });

  it("stays in Disclosure and is reported", () => {
    const onOpenChange = vi.fn();
    hydrateAfter("Disclosure", () => (get<HTMLDetailsElement>("details").open = true), { onOpenChange });
    expect(get<HTMLDetailsElement>("details").open).toBe(true);
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    get("summary").click();
    flushSync();
    expect(get<HTMLDetailsElement>("details").open).toBe(false);
  });

  it("stays in NumberField, inside its limits, and is reported", () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    hydrateAfter("NumberField", () => (get<HTMLInputElement>("input").value = "9"), {
      onValueChange,
      onValueCommit,
    });
    expect(get<HTMLInputElement>("input").value).toBe("5");
    expect(onValueChange.mock.calls).toEqual([[5]]);
    expect(onValueCommit.mock.calls).toEqual([[5]]);
  });

  it("stays in Select", () => {
    hydrateAfter("Select", () => (get<HTMLSelectElement>("select").value = "viewer"));
    expect(get<HTMLSelectElement>("select").value).toBe("viewer");
  });

  it("reports nothing without a change", () => {
    const report = vi.fn();
    const callbacks = { onValueChange: report, onValueCommit: report, onOpenChange: report };
    for (const name of ["MessageComposer", "Disclosure", "NumberField", "Select"] as const) {
      hydrateAfter(name, () => {}, callbacks);
      document.body.innerHTML = "";
    }
    expect(report).not.toHaveBeenCalled();
  });

  it("does not take the state of another element with the same ID", () => {
    show(NumberField, { id: "guests", label: "Guests", defaultValue: 1 });
    get<HTMLInputElement>("input").value = "4";
    const onValueChange = vi.fn();
    show(NumberField, { id: "guests", label: "Guests", defaultValue: 2, onValueChange });
    expect(all<HTMLInputElement>("input")[1]!.value).toBe("2");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
