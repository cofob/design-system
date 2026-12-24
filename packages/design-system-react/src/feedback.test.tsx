import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Alert, toast, ToastProvider, ToastViewport, usePolling } from "./index.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const advance = (time: number) => act(() => vi.advanceTimersByTimeAsync(time));

describe("toast updates", () => {
  it("updates in place through the global function, and shows a dismissed result again", async () => {
    render(
      <StrictMode>
        <ToastProvider defaultDuration={1000}>
          <ToastViewport />
        </ToastProvider>
      </StrictMode>,
    );
    let id = "";
    act(() => void (id = toast({ title: "Uploading", pending: true })));
    await advance(5000);
    const node = screen.getByRole("status");
    let found = false;
    act(() => void (found = toast.update(id, { title: "Uploaded", pending: false, tone: "success" })));
    expect(found).toBe(true);
    expect(screen.getByRole("status")).toBe(node);
    expect(node).toHaveTextContent("Uploaded");
    await advance(1500);
    expect(node).not.toBeInTheDocument();
    expect(toast.update(id, { title: "Late" })).toBe(false);

    let finish = (_value: string) => {};
    const task = new Promise<string>((resolve) => (finish = resolve));
    act(
      () => void toast.promise(task, { pending: "Saving", success: (name) => `${name} saved`, error: "No" }),
    );
    act(() => screen.getByRole("button", { name: "Dismiss notification" }).click());
    await advance(500);
    expect(screen.queryByRole("status")).toBeNull();
    finish("Draft");
    await advance(0);
    expect(screen.getByRole("status")).toHaveTextContent("Draft saved");
  });
});

it("marks the look of an alert", () => {
  render(<Alert variant="banner">Read-only</Alert>);
  expect(screen.getByRole("status")).toHaveAttribute("data-variant", "banner");
});

describe("usePolling", () => {
  function Status({ task, enabled }: { task: (signal: AbortSignal) => Promise<string>; enabled?: boolean }) {
    const { data, error, loading, refresh } = usePolling(task, {
      interval: 1000,
      ...(enabled === undefined ? {} : { enabled }),
    });
    return (
      <button onClick={() => void refresh()}>
        {`${data ?? "none"} ${error ? "failed" : "ok"} ${loading ? "loading" : "idle"}`}
      </button>
    );
  }
  const state = () => screen.getByRole("button").textContent;

  it("reports data, errors, and loading, and calls the newest function", async () => {
    const first = vi.fn(() => Promise.resolve("one"));
    const view = render(<Status task={first} />, { wrapper: StrictMode });
    expect(state()).toBe("none ok loading");
    await advance(0);
    expect(state()).toBe("one ok idle");
    expect(first).toHaveBeenCalledTimes(1);
    const second = vi.fn(() => Promise.reject(new Error("Down")));
    view.rerender(<Status task={second} />);
    await advance(1000);
    expect(state()).toBe("one failed idle");
    view.rerender(<Status task={first} />);
    act(() => screen.getByRole("button").click());
    expect(state()).toBe("one failed loading");
    await advance(0);
    expect(state()).toBe("one ok idle");
    view.rerender(<Status task={first} enabled={false} />);
    await advance(5000);
    expect(first).toHaveBeenCalledTimes(2);
    expect(state()).toBe("one ok idle");
  });

  it("aborts on unmount and does not run on the server", async () => {
    let signal: AbortSignal | undefined;
    const task = vi.fn((next: AbortSignal) => {
      signal = next;
      return new Promise<string>(() => {});
    });
    expect(renderToString(<Status task={task} />)).toContain("none ok loading");
    expect(task).not.toHaveBeenCalled();
    const view = render(<Status task={task} />);
    await advance(0);
    view.unmount();
    expect(signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
