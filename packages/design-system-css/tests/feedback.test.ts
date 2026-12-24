import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPolling, createToastController } from "../src/index.js";

let hidden = false;
const setHidden = (value: boolean) => {
  hidden = value;
  document.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.useFakeTimers();
  hidden = false;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("toast updates", () => {
  function setup() {
    document.body.innerHTML = `<div id="viewport" data-close-label="Close message"></div>`;
    const viewport = document.querySelector<HTMLElement>("#viewport")!;
    return { viewport, ...createToastController(viewport) };
  }

  it("keeps a pending toast and starts the timer after the change", () => {
    const { viewport, toast } = setup();
    const id = toast({ title: "Uploading", description: "1 of 2", pending: true, duration: 100 });
    const node = viewport.firstElementChild!;
    vi.advanceTimersByTime(10_000);
    expect(toast.update(id, { description: "2 of 2" })).toBe(true);
    expect(node.textContent).toContain("Uploading2 of 2");
    vi.advanceTimersByTime(10_000);
    toast.update(id, { title: "Uploaded", description: undefined, pending: false });
    expect(viewport.firstElementChild).toBe(node);
    expect(node.querySelector(".cf-toast__title")!.textContent).toBe("Uploaded");
    expect(node.querySelector(".cf-toast__description, .cf-spinner")).toBeNull();
    expect(node.querySelector(".cf-toast__close")!.getAttribute("aria-label")).toBe("Close message");
    vi.advanceTimersByTime(100);
    expect(viewport.childElementCount).toBe(0);
    expect(toast.update(id, { title: "Late" })).toBe(false);
  });

  it("follows a promise and leaves the rejection to the caller", async () => {
    const { viewport, toast } = setup();
    const error = new Error("No space");
    const task = Promise.reject(error);
    const messages = { pending: "Saving", success: "Saved", error: (reason: unknown) => String(reason) };
    expect(toast.promise(task, messages)).toBe(task);
    expect(viewport.querySelector("[role=status] .cf-spinner")).not.toBeNull();
    await expect(task).rejects.toBe(error);
    expect(viewport.querySelectorAll("[role=alert]")).toHaveLength(1);
    expect(viewport.textContent).toContain("Error: No space");
    vi.advanceTimersByTime(5000);
    expect(viewport.childElementCount).toBe(0);
  });
});

describe("createPolling", () => {
  it("waits for the end of a call, then for the interval", async () => {
    let finish = (_value: number) => {};
    const task = vi.fn(() => new Promise<number>((resolve) => (finish = resolve)));
    const onData = vi.fn();
    const polling = createPolling(task, { interval: 1000, onData });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(5000);
    expect(task).toHaveBeenCalledTimes(1);
    finish(7);
    await vi.advanceTimersByTimeAsync(999);
    expect(onData).toHaveBeenCalledExactlyOnceWith(7);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(2);
    polling.destroy();
  });

  it("goes slower after errors and recovers", async () => {
    let fail = true;
    const task = vi.fn(() => (fail ? Promise.reject(new Error("Down")) : Promise.resolve(1)));
    const onError = vi.fn();
    const polling = createPolling(task, { interval: 1000, onError });
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(1999);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(2);
    fail = false;
    await vi.advanceTimersByTimeAsync(4000);
    expect(task).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(1000);
    expect(task).toHaveBeenCalledTimes(4);
    expect(onError).toHaveBeenCalledTimes(2);
    polling.destroy();
  });

  it("pauses while the page is hidden", async () => {
    hidden = true;
    const task = vi.fn(() => Promise.resolve(1));
    const polling = createPolling(task, { interval: 1000 });
    await vi.advanceTimersByTimeAsync(5000);
    expect(task).not.toHaveBeenCalled();
    setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(task).toHaveBeenCalledTimes(1);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(task).toHaveBeenCalledTimes(1);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(task).toHaveBeenCalledTimes(2);
    polling.destroy();
  });

  it("aborts the running call on refresh and on destroy", async () => {
    const signals: AbortSignal[] = [];
    const task = vi.fn(
      (signal: AbortSignal) =>
        new Promise<number>((resolve, reject) => {
          const call = signals.push(signal);
          signal.addEventListener("abort", () => reject(signal.reason as Error));
          setTimeout(() => resolve(call), 100);
        }),
    );
    const onData = vi.fn();
    const onError = vi.fn();
    const polling = createPolling(task, { interval: 1000, onData, onError });
    await vi.advanceTimersByTimeAsync(50);
    const refreshed = polling.refresh();
    expect(signals[0]!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    await refreshed;
    expect(onData).toHaveBeenCalledExactlyOnceWith(2);
    void polling.refresh();
    polling.destroy();
    expect(signals[2]!.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(5000);
    await polling.refresh();
    expect(task).toHaveBeenCalledTimes(3);
    expect(onError).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses a new interval from the end of the last call", async () => {
    const task = vi.fn(() => Promise.resolve(1));
    const polling = createPolling(task, { interval: 10_000 });
    await vi.advanceTimersByTimeAsync(3000);
    polling.setInterval(4000);
    await vi.advanceTimersByTimeAsync(999);
    expect(task).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(task).toHaveBeenCalledTimes(2);
    polling.destroy();
  });
});
