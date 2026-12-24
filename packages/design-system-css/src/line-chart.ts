import { addListener, createCleanup, createId, ownerDocument } from "./internal/dom.js";
import { getLineChartDrawing, getLineChartIndex, LINE_CHART_DEFAULT_SIZE } from "./line-chart-drawing.js";
import type {
  LineChartCursorMode,
  LineChartDrawing,
  LineChartModel,
  LineChartReading,
  LineChartSize,
} from "./line-chart-drawing.js";
import type { Controller } from "./types.js";

export interface LineChartCursorOptions {
  /** Positions that the cursor can have. */
  getPositions(): readonly number[];
  getMode(): LineChartCursorMode;
  /** Called with the position of the pointer or of the keyboard. Null when the cursor goes away. */
  onCursorChange(x: number | null): void;
  onResize?: ((size: LineChartSize) => void) | undefined;
}

/**
 * Pointer, keyboard, and size of a plot with a range input above it. The native input gives one tab stop, arrow
 * keys, Home, End, and the slider role. The adapters draw the plot themselves.
 */
export function createLineChartCursorController(
  plot: HTMLElement,
  options: LineChartCursorOptions,
): Controller {
  const cleanup = createCleanup();
  let hovered: number | null = null;
  let selected: number | null = null;
  let pressed = false;
  let last: number | null = null;

  const getInput = () => plot.querySelector<HTMLInputElement>("input[type='range']");
  const report = () => {
    const press = options.getMode() === "press";
    const index = press ? selected : (hovered ?? selected);
    const x = index === null ? null : (options.getPositions()[index] ?? null);
    if (press && x === null) return;
    if (x === last && !press) return;
    last = x;
    options.onCursorChange(x);
  };
  const locate = (event: Event) => {
    const box = plot.getBoundingClientRect();
    const positions = options.getPositions();
    if (box.width === 0 || positions.length === 0) return null;
    const part = ((event as PointerEvent).clientX - box.left) / box.width;
    return getLineChartIndex(positions, Math.min(1, Math.max(0, part)));
  };

  cleanup.add(
    addListener(plot, "pointerdown", (event) => {
      const input = getInput();
      if ((event as PointerEvent).button > 0 || !input) return;
      pressed = true;
      selected = hovered = locate(event);
      if (selected !== null) input.value = String(selected);
      plot.setPointerCapture?.((event as PointerEvent).pointerId);
      input.focus({ preventScroll: true });
      report();
    }),
  );
  // The pointer is not on the input. Without this, a press would take the focus from it and select text.
  cleanup.add(addListener(plot, "mousedown", (event) => event.preventDefault()));
  cleanup.add(
    addListener(plot, "pointermove", (event) => {
      const index = locate(event);
      if (!pressed && options.getMode() === "press") return;
      if (index === hovered) return;
      hovered = index;
      if (pressed) selected = index;
      report();
    }),
  );
  const release = () => {
    pressed = false;
  };
  cleanup.add(addListener(plot, "pointerup", release));
  cleanup.add(addListener(plot, "pointercancel", release));
  cleanup.add(
    addListener(plot, "pointerleave", () => {
      if (pressed || options.getMode() === "press") return;
      hovered = null;
      report();
    }),
  );
  cleanup.add(
    addListener(plot, "input", (event) => {
      hovered = null;
      selected = (event.target as HTMLInputElement).valueAsNumber;
      report();
    }),
  );
  cleanup.add(
    addListener(plot, "focusin", (event) => {
      if (options.getMode() === "press" || pressed) return;
      selected = (event.target as HTMLInputElement).valueAsNumber;
      report();
    }),
  );
  cleanup.add(
    addListener(plot, "focusout", () => {
      selected = null;
      if (options.getMode() === "hover") report();
    }),
  );

  const view = ownerDocument(plot).defaultView;
  if (options.onResize && view && "ResizeObserver" in view) {
    let previous = "";
    const observer = new view.ResizeObserver(() => {
      const letter = Number.parseFloat(view.getComputedStyle(plot).fontSize) || 12;
      const width = Math.floor(plot.clientWidth / letter);
      const height = Math.floor(plot.clientHeight / letter);
      const next = `${width} ${height}`;
      if (width === 0 || height === 0 || next === previous) return;
      previous = next;
      options.onResize?.({ width, height });
    });
    observer.observe(plot);
    cleanup.add(() => observer.disconnect());
  }
  return cleanup;
}

export interface LineChartControllerOptions extends LineChartModel {
  /** Name of the chart. */
  label: string;
  labelHidden?: boolean | undefined;
  yLabel?: string | undefined;
  /** Position of the cursor. On a time axis, a timestamp. */
  cursor?: number | null | undefined;
  cursorMode?: LineChartCursorMode | undefined;
  onCursorChange?: ((x: number | null) => void) | undefined;
}

export interface LineChartController extends Controller {
  /** Changes some options and draws the chart again. */
  update(options: Partial<LineChartControllerOptions>): void;
}

const SVG = "http://www.w3.org/2000/svg";

type Attributes = Record<string, string | number | boolean | undefined>;

/** An error in the attribute must not stop the other controllers of the page. */
function readOptions(json: string | null): Partial<LineChartControllerOptions> {
  if (!json) return {};
  try {
    return JSON.parse(json) as Partial<LineChartControllerOptions>;
  } catch (error) {
    console.error("data-cf-line-chart is not valid JSON.", error);
    return {};
  }
}

/**
 * Draws a LineChart into the element. The options come from the second argument and from the JSON in
 * `data-cf-line-chart`. The content of the element, such as a table with the same data, comes back with `destroy()`.
 */
export function createLineChartController(
  root: HTMLElement,
  options: Partial<LineChartControllerOptions> = {},
): LineChartController {
  const document = ownerDocument(root);
  const original = Array.from(root.childNodes);
  const id = createId("cf-line-chart");
  const authored = root.getAttribute("data-cf-line-chart");
  let settings: LineChartControllerOptions = {
    label: "",
    series: [],
    ...readOptions(authored),
    ...options,
  };
  let cursor = settings.cursor ?? null;
  let size = LINE_CHART_DEFAULT_SIZE;
  let drawing: LineChartDrawing;

  const set = (element: Element, attributes: Attributes) => {
    for (const [name, value] of Object.entries(attributes)) {
      if (value === undefined || value === false) element.removeAttribute(name);
      else element.setAttribute(name, String(value));
    }
  };
  const create = (
    part: string,
    attributes: Attributes = {},
    content: (Node | string)[] = [],
    tag = "span",
  ) => {
    const element = document.createElement(tag);
    element.className = `cf-line-chart__${part}`;
    set(element, attributes);
    element.append(...content);
    return element;
  };
  const createPath = (part: string, d: string, attributes: Attributes = {}) => {
    const path = document.createElementNS(SVG, "path");
    set(path, { class: `cf-line-chart__${part}`, d, ...attributes });
    return path;
  };
  const createDrawing = (part: string, viewBox: string, paths: Element[]) => {
    const svg = document.createElementNS(SVG, "svg");
    set(svg, {
      class: `cf-line-chart__${part}`,
      viewBox,
      preserveAspectRatio: "none",
      "aria-hidden": "true",
    });
    svg.append(...paths);
    return svg;
  };

  const label = create("label", { for: `${id}-input` }, [], "label");
  const position = create("position");
  const legend = create("legend", {}, [], "ul");
  const yLabel = create("y-label", {}, [], "div");
  const references = create("references", {}, [], "div");
  const yAxis = create("y-axis", { "aria-hidden": "true" }, [], "div");
  const back = create("layer", {}, [], "div");
  const front = create("layer", { "aria-hidden": "true" }, [], "div");
  const input = create(
    "input",
    { id: `${id}-input`, type: "range", min: 0 },
    [],
    "input",
  ) as HTMLInputElement;
  const plot = create("plot", {}, [back, front, input], "div");
  const xAxis = create("x-axis", { "aria-hidden": "true" }, [], "div");
  const xLabel = create("x-label", {}, [], "div");

  const drawCursor = () => {
    const reading: LineChartReading = drawing.read(cursor);
    input.value = String(reading.index);
    set(input, { "aria-valuetext": reading.valueText });
    position.textContent = reading.text;
    legend.replaceChildren(
      ...reading.values.map((value, index) =>
        create(
          "item",
          { "data-series": value.slot, "data-tone": value.tone },
          [
            createDrawing("key", "0 0 24 8", [createPath("line", "M1 4H23")]),
            create("name", {}, [value.label]),
            " ",
            create("value", { style: `min-inline-size: ${drawing.valueWidths[index]}ch` }, [value.text]),
          ],
          "li",
        ),
      ),
    );
    front.replaceChildren(
      ...(reading.active ? [create("cursor", { style: `inset-inline-start: ${reading.position}%` })] : []),
      ...reading.values.flatMap((value) =>
        value.position === null
          ? []
          : [
              create("marker", {
                "data-series": value.slot,
                "data-tone": value.tone,
                style: `inset-inline-start: ${reading.position}%; inset-block-start: ${value.position}%`,
              }),
            ],
      ),
    );
  };

  const draw = () => {
    drawing = getLineChartDrawing(settings, size);
    const empty = drawing.positions.length === 0;
    label.textContent = settings.label;
    label.classList.toggle("cf-visually-hidden", settings.labelHidden === true);
    yLabel.textContent = settings.yLabel ?? "";
    yLabel.hidden = !settings.yLabel;
    xLabel.textContent = settings.xLabel ?? "";
    xLabel.hidden = !settings.xLabel;
    references.hidden = drawing.referenceRows === 0;
    references.style.setProperty("--cf-line-chart-rows", String(drawing.referenceRows));
    const createLabel = (reference: LineChartDrawing["references"][number]) =>
      create(
        "reference-label",
        {
          "data-axis": reference.axis,
          "data-align": reference.align,
          style:
            reference.axis === "x"
              ? `inset-inline-start: ${reference.position}%; --cf-line-chart-row: ${reference.row}`
              : `inset-block-start: ${reference.position}%`,
          "data-below": reference.below,
        },
        [reference.label],
      );
    references.replaceChildren(...drawing.references.filter(({ axis }) => axis === "x").map(createLabel));
    yAxis.replaceChildren(
      ...drawing.yTicks.map((tick) =>
        create("tick", { style: `inset-block-start: ${tick.position}%` }, [tick.label]),
      ),
    );
    xAxis.replaceChildren(
      ...drawing.xTicks.map((tick) =>
        create("tick", { "data-align": tick.align, style: `inset-inline-start: ${tick.position}%` }, [
          tick.label,
        ]),
      ),
    );
    back.replaceChildren(
      ...drawing.yTicks.map((tick) => create("grid", { style: `inset-block-start: ${tick.position}%` })),
      ...drawing.references.map((reference) => {
        const [start, length] =
          reference.axis === "x"
            ? ["inset-inline-start", "inline-size"]
            : ["inset-block-start", "block-size"];
        return create("reference", {
          "data-axis": reference.axis,
          "data-band": reference.size !== undefined,
          style:
            `${start}: ${reference.position}%` +
            (reference.size === undefined ? "" : `; ${length}: ${reference.size}%`),
        });
      }),
      createDrawing(
        "drawing",
        "0 0 1000 1000",
        drawing.lines.map((line) => {
          const group = document.createElementNS(SVG, "g");
          set(group, {
            class: "cf-line-chart__series",
            "data-series": line.slot,
            "data-tone": line.tone,
            "data-muted": line.muted,
          });
          if (line.area) group.append(createPath("area", line.area));
          if (line.line) group.append(createPath("line", line.line));
          if (line.dots) group.append(createPath("dots", line.dots));
          return group;
        }),
      ),
      ...drawing.lineLabels.map((name) =>
        create(
          "line-label",
          {
            "aria-hidden": "true",
            "data-muted": name.muted,
            "data-below": name.below,
            style: `inset-inline-start: ${name.x}%; inset-block-start: ${name.y}%`,
          },
          [name.label],
        ),
      ),
      ...drawing.references.filter(({ axis }) => axis === "y").map(createLabel),
      ...(empty ? [create("empty", {}, [settings.emptyLabel ?? "No data"])] : []),
    );
    front.hidden = legend.hidden = input.hidden = empty;
    input.max = String(Math.max(0, drawing.positions.length - 1));
    set(plot, { "data-cursor-mode": settings.cursorMode ?? "hover" });
    drawCursor();
  };

  draw();
  root.replaceChildren(
    create("header", {}, [label, position], "div"),
    legend,
    create("body", {}, [yLabel, references, yAxis, plot, xAxis, xLabel], "div"),
  );
  const controller = createLineChartCursorController(plot, {
    getPositions: () => drawing.positions,
    getMode: () => settings.cursorMode ?? "hover",
    onCursorChange(x) {
      cursor = x;
      drawCursor();
      settings.onCursorChange?.(x);
    },
    onResize(next) {
      size = next;
      draw();
    },
  });

  let destroyed = false;
  return {
    update(changes) {
      settings = { ...settings, ...changes };
      if ("cursor" in changes) cursor = changes.cursor ?? null;
      if (Object.keys(changes).some((name) => name !== "cursor")) draw();
      else drawCursor();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller.destroy();
      root.replaceChildren(...original);
    },
  };
}
