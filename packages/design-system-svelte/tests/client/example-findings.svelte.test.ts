import { createRawSnippet, flushSync, mount, tick, unmount, type Component } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import {
  Button,
  ChatThread,
  Checkbox,
  IconButton,
  MessageComposer,
  Meter,
  Select,
  Slider,
  Stack,
  Switch,
  Table,
  Tabs,
  type ChatMessage,
} from "../../src/lib/index.js";

let mounted: Record<string, unknown>[] = [];
afterEach(async () => {
  for (const component of mounted) await unmount(component);
  mounted = [];
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>) {
  mounted.push(mount(component, { target: document.body, props }));
  flushSync();
}
const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const children = createRawSnippet(() => ({ render: () => "<span>Go</span>" }));

it("renders Button and IconButton as links", () => {
  const onclick = vi.fn((event: Event) => event.preventDefault());
  const props = $state({ href: "/a/", disabled: false, onclick, children });
  show(Button, props);
  const link = get("a.cf-button");
  expect(link.getAttribute("href")).toBe("/a/");
  expect(link.hasAttribute("type")).toBe(false);
  link.click();
  expect(onclick).toHaveBeenCalledTimes(1);

  props.disabled = true;
  flushSync();
  expect(link.hasAttribute("href")).toBe(false);
  expect(link.hasAttribute("disabled")).toBe(false);
  expect(link.getAttribute("role")).toBe("link");
  expect(link.getAttribute("aria-disabled")).toBe("true");
  link.click();
  expect(onclick).toHaveBeenCalledTimes(1);

  show(IconButton, { href: "/b/", label: "Settings", loading: true, children });
  const loading = get("a.cf-icon-button");
  expect(loading.getAttribute("aria-busy")).toBe("true");
  expect(loading.getAttribute("tabindex")).toBe("0");
  expect(loading.hasAttribute("href")).toBe(false);
});

it("shows the error of Checkbox and Switch outside of the label", () => {
  show(Checkbox, { label: "Terms", error: "Accept the terms." });
  show(Switch, { label: "News", error: "Own error" });
  for (const input of document.querySelectorAll("input")) {
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const error = document.getElementById(input.getAttribute("aria-describedby")!)!;
    expect(error.getAttribute("role")).toBe("alert");
    expect(error.closest("label")).toBeNull();
  }
});

it("gives a message to its body snippet and its ID to the row", () => {
  const body = createRawSnippet<[ChatMessage]>((message) => ({
    render: () => `<b>${message().id} by ${message().author}</b>`,
  }));
  show(ChatThread, { label: "Chat", messages: [{ id: "m1", author: "Mira", body }] });
  expect(get('[data-message-id="m1"] b').textContent).toBe("m1 by Mira");
});

it("sends an empty message only with allowEmpty and gives the textarea", async () => {
  const onSend = vi.fn();
  let input: HTMLTextAreaElement | undefined;
  const props = $state({
    label: "Message",
    onSend,
    allowEmpty: false,
    get input() {
      return input;
    },
    set input(value) {
      input = value;
    },
  });
  show(MessageComposer, props);
  expect(input).toBe(get("textarea"));
  const enter = async () => {
    input!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await tick();
  };
  await enter();
  expect(onSend).not.toHaveBeenCalled();
  props.allowEmpty = true;
  flushSync();
  expect(input!.required).toBe(false);
  await enter();
  expect(onSend).toHaveBeenCalledWith("");
});

it("names the table and passes the layout options", () => {
  show(Table, { label: "Ports", verticalAlign: "middle", children: undefined });
  expect(get("table").getAttribute("aria-label")).toBe("Ports");
  expect(get("table").dataset.verticalAlign).toBe("middle");
  expect(get(".cf-table-container").getAttribute("role")).toBe("group");
  show(Stack, { as: "ul" });
  expect(get(".cf-stack").tagName).toBe("UL");
  show(Meter, { label: "Disk", value: 5, low: 20, high: 80, showThresholds: false });
  expect(get(".cf-meter__threshold")).toBeNull();
  show(Select, { label: "Zone", class: "narrow", options: [] });
  expect(get(".narrow").className).toContain("cf-select");
  show(Slider, { label: "Opacity", layout: "inline" });
  expect(get(".cf-slider").dataset.layout).toBe("inline");
  show(Tabs, { tabs: [{ id: "a", label: "A", content: "Text" }], scrollable: true });
  expect(get(".cf-tabs").dataset.scrollable).toBe("true");
});
