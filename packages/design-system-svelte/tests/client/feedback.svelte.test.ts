import { flushSync, mount, unmount } from "svelte";
import { get } from "svelte/store";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toast, toasts } from "../../src/lib/index.js";
import Fixture from "./FeedbackFixture.svelte";

let app: Record<string, unknown>;
const show = (props: { task?: (signal: AbortSignal) => Promise<string> } = {}) => {
  app = mount(Fixture, { target: document.body, props });
  flushSync();
};
const click = (id: string) => {
  document.querySelector<HTMLElement>(`#${id}`)!.click();
  flushSync();
};
const titles = () =>
  Array.from(document.querySelectorAll(".cf-toast-viewport"), (list) =>
    Array.from(list.querySelectorAll(".cf-toast__title"), (title) => title.textContent!.trim()),
  );
const advance = async (time: number) => {
  await vi.advanceTimersByTimeAsync(time);
  flushSync();
};

beforeEach(() => vi.useFakeTimers());
afterEach(async () => {
  await unmount(app);
  vi.useRealTimers();
  document.body.innerHTML = "";
});

it("shows toasts in every viewport of the nearest provider", () => {
  show();
  click("second");
  expect(titles()).toEqual([[], ["second"], ["second"]]);
  expect(document.querySelectorAll('[aria-label="Close message"]')).toHaveLength(1);
  click("first");
  flushSync(() => void toast("global", { duration: 0 }));
  expect(titles()).toEqual([["first", "global"], ["second"], ["second"]]);
});

it("updates a toast in place and starts its timer after the change", async () => {
  show();
  let finish = (_error: Error) => {};
  const task = new Promise<string>((_, reject) => (finish = reject));
  const result = toast.promise(task, {
    pending: { title: "Saving", description: "Draft" },
    success: "Saved",
    error: (error) => ({ title: "Not saved", action: { label: String(error), onClick: () => {} } }),
  });
  flushSync();
  await advance(10_000);
  const node = document.querySelector(".cf-toast")!;
  expect(node.querySelector(".cf-spinner")).not.toBeNull();
  expect(node.textContent).toContain("Draft");
  finish(new Error("Down"));
  await expect(result).rejects.toThrow("Down");
  await advance(0);
  expect(document.querySelector("[role=alert]")).toBe(node);
  expect(node.textContent).not.toContain("Draft");
  expect(node.querySelector(".cf-toast__action")!.textContent).toBe("Error: Down");
  await advance(5500);
  expect(get(toasts)).toHaveLength(0);
});

it("polls while the component is mounted and enabled", async () => {
  const signals: AbortSignal[] = [];
  const task = vi.fn((signal: AbortSignal) => {
    signals.push(signal);
    if (signals.length === 2) return Promise.reject(new Error("Down"));
    return signals.length > 3 ? new Promise<string>(() => {}) : Promise.resolve(`result ${signals.length}`);
  });
  show({ task });
  const state = () => document.querySelector("output")!.textContent;
  expect(state()).toBe("none ok loading");
  await advance(0);
  expect(state()).toBe("result 1 ok idle");
  await advance(1000);
  expect(state()).toBe("result 1 failed idle");
  click("refresh");
  await advance(0);
  expect(state()).toBe("result 3 ok idle");
  click("refresh");
  expect(state()).toBe("result 3 ok loading");
  click("stop");
  expect(signals[3]!.aborted).toBe(true);
  expect(state()).toBe("result 3 ok idle");
  await advance(5000);
  expect(task).toHaveBeenCalledTimes(4);
});
