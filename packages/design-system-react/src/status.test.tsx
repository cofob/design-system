import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import type { Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RelativeTime, UptimeBar } from "./client.js";
import { FormatBytes, FormatNumber, Meter, Sparkline, StatusIndicator } from "./static.js";

const now = Date.UTC(2026, 11, 23, 15, 4);
const consoleError = vi.spyOn(console, "error");
beforeEach(() => consoleError.mockClear());
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  vi.useRealTimers();
});

it("renders the static components", () => {
  const { container } = render(
    <>
      <StatusIndicator tone="danger" animated className="own">
        Down
      </StatusIndicator>
      <Sparkline values={[]} label="No data" />
      <FormatNumber value={1234} />
      <FormatNumber value={Number.NaN} />
      <FormatBytes value={2048} units="binary" />
    </>,
  );
  expect(screen.getByText("Down")).toHaveClass("cf-status-indicator", "own");
  expect(screen.getByText("Down")).toHaveAttribute("data-animated", "true");
  expect(screen.getByRole("img", { name: "No data" })).toBeEmptyDOMElement();
  expect(container.querySelector("data")).toHaveAttribute("value", "1234");
  expect(screen.getByText("1,234")).toBeInTheDocument();
  expect(screen.getByText("2 KiB")).toBeInTheDocument();
});

it("names the meter, clamps the percentage, and marks thresholds inside the range", () => {
  const { container, rerender } = render(<Meter label="Disk" value={150} low={0} high={80} />);
  const meter = screen.getByLabelText("Disk");
  expect(meter).toHaveAttribute("aria-valuetext", "100%");
  expect(container.querySelectorAll(".cf-meter__threshold")).toHaveLength(1);
  expect(container.querySelector<HTMLElement>(".cf-meter__threshold")!.style.insetInlineStart).toBe("80%");
  rerender(<Meter label="Disk" value={3} max={5} valueLabel="3 of 5" />);
  expect(meter).toHaveAttribute("aria-valuetext", "3 of 5");
});

it("hydrates a relative time without a mismatch, then keeps it current", () => {
  vi.useFakeTimers({ now });
  for (const [request, first] of [
    [undefined, "Dec 23, 2026, 3:00 PM UTC"],
    [now - 60_000, "3 minutes ago"],
  ] as const) {
    const element = <RelativeTime value="2026-12-23T15:00:00Z" now={request} />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    expect(container).toHaveTextContent(first);
    let root!: Root;
    act(() => {
      root = hydrateRoot(container, element);
    });
    expect(container).toHaveTextContent("4 minutes ago");
    act(() => vi.advanceTimersByTime(60_000));
    expect(container).toHaveTextContent("5 minutes ago");
    act(() => root.unmount());
    expect(vi.getTimerCount()).toBe(0);
    vi.setSystemTime(now);
  }
});

it("shows uptime details for the keyboard and follows new periods", () => {
  const periods = ["Mon", "Tue"].map((label) => ({ label, status: "Up" }));
  const { container, rerender } = render(<UptimeBar label="API" periods={periods} />);
  const slider = screen.getByRole("slider", { name: "API" });
  const detail = container.querySelector(".cf-uptime-bar__detail");
  expect(slider).toHaveAccessibleDescription("Up: 2");
  act(() => slider.focus());
  expect(detail).toHaveTextContent("Tue: Up");
  fireEvent.input(slider, { target: { value: "0" } });
  expect(slider).toHaveAttribute("aria-valuetext", "Mon: Up");
  rerender(<UptimeBar label="API" periods={periods.map((period) => ({ ...period, status: "Down" }))} />);
  expect(slider).toHaveAttribute("aria-valuetext", "Mon: Down");
  expect(detail).toHaveTextContent("Mon: Down");
  rerender(<UptimeBar label="API" periods={[]} summary="No data" />);
  expect(screen.queryByRole("slider")).toBeNull();
  expect(container).toHaveTextContent("No data");
});
