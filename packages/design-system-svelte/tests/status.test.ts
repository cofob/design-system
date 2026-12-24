import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import {
  FormatBytes,
  FormatNumber,
  Meter,
  RelativeTime,
  Sparkline,
  StatusIndicator,
  UptimeBar,
} from "../src/lib/index.js";

const now = Date.UTC(2026, 11, 23, 15, 4);

it("server-renders the static components", () => {
  const children = createRawSnippet(() => ({ render: () => "<b>Down</b>" }));
  expect(render(StatusIndicator, { props: { tone: "danger", animated: true, children } }).body).toMatch(
    /class="cf-status-indicator" data-tone="danger" data-animated="true"/,
  );
  const meter = render(Meter, { props: { label: "Disk", value: 150, low: 0, high: 80 } }).body;
  expect(meter).toContain('aria-valuetext="100%"');
  expect(meter.match(/cf-meter__threshold/g)).toHaveLength(1);
  expect(meter).toContain("inset-inline-start: 80%");
  expect(render(Sparkline, { props: { values: [], label: "No data" } }).body).not.toContain("<path");
  expect(render(FormatNumber, { props: { value: 1234 } }).body).toMatch(/value="1234".*>1,234</s);
  expect(render(FormatBytes, { props: { value: 2048, units: "binary" } }).body).toContain("2 KiB");
});

it("server-renders the exact date, or the relative time when the page passes the time", () => {
  const value = "2026-12-23T15:00:00Z";
  expect(render(RelativeTime, { props: { value } }).body).toContain(">Dec 23, 2026, 3:00 PM UTC<");
  expect(render(RelativeTime, { props: { value, now } }).body).toContain(">4 minutes ago<");
  expect(render(RelativeTime, { props: { value: "soon" } }).body).not.toContain("datetime");
});

it("server-renders the latest uptime period and the summary", () => {
  const periods = [
    { label: "Mon", status: "Up" },
    { label: "Tue", status: "Down", description: "14 minutes" },
  ];
  const { body } = render(UptimeBar, { props: { label: "API", periods } });
  expect(body).toContain('aria-valuetext="Tue: Down, 14 minutes"');
  expect(body).toContain("Up: 1, Down: 1");
});
