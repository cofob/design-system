import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  eventElement,
  isRtl,
  ownerDocument,
} from "./internal/dom.js";
import type { Controller } from "./types.js";

/** A number of pixels, or a share of the splitter such as `"40%"`. */
export type SplitterSize = number | `${number}%`;

/** Sizes of the panes that a person changed, by the ID of the pane. */
export type SplitterValue = Readonly<Record<string, SplitterSize>>;

export interface SplitterPaneModel {
  id: string;
  /** Accessible name of the line that changes the size of this pane. */
  label?: string;
  /** Size until a person changes it, and after a double click. The pane without a size takes the space that remains. */
  size?: SplitterSize;
  min?: SplitterSize;
  max?: SplitterSize;
}

export interface SplitterControllerOptions {
  defaultValue?: SplitterValue;
  onValueChange?: (value: SplitterValue) => void;
  /** Called at the end of a drag, after a key press, and after a double click. */
  onValueCommit?: (value: SplitterValue) => void;
  /** The state of an adapter that renders the panes itself. Then the controller does not write their styles. */
  source?: { getPanes(): readonly SplitterPaneModel[]; getValue(): SplitterValue };
}

export interface SplitterController extends Controller {
  getValue(): SplitterValue;
  setValue(value: SplitterValue): void;
  /** Writes the current sizes to the ARIA values of the lines. */
  update(): void;
}

/** What to render for one pane. */
export interface SplitterPaneLayout {
  id: string;
  /** Custom properties for the element of the pane. */
  style: Record<string, string>;
  /** Attributes of the line that changes the pane. The pane that takes the remaining space has none. */
  line: { "aria-valuenow": number; "aria-valuemin": number; "aria-valuemax": number } | null;
}

const defaultMinimum = 40;
const keyboardStep = 16;

const amount = (size: SplitterSize) => (typeof size === "number" ? size : Number.parseFloat(size));
const cssSize = (size: SplitterSize) => (typeof size === "number" ? `${size}px` : size);
const pixels = (size: SplitterSize, total: number) =>
  typeof size === "number" ? size : (Number.parseFloat(size) / 100) * total;

interface Pane {
  id: string;
  size: SplitterSize | undefined;
  min: SplitterSize;
  max: SplitterSize | undefined;
}

/** The last pane without a size is flexible, or the last one. Other panes without a size get equal shares. */
function resolvePanes(
  models: readonly SplitterPaneModel[],
  value: SplitterValue,
): { panes: Pane[]; flexible: number } {
  const last = models.map(({ size }) => size === undefined).lastIndexOf(true);
  const flexible = last < 0 ? models.length - 1 : last;
  const share: SplitterSize = `${Math.round(10_000 / Math.max(1, models.length)) / 100}%`;
  return {
    flexible,
    panes: models.map(({ id, size, min = defaultMinimum, max }, index) => ({
      id,
      size: index === flexible ? undefined : (value[id] ?? size ?? share),
      min,
      max: index === flexible ? undefined : max,
    })),
  };
}

/** The styles and first ARIA values of the panes. It reads no browser state, so it also runs on the server. */
export function getSplitterLayout(
  models: readonly SplitterPaneModel[],
  value: SplitterValue = {},
): SplitterPaneLayout[] {
  const { panes, flexible } = resolvePanes(models, value);
  // In a container that is smaller than all minimums together, each pane keeps its part of them.
  let shares = 0;
  let fixed = 0;
  for (const { min } of panes) {
    if (typeof min === "number") fixed += min;
    else shares += amount(min);
  }
  const remaining = `100% - ${panes.length - 1}px${shares > 0 ? ` - ${shares}%` : ""}`;
  return panes.map(({ id, size, min, max }, index) => {
    const part = typeof min === "number" && fixed > 0 ? min / fixed : 0;
    const style: Record<string, string> = {
      "--cf-splitter-min": part > 0 ? `min(${cssSize(min)}, (${remaining}) * ${part})` : cssSize(min),
    };
    if (size === undefined || index === flexible) return { id, style, line: null };
    style["--cf-splitter-size"] = cssSize(size);
    if (max !== undefined) style["--cf-splitter-max"] = cssSize(max);
    const inUnit = (limit: SplitterSize | undefined, fallback: number) =>
      limit !== undefined && typeof limit === typeof size ? amount(limit) : fallback;
    return {
      id,
      style,
      line: {
        "aria-valuenow": Math.round(amount(size)),
        "aria-valuemin": Math.round(inUnit(min, 0)),
        "aria-valuemax": Math.round(inUnit(max, typeof size === "number" ? amount(size) : 100)),
      },
    };
  });
}

const childrenOf = (root: HTMLElement, className: string) =>
  Array.from(root.children).filter((child) => child.classList.contains(className)) as HTMLElement[];

function readSize(element: HTMLElement, name: string): SplitterSize | undefined {
  const text = element.style.getPropertyValue(`--cf-splitter-${name}`).trim();
  const [, number, unit] = /^([\d.]+)(px|%)$/u.exec(text) ?? [];
  if (number === undefined) return undefined;
  return unit === "%" ? `${Number(number)}%` : Number(number);
}

/** Lets a person change the sizes of the panes with the pointer and the keyboard. */
export function createSplitterController(
  root: HTMLElement,
  options: SplitterControllerOptions = {},
): SplitterController {
  const { source } = options;
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  cleanup.add(() => attributes.restore());

  const paneElements = () => childrenOf(root, "cf-splitter__pane");
  const lineElements = () => childrenOf(root, "cf-splitter__line");
  const isVertical = () => root.dataset.orientation === "vertical";
  const lengthOf = (element: Element) => {
    const box = element.getBoundingClientRect();
    return isVertical() ? box.height : box.width;
  };

  let ownModels: SplitterPaneModel[] = [];
  let ownValue = options.defaultValue ?? {};
  if (!source) {
    ownModels = paneElements().map((element) => {
      if (!element.id) attributes.set(element, "id", createId("cf-splitter-pane"));
      const [size, min, max] = ["size", "min", "max"].map((name) => readSize(element, name));
      return {
        id: element.id,
        ...(size === undefined ? {} : { size }),
        ...(min === undefined ? {} : { min }),
        ...(max === undefined ? {} : { max }),
      };
    });
  }
  const getModels = () => source?.getPanes() ?? ownModels;
  const getValue = () => source?.getValue() ?? ownValue;

  /** Positions of the pane that a line changes, and in which direction the line makes it larger. */
  const targetOf = (line: number, flexible: number) =>
    line < flexible ? ({ pane: line, sign: 1 } as const) : ({ pane: line + 1, sign: -1 } as const);

  const measure = () => {
    const { panes, flexible } = resolvePanes(getModels(), getValue());
    const sizes = paneElements().map(lengthOf);
    const total = lengthOf(root);
    const limits = (index: number): { min: number; max: number } => {
      const pane = panes[index]!;
      const size = sizes[index] ?? 0;
      const rest = sizes[flexible] ?? 0;
      const free = size + Math.max(0, rest - pixels(panes[flexible]!.min, total));
      const min = Math.min(pixels(pane.min, total), size);
      const max = Math.min(free, pane.max === undefined ? Infinity : pixels(pane.max, total));
      return { min, max: Math.max(min, max) };
    };
    return { panes, flexible, sizes, total, limits };
  };

  const update = () => {
    const { panes, flexible, sizes, total, limits } = measure();
    lineElements().forEach((line, index) => {
      const target = targetOf(index, flexible).pane;
      const pane = panes[target];
      if (!pane || total === 0) return;
      const inUnit = (length: number) =>
        String(Math.round(typeof pane.size === "number" ? length : (length / total) * 100));
      const { min, max } = limits(target);
      const values = {
        "aria-valuenow": inUnit(sizes[target] ?? 0),
        "aria-valuemin": inUnit(min),
        "aria-valuemax": inUnit(max),
      };
      for (const [name, value] of Object.entries(values)) {
        if (source) line.setAttribute(name, value);
        else attributes.set(line, name, value);
      }
    });
  };

  const render = () => {
    if (source) return;
    const elements = paneElements();
    getSplitterLayout(ownModels, ownValue).forEach(({ style }, index) => {
      const element = elements[index];
      if (!element) return;
      attributes.remember(element, "style");
      for (const [name, value] of Object.entries(style)) element.style.setProperty(name, value);
    });
    update();
  };

  const report = (value: SplitterValue) => {
    if (!source) {
      ownValue = value;
      render();
    }
    options.onValueChange?.(value);
  };

  /** The value with a new length of one pane, or null if nothing changes. */
  const resized = (index: number, length: number): SplitterValue | null => {
    const { panes, flexible, sizes, total, limits } = measure();
    if (total === 0) return null;
    const { min, max } = limits(index);
    const toSize = (pane: Pane, next: number): SplitterSize =>
      typeof pane.size === "number" ? Math.round(next) : `${Math.round((next / total) * 10_000) / 100}%`;
    const pane = panes[index]!;
    const next = Math.min(max, Math.max(min, length));
    const size = toSize(pane, next);
    if (Math.abs(next - (sizes[index] ?? 0)) < 0.5 || size === pane.size) return null;
    const value: Record<string, SplitterSize> = { ...getValue(), [pane.id]: size };
    // Panes that had no space for their size keep the size that they have now. Otherwise they would grow.
    panes.forEach((other, position) => {
      if (position === index || position === flexible || other.size === undefined) return;
      const shown = sizes[position] ?? 0;
      const wanted = Math.min(
        pixels(other.size, total),
        other.max === undefined ? Infinity : pixels(other.max, total),
      );
      if (shown < wanted - 1) value[other.id] = toSize(other, shown);
    });
    return value;
  };

  const lineOf = (event: Event) => {
    const line = eventElement(event)?.closest<HTMLElement>(".cf-splitter__line");
    if (!line || line.parentElement !== root) return null;
    const { flexible } = resolvePanes(getModels(), getValue());
    return { line, ...targetOf(lineElements().indexOf(line), flexible) };
  };
  const direction = () => (!isVertical() && isRtl(root) ? -1 : 1);

  let drag: { stop(): void; cancel(): void } | null = null;

  cleanup.add(
    addListener(root, "pointerdown", (event) => {
      const { button, isPrimary, pointerId, clientX, clientY } = event as PointerEvent;
      const target = button === 0 && isPrimary !== false ? lineOf(event) : null;
      if (!target || drag) return;
      const { line, pane, sign } = target;
      const start = isVertical() ? clientY : clientX;
      const length = measure().sizes[pane] ?? 0;
      const before = getValue();
      let current: SplitterValue | null = null;
      const gesture = createCleanup();
      const stop = () => {
        drag = null;
        gesture.destroy();
        delete line.dataset.dragging;
      };
      line.dataset.dragging = "";
      line.setPointerCapture?.(pointerId);
      gesture.add(
        addListener(line, "pointermove", (moveEvent) => {
          const move = moveEvent as PointerEvent;
          const distance = (isVertical() ? move.clientY : move.clientX) - start;
          const next = resized(pane, length + distance * sign * direction());
          if (!next) return;
          current = next;
          report(next);
        }),
      );
      const finish = () => {
        stop();
        if (current) options.onValueCommit?.(current);
      };
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
        gesture.add(addListener(line, type, finish));
      drag = {
        stop,
        cancel() {
          stop();
          line.releasePointerCapture?.(pointerId);
          if (current) report(before);
        },
      };
    }),
  );
  cleanup.add(() => drag?.stop());

  const reset = (pane: number) => {
    const id = getModels()[pane]?.id;
    if (id === undefined || !(id in getValue())) return;
    const next = { ...getValue() };
    delete next[id];
    report(next);
    options.onValueCommit?.(next);
  };

  cleanup.add(
    addListener(root, "dblclick", (event) => {
      const target = lineOf(event);
      if (target) reset(target.pane);
    }),
  );
  cleanup.add(
    addListener(root, "keydown", (event) => {
      const { key, altKey, ctrlKey, metaKey } = event as KeyboardEvent;
      const target = lineOf(event);
      if (!target || event.defaultPrevented || altKey || ctrlKey || metaKey) return;
      if (drag) {
        if (key === "Escape") {
          event.preventDefault();
          drag.cancel();
        }
        return;
      }
      const { pane, sign } = target;
      const arrows = isVertical() ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"];
      const length = measure().sizes[pane] ?? 0;
      let next: number;
      if (arrows.includes(key))
        next = length + (key === arrows[1] ? 1 : -1) * keyboardStep * sign * direction();
      else if (key === "Home") next = -Infinity;
      else if (key === "End") next = Infinity;
      else if (key === "Enter") {
        event.preventDefault();
        return reset(pane);
      } else return;
      event.preventDefault();
      const value = resized(pane, next);
      if (!value) return;
      report(value);
      options.onValueCommit?.(value);
    }),
  );

  if (!source) {
    const elements = paneElements();
    const { flexible } = resolvePanes(ownModels, ownValue);
    lineElements().forEach((line, index) => {
      attributes.set(line, "role", "separator");
      attributes.set(line, "tabindex", "0");
      attributes.set(line, "aria-orientation", isVertical() ? "horizontal" : "vertical");
      const pane = elements[targetOf(index, flexible).pane];
      if (pane) attributes.set(line, "aria-controls", pane.id);
    });
    render();
  }
  const Observer = ownerDocument(root).defaultView?.ResizeObserver;
  if (Observer) {
    const observer = new Observer(update);
    observer.observe(root);
    cleanup.add(() => observer.disconnect());
  }

  return {
    getValue,
    setValue(value) {
      if (source) return;
      ownValue = value;
      render();
    },
    update,
    destroy: () => cleanup.destroy(),
  };
}
