import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCopyAction, createCopyController } from "../src/index.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("copy action", () => {
  it("reports copied and error states and returns to idle", async () => {
    const onStateChange = vi.fn();
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("denied"));
    const action = createCopyAction({ writeText, copiedDuration: 100, onStateChange });
    await expect(action.copy("a")).resolves.toBe(true);
    vi.advanceTimersByTime(100);
    await expect(action.copy("b")).resolves.toBe(false);
    vi.advanceTimersByTime(100);
    expect(onStateChange.mock.calls.flat()).toEqual(["copied", "idle", "error", "idle"]);
  });

  it("restarts the reset timer for a repeated copy", async () => {
    const onStateChange = vi.fn();
    const action = createCopyAction({ writeText: async () => undefined, copiedDuration: 100, onStateChange });
    await action.copy("a");
    vi.advanceTimersByTime(80);
    await action.copy("a");
    vi.advanceTimersByTime(80);
    expect(onStateChange).not.toHaveBeenCalledWith("idle");
    vi.advanceTimersByTime(20);
    expect(onStateChange).toHaveBeenLastCalledWith("idle");
  });

  it("lets the latest of two overlapping copies own the state and stays silent after destroy", async () => {
    const onStateChange = vi.fn();
    const pending: { resolve: () => void; reject: () => void }[] = [];
    const writeText = () =>
      new Promise<void>((resolve, reject) => pending.push({ resolve, reject: () => reject(new Error()) }));
    const action = createCopyAction({ writeText, onStateChange });
    const first = action.copy("a");
    const second = action.copy("b");
    pending[1]!.resolve();
    await second;
    pending[0]!.reject();
    await first;
    expect(onStateChange.mock.calls).toEqual([["copied"]]);

    const third = action.copy("c");
    action.destroy();
    pending[2]!.resolve();
    await third;
    vi.runAllTimers();
    expect(onStateChange).toHaveBeenCalledOnce();
  });

  it("copies data-copy-value without a source element and uses the button messages", async () => {
    document.body.innerHTML = `
      <span data-cf-copy-scope>
        <button data-cf-copy-button data-copy-value="exact  value" data-copied-message="Done."></button>
        <span data-cf-copy-status></span>
      </span>`;
    const writeText = vi.fn(async () => undefined);
    const controller = createCopyController(document, { writeText });
    document.querySelector("button")!.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(writeText).toHaveBeenCalledWith("exact  value");
    expect(document.querySelector("[data-cf-copy-status]")!.textContent).toBe("Done.");
    controller.destroy();
  });
});
