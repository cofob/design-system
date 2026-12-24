import { flushSync, mount, unmount } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import { RelativeTime, UptimeBar } from "../../src/lib/index.js";

const now = Date.UTC(2026, 11, 23, 15, 4);

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

it("keeps a relative time current and stops its timer", () => {
  vi.useFakeTimers({ now });
  const component = mount(RelativeTime, {
    target: document.body,
    props: { value: "2026-12-23T15:00:00Z" },
  });
  expect(document.body.textContent).toBe("Dec 23, 2026, 3:00 PM UTC");
  flushSync();
  expect(document.body.textContent).toBe("4 minutes ago");
  vi.advanceTimersByTime(60_000);
  flushSync();
  expect(document.body.textContent).toBe("5 minutes ago");
  void unmount(component);
  expect(vi.getTimerCount()).toBe(0);
});

it("shows uptime details for the keyboard and follows new periods", () => {
  const props = $state({
    label: "API",
    periods: ["Mon", "Tue"].map((label) => ({ label, status: "Up" })),
  });
  const component = mount(UptimeBar, { target: document.body, props });
  flushSync();
  const slider = document.querySelector("input")!;
  slider.focus();
  expect(document.querySelector(".cf-uptime-bar__detail")!.textContent).toBe("Tue: Up");
  slider.value = "0";
  slider.dispatchEvent(new Event("input", { bubbles: true }));
  expect(slider.getAttribute("aria-valuetext")).toBe("Mon: Up");
  props.periods = props.periods.map((period) => ({ ...period, status: "Down" }));
  flushSync();
  expect(slider.getAttribute("aria-valuetext")).toBe("Mon: Down");
  props.periods = [];
  flushSync();
  expect(document.querySelector("input")).toBeNull();
  void unmount(component);
});
