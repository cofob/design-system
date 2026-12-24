import { flushSync, mount, tick, unmount, type Component } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { ChatThread, MessageComposer, type ChatMessage } from "../../src/lib/index.js";

let mounted: Record<string, unknown>[] = [];
afterEach(async () => {
  for (const component of mounted) await unmount(component);
  mounted = [];
  vi.useRealTimers();
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function show(component: Component<any, any, any>, props: Record<string, unknown>) {
  mounted.push(mount(component, { target: document.body, props }));
  flushSync();
}
const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const field = () => get<HTMLTextAreaElement>("textarea");
function type(text: string) {
  field().value = text;
  field().dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
}
async function enter(init: KeyboardEventInit = {}) {
  field().dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init }),
  );
  await tick();
  flushSync();
}

it("keeps the typing region and offers a retry for failed messages", () => {
  const failed: ChatMessage = { id: "1", author: "Jonas", text: "Hi", status: "failed" };
  const onRetry = vi.fn();
  const props = $state({ messages: [failed], typing: [] as string[], onRetry });
  show(ChatThread, props);
  const region = get(".cf-chat__typing");
  expect(region.children).toHaveLength(0);
  props.typing = ["Mira"];
  flushSync();
  expect(get(".cf-chat__typing")).toBe(region);
  expect(region.textContent).toBe("Mira is typing");
  get<HTMLButtonElement>(".cf-chat__retry").click();
  expect(onRetry.mock.calls[0]?.[0]).toMatchObject({ id: "1" });
  props.messages = [{ ...failed, status: "sending" }];
  flushSync();
  expect(get(".cf-chat__status").textContent).toBe("Sending");
  expect(document.activeElement).toBe(get(".cf-chat__row"));
});

it("sends the trimmed message, clears the field, and ignores empty messages", async () => {
  const onSend = vi.fn();
  show(MessageComposer, { onSend });
  type("  ");
  await enter();
  get<HTMLButtonElement>("button").click();
  expect(document.activeElement).toBe(field());
  type(" Hi ");
  await enter({ shiftKey: true });
  await enter({ isComposing: true });
  expect(onSend).not.toHaveBeenCalled();
  await enter();
  expect(onSend).toHaveBeenCalledExactlyOnceWith("Hi");
  expect(field().value).toBe("");
});

it("keeps the text while it is pending and when the result is false", async () => {
  let settle: (sent: boolean) => void = () => {};
  const onSend = vi.fn(() => new Promise<boolean>((resolve) => (settle = resolve)));
  show(MessageComposer, { defaultValue: "Hi", onSend });
  await enter();
  expect(get("form").getAttribute("aria-busy")).toBe("true");
  expect(field().readOnly).toBe(true);
  await enter();
  expect(onSend).toHaveBeenCalledOnce();
  settle(false);
  await vi.waitFor(() => expect(get("form").hasAttribute("aria-busy")).toBe(false));
  expect(field().value).toBe("Hi");
  await enter();
  settle(true);
  await vi.waitFor(() => expect(field().value).toBe(""));
});

it("submits natively without onSend and follows a form reset", async () => {
  vi.useFakeTimers();
  const data = vi.fn();
  show(MessageComposer, {
    name: "question",
    defaultValue: "Hi",
    onsubmit: (event: SubmitEvent) => {
      event.preventDefault();
      data(new FormData(event.target as HTMLFormElement).get("question"));
    },
  });
  type("Changed");
  await enter();
  expect(data).toHaveBeenCalledExactlyOnceWith("Changed");
  get<HTMLFormElement>("form").reset();
  vi.runAllTimers();
  flushSync();
  expect(field().value).toBe("Hi");
});
