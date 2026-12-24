import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRelativeTimeController,
  createUptimeBarController,
  formatBytes,
  formatDate,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatRelativeTime,
  getSparklinePaths,
  getUptimeSummary,
  initDesignSystem,
  watchRelativeTime,
} from "../src/index.js";
import { relativeTimeDelay } from "../src/format.js";

const MINUTE = 60_000;
const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 23, 15, 4);

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("formatters", () => {
  it("formats numbers", () => {
    expect(formatNumber(1234.5)).toBe("1,234.5");
    expect(formatNumber(1234.5, { locale: "de" })).toBe("1.234,5");
    expect(formatNumber(0.5, { style: "percent" })).toBe("50%");
    expect(formatNumber(Number.NaN)).toBe("");
  });

  it.each([
    [0, "0 bytes", "0 bytes"],
    [1, "1 byte", "1 byte"],
    [1000, "1 kB", "1,000 bytes"],
    [1024, "1 kB", "1 KiB"],
    [999_949, "999.9 kB", "976.5 KiB"],
    [999_950, "1 MB", "976.5 KiB"],
    [-1_500_000, "-1.5 MB", "-1.4 MiB"],
    [1.5e18, "1,500 PB", "1,332.3 PiB"],
    [Infinity, "", ""],
  ])("formats %d bytes", (value, decimal, binary) => {
    expect(formatBytes(value)).toBe(decimal);
    expect(formatBytes(value, { units: "binary" })).toBe(binary);
  });

  it.each([
    [0, "0s"],
    [240, "240ms"],
    [999.6, "1s"],
    [1500, "1.5s"],
    [59_960, "1m"],
    [125_000, "2m 5s"],
    [3_599_900, "1h"],
    [2 * DAY + 3 * 60 * MINUTE, "2d 3h"],
    [-125_000, "-2m 5s"],
    [Number.NaN, ""],
  ])("formats a duration of %d ms", (value, text) => {
    expect(formatDuration(value)).toBe(text);
  });

  it("formats durations with longer unit names", () => {
    expect(formatDuration(7_500_000, { unitDisplay: "long" })).toBe("2 hours, 5 minutes");
  });

  it.each([
    [0, "now"],
    [59_999, "now"],
    [MINUTE, "1 minute ago"],
    [59.9 * MINUTE, "59 minutes ago"],
    [47 * 60 * MINUTE, "1 day ago"],
    [29 * DAY, "4 weeks ago"],
    [31 * DAY, "1 month ago"],
    [400 * DAY, "1 year ago"],
    [-2.5 * 60 * MINUTE, "in 2 hours"],
  ])("formats the time %d ms ago, and knows when the text changes", (elapsed, text) => {
    const value = now - elapsed;
    expect(formatRelativeTime(value, { now })).toBe(text);
    const change = now + relativeTimeDelay(value, now);
    expect(formatRelativeTime(value, { now: change - 1 })).toBe(text);
    expect(formatRelativeTime(value, { now: change })).not.toBe(text);
  });

  it("formats dates in UTC, or in the given time zone", () => {
    expect(formatDate("2026-12-23T23:30:00Z")).toBe("Dec 23, 2026");
    expect(formatDate("2026-12-23T23:30:00Z", { timeZone: "Asia/Tokyo" })).toBe("Dec 24, 2026");
    expect(formatDate(now, { weekday: "long" })).toBe("Wednesday");
    expect(formatDateTime(now)).toBe("Dec 23, 2026, 3:04 PM UTC");
    expect(formatDate("not a date")).toBe("");
    expect(formatRelativeTime("not a date")).toBe("");
  });
});

describe("getSparklinePaths", () => {
  it("handles empty data, one point, equal values, and gaps", () => {
    expect(getSparklinePaths([])).toEqual({ line: "", area: "", points: "" });
    expect(getSparklinePaths([null, Number.NaN])).toEqual({ line: "", area: "", points: "" });
    expect(getSparklinePaths([7])).toEqual({ line: "", area: "", points: "M50 16h0" });
    expect(getSparklinePaths([3, 3]).line).toBe("M0 16L100 16");
    expect(getSparklinePaths([1, 2, null, 3, null, 5])).toEqual({
      line: "M0 30L20 23",
      area: "M0 30L20 23V32H0Z",
      points: "M60 16h0M100 2h0",
    });
  });

  it("uses and clamps to a fixed range", () => {
    expect(getSparklinePaths([0, 50, 200], { min: 0, max: 100 }).line).toBe("M0 30L50 16L100 2");
  });
});

describe("relative time", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now });
  });

  it("uses one timer for all dates and stops it", () => {
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = watchRelativeTime(now, first);
    const stopSecond = watchRelativeTime(now - 5 * MINUTE - 30_000, second);
    expect(vi.getTimerCount()).toBe(1);
    expect(first).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(30_000);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(30_000);
    expect(first).toHaveBeenLastCalledWith(now + MINUTE);
    expect(vi.getTimerCount()).toBe(1);
    stopFirst();
    stopSecond();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("updates when the page becomes visible again", () => {
    const onChange = vi.fn();
    const stop = watchRelativeTime(now, onChange);
    vi.setSystemTime(now + 5 * MINUTE);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onChange).toHaveBeenLastCalledWith(now + 5 * MINUTE);
    stop();
  });

  it("enhances a time element and restores it", () => {
    document.body.innerHTML = `<time datetime="2026-12-23T15:00:00Z" data-cf-relative-time>Today</time>`;
    const original = document.body.innerHTML;
    const element = document.querySelector("time")!;
    const system = initDesignSystem();
    expect(element.textContent).toBe("4 minutes ago");
    expect(element.title).toBe("Dec 23, 2026, 3:00 PM UTC");
    vi.advanceTimersByTime(MINUTE);
    expect(element.textContent).toBe("5 minutes ago");
    system.destroy();
    expect(document.body.innerHTML).toBe(original);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaves an invalid date alone", () => {
    document.body.innerHTML = `<time datetime="soon">Soon</time>`;
    createRelativeTimeController(document.querySelector("time")!).destroy();
    expect(document.body.innerHTML).toBe(`<time datetime="soon">Soon</time>`);
  });
});

describe("UptimeBar", () => {
  const setup = () => {
    document.body.innerHTML = `
      <div data-cf-uptime-bar>
        <input type="range" min="0" max="3" value="3">
        <span data-cf-uptime-period="Mon: Up"></span><span data-cf-uptime-period="Tue: Down"></span>
        <span data-cf-uptime-period="Wed: Up"></span><span data-cf-uptime-period="Thu: Up"></span>
        <span data-cf-uptime-detail></span>
      </div>`;
    const input = document.querySelector("input")!;
    input.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;
    return {
      root: document.querySelector<HTMLElement>("[data-cf-uptime-bar]")!,
      input,
      detail: document.querySelector("[data-cf-uptime-detail]")!,
    };
  };
  const pointer = (target: Element, type: string, clientX = 0) =>
    target.dispatchEvent(new MouseEvent(type, { clientX }));

  it("shows the hovered period, then the selected one while focused, and restores the markup", () => {
    const { root, input, detail } = setup();
    const original = document.body.innerHTML;
    const controller = createUptimeBarController(root);
    expect(input.getAttribute("aria-valuetext")).toBe("Thu: Up");
    expect(detail.textContent).toBe("");

    pointer(input, "pointermove", 30);
    expect(detail.textContent).toBe("Tue: Down");
    expect(input.value).toBe("3");
    pointer(input, "pointerleave");
    expect(root.hasAttribute("data-state")).toBe(false);

    pointer(input, "pointerdown", 30);
    pointer(input, "pointerup", 30);
    pointer(input, "pointerleave");
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("1");
    expect(input.getAttribute("aria-valuetext")).toBe("Tue: Down");
    expect(detail.textContent).toBe("Tue: Down");
    expect(root.querySelectorAll("[data-active]")).toHaveLength(1);

    controller.destroy();
    expect(document.body.innerHTML).toBe(original);
  });

  it("counts the statuses, the most frequent first", () => {
    const up = { label: "a", status: "Up" };
    expect(getUptimeSummary([{ label: "b", status: "Down" }, up, up])).toBe("Up: 2, Down: 1");
    expect(getUptimeSummary([])).toBe("");
  });
});
