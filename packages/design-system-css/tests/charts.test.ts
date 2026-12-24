import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLineChartController, getLineChartDrawing, initDesignSystem } from "../src/index.js";

const HOUR = 3_600_000;
const wide = { width: 60, height: 20 };
const points = (values: readonly (number | null)[]) => values.map((y, x) => ({ x, y }));
const labels = (ticks: readonly { label: string }[]) => ticks.map(({ label }) => label);

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("getLineChartDrawing", () => {
  it("chooses round values that start at zero", () => {
    const { yTicks, xTicks } = getLineChartDrawing({
      series: [{ label: "A", points: points([12, 87, 40]) }],
    });
    expect(labels(yTicks)).toEqual(["0", "20", "40", "60", "80", "100"]);
    expect(labels(xTicks)).toEqual(["0", "1", "2"]);
    const negative = getLineChartDrawing({ series: [{ label: "A", points: points([-12, 30]) }] });
    expect(negative.yTicks[0]!.label).toBe("-20");
  });

  it("keeps the given limits and cuts the line there", () => {
    const { lines, yTicks, read } = getLineChartDrawing({
      minY: 0,
      maxY: 10,
      series: [{ label: "A", area: true, points: points([0, 20, 0]) }],
    });
    expect(lines[0]!.line).toBe("M0 1000L250 0M750 0L1000 1000");
    expect(lines[0]!.area).toBe("M0 1000L0 1000L250 0L500 0L750 0L1000 1000L1000 1000Z");
    expect(yTicks.at(-1)!.position).toBe(0);
    expect(read(1).values[0]).toMatchObject({ text: "20", position: null });
  });

  it("makes gaps, draws single values as dots, and names missing values", () => {
    const { lines, read } = getLineChartDrawing({
      emptyLabel: "No measurement",
      series: [{ label: "A", points: points([1, 2, null, 3, null]) }],
    });
    expect(lines[0]!.line.match(/M/gu)).toHaveLength(1);
    expect(lines[0]!.dots).toMatch(/^M750 [\d.]+h0$/u);
    expect(read(null)).toMatchObject({ active: false, valueText: "4: A No measurement" });
    expect(read(1.5).values[0]!.text).toBe("No measurement");
  });

  it("gives colors to the series that are not muted and draws the muted ones first", () => {
    const { lines, read } = getLineChartDrawing({
      series: [
        { label: "A", points: points([1, 2]) },
        { label: "B", muted: true, points: points([1, 2]) },
        { label: "C", points: points([1, 2]) },
      ],
    });
    expect(lines.map(({ label, slot }) => [label, slot])).toEqual([
      ["B", undefined],
      ["A", 1],
      ["C", 2],
    ]);
    expect(read(0).valueText).toBe("0: A 1, C 1");
  });

  it("gives eight series different signs", () => {
    const series = Array.from({ length: 9 }, (_, index) => ({
      label: String(index),
      points: points([1, 2]),
    }));
    const { lines } = getLineChartDrawing({ series });
    expect(lines.map(({ slot }) => slot)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 1]);
  });

  it("calculates values between the points with a step", () => {
    const { positions, read } = getLineChartDrawing({
      step: 0.1,
      xLabel: "Travel",
      series: [{ label: "A", points: points([0, 10]) }],
    });
    expect(positions).toHaveLength(11);
    expect(positions[3]).toBe(0.3);
    expect(read(0.3)).toMatchObject({ index: 3, position: 30, valueText: "Travel 0.3: A 3" });
    expect(read(7)).toMatchObject({ active: false, text: "Travel 1" });
  });

  it("puts the ticks of a time axis on round local times", () => {
    const start = Date.UTC(2026, 11, 3, 5);
    const series = (hours: number) => [
      {
        label: "A",
        points: Array.from({ length: hours + 1 }, (_, hour) => ({ x: start + hour * HOUR, y: 1 })),
      },
    ];
    const berlin = { xType: "time", timeZone: "Europe/Berlin", locale: "en-GB" } as const;
    expect(labels(getLineChartDrawing({ ...berlin, series: series(12) }, wide).xTicks)).toEqual([
      "06:00",
      "08:00",
      "10:00",
      "12:00",
      "14:00",
      "16:00",
      "18:00",
    ]);
    expect(labels(getLineChartDrawing({ ...berlin, series: series(48) }).xTicks)).toEqual([
      "12:00",
      "4 Dec",
      "12:00",
      "5 Dec",
    ]);
    expect(labels(getLineChartDrawing({ xType: "time", series: series(24 * 500) }, wide).xTicks)).toContain(
      "2027",
    );
  });

  it("follows the clock when summer time starts", () => {
    const start = Date.UTC(2026, 2, 28, 23);
    const { xTicks } = getLineChartDrawing(
      {
        xType: "time",
        timeZone: "Europe/Berlin",
        locale: "en-GB",
        series: [{ label: "A", points: [0, 12].map((hour) => ({ x: start + hour * HOUR, y: 1 })) }],
      },
      { width: 40, height: 20 },
    );
    expect(labels(xTicks)).toContain("06:00");
    // One hour of the night is missing, so 06:00 is five hours after midnight.
    expect(xTicks.find(({ label }) => label === "06:00")!.position).toBeCloseTo((5 / 12) * 100, 1);
  });

  it("shows dates without a time for daily values and accepts ISO strings", () => {
    const { read } = getLineChartDrawing({
      xType: "time",
      series: [
        {
          label: "A",
          points: [
            { x: "2026-12-03", y: 1 },
            { x: "2026-12-04", y: 1234.5 },
          ],
        },
      ],
    });
    expect(read(null).valueText).toBe("Dec 4, 2026: A 1,234.5");
  });

  it("puts reference labels in rows when they would cover each other", () => {
    const { references, referenceRows, yTicks } = getLineChartDrawing({
      series: [{ label: "A", points: points([1, 2, 3, 4]) }],
      references: [
        { label: "A long name", from: 1 },
        { label: "Another name", from: 1.1, to: 2 },
        { label: "Limit 9", axis: "y", from: 9 },
        { label: "Outside", from: 40 },
      ],
    });
    expect(references.map(({ label, row, size }) => [label, row, size])).toEqual([
      ["A long name", 0, undefined],
      ["Another name", 1, 30],
      ["Limit 9", 0, undefined],
    ]);
    expect(referenceRows).toBe(2);
    expect(yTicks.at(-1)!.label).toBe("10");
  });

  it("leaves out names at the lines that would cover another name", () => {
    const { lineLabels } = getLineChartDrawing({
      showLineLabels: true,
      series: [
        { label: "Quiet", muted: true, points: points([1, 5, 1]) },
        { label: "Selected", points: points([1, 5, 1]) },
        { label: "Low", muted: true, points: points([0, 1, 0]) },
      ],
    });
    expect(lineLabels.map(({ label }) => label)).toEqual(["Selected", "Low"]);
  });

  it("draws an empty chart", () => {
    const { positions, xTicks, read } = getLineChartDrawing({ series: [] });
    expect([positions, xTicks, read(null).values]).toEqual([[], [], []]);
  });
});

describe("createLineChartController", () => {
  const series = [{ label: "Visits", points: points([10, 20, 30, 40, 50]) }];
  let root: HTMLElement;
  const input = () => root.querySelector<HTMLInputElement>("input")!;
  const pointer = (type: string, clientX: number) => {
    const target = type === "pointerleave" ? root.querySelector(".cf-line-chart__plot")! : input();
    target.dispatchEvent(new MouseEvent(type, { bubbles: type !== "pointerleave", clientX }));
  };

  beforeEach(() => {
    document.body.innerHTML =
      "<div class='cf-line-chart' id='chart'><table><tr><td>10</td></tr></table></div>";
    root = document.querySelector("#chart")!;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 50));
  });

  it("reads the values with the pointer and with the keyboard", () => {
    const onCursorChange = vi.fn();
    const chart = createLineChartController(root, { label: "Visits by week", series, onCursorChange });
    expect(input().getAttribute("aria-valuetext")).toBe("4: Visits 50");
    pointer("pointermove", 27);
    expect(root.querySelector(".cf-line-chart__value")!.textContent).toBe("20");
    expect(root.querySelector(".cf-line-chart__cursor")).not.toBeNull();
    pointer("pointerleave", 0);
    expect(root.querySelector(".cf-line-chart__cursor")).toBeNull();
    input().focus();
    input().value = "2";
    input().dispatchEvent(new Event("input", { bubbles: true }));
    expect(input().getAttribute("aria-valuetext")).toBe("2: Visits 30");
    // The keyboard position comes back when the pointer leaves.
    pointer("pointermove", 0);
    pointer("pointerleave", 0);
    expect(input().value).toBe("2");
    input().blur();
    expect(onCursorChange.mock.calls.flat()).toEqual([1, null, 4, 2, 0, 2, null]);
    chart.destroy();
    expect(root.innerHTML).toBe("<table><tbody><tr><td>10</td></tr></tbody></table>");
  });

  it("moves only while the pointer is pressed in press mode, and stays", () => {
    const onCursorChange = vi.fn();
    const chart = createLineChartController(root, {
      label: "Visits",
      series,
      cursorMode: "press",
      cursor: 1,
      onCursorChange,
    });
    pointer("pointermove", 90);
    pointer("pointerdown", 50);
    pointer("pointermove", 74);
    pointer("pointerup", 74);
    pointer("pointerleave", 0);
    input().blur();
    expect(onCursorChange.mock.calls.flat()).toEqual([2, 3]);
    expect(input().value).toBe("3");
    chart.update({ cursor: 0 });
    expect(input().value).toBe("0");
    expect(onCursorChange).toHaveBeenCalledTimes(2);
    chart.destroy();
  });

  it("starts from the JSON in the page", () => {
    root.setAttribute("data-cf-line-chart", JSON.stringify({ label: "Visits by week", series }));
    const controller = initDesignSystem();
    expect(root.querySelector("label")!.textContent).toBe("Visits by week");
    expect(root.querySelector("label")!.htmlFor).toBe(input().id);
    controller.destroy();
    expect(root.querySelector("table")).not.toBeNull();
  });
});
