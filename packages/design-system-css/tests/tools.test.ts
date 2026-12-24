import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCalendarController,
  createLogController,
  createLogFormatter,
  createShortcuts,
  createTabsController,
  createTabsSync,
  formatShortcut,
  getAriaKeyShortcuts,
  getCalendarMonth,
  getCalendarStart,
  getCalendarTabStop,
  getShortcutKeys,
  getShortcutSeparator,
  initDesignSystem,
  moveCalendarDay,
  type ShortcutMap,
  type ShortcutsController,
} from "../src/index.js";

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (key: string, init: KeyboardEventInit = {}, target: Element = document.activeElement!) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};
const flush = () => new Promise((resolve) => setTimeout(resolve));

function stubStorage(): void {
  // Node may expose an unavailable localStorage in place of the jsdom one.
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
}

beforeEach(() => {
  document.body.innerHTML = "";
  stubStorage();
});

describe("Log", () => {
  it("formats the time and finds the tone", () => {
    const format = createLogFormatter();
    expect(format({ time: "2026-07-14T00:05:09Z", level: "WARN" })).toEqual({
      time: "00:05:09",
      dateTime: "2026-07-14T00:05:09.000Z",
      tone: "warning",
    });
    expect(format({ level: "info" })).toEqual({});
    expect(format({ level: "error", tone: "muted" })).toEqual({ tone: "muted" });
    expect(format({ time: "no time" })).toEqual({});
    expect(createLogFormatter({ timeZone: "Asia/Tokyo" })({ time: 0 }).time).toBe("09:00:00");
  });

  function setup({ top = 0, height = 500 } = {}) {
    document.body.innerHTML = `<div class="cf-log"><ol class="cf-log__lines"><li>1</li></ol></div>`;
    const log = find(".cf-log");
    const size = { height };
    Object.defineProperty(log, "clientHeight", { value: 100 });
    Object.defineProperty(log, "scrollHeight", { get: () => size.height });
    let position = top;
    Object.defineProperty(log, "scrollTop", {
      get: () => position,
      set: (value: number) => (position = Math.min(value, size.height - 100)),
    });
    const controller = createLogController(log);
    const add = async () => {
      size.height += 50;
      find(".cf-log__lines").append(document.createElement("li"));
      await flush();
    };
    const scrollTo = (value: number) => {
      log.scrollTop = value;
      log.dispatchEvent(new Event("scroll"));
    };
    return { log, controller, add, scrollTo };
  }

  it("follows the end only while the reader is there", async () => {
    const { log, controller, add, scrollTo } = setup();
    expect(log.scrollTop).toBe(400);
    await add();
    expect(log.scrollTop).toBe(450);
    scrollTo(200);
    await add();
    expect(log.scrollTop).toBe(200);
    scrollTo(500);
    await add();
    expect(log.scrollTop).toBe(550);
    controller.destroy();
    expect(log.style.overflowAnchor).toBe("");
    await add();
    expect(log.scrollTop).toBe(550);
  });

  it("keeps a restored position and notices a scroll without its event", async () => {
    const restored = setup({ top: 120 });
    expect(restored.log.scrollTop).toBe(120);
    restored.controller.destroy();
    const { log, add } = setup();
    log.scrollTop = 100;
    await add();
    expect(log.scrollTop).toBe(100);
  });
});

describe("calendar months", () => {
  it("has complete weeks from the first day of the week", () => {
    const month = getCalendarMonth("2026-02", { firstDayOfWeek: 7 });
    expect(month.title).toBe("February 2026");
    expect(month.weekdays[0]).toEqual({ short: "Sun", long: "Sunday" });
    expect(month.weeks).toHaveLength(4);
    expect(month.weeks[0]![0]).toMatchObject({ date: "2026-02-01", label: "Sunday, February 1, 2026" });
    const monday = getCalendarMonth("2026-02");
    expect(monday.weeks).toHaveLength(5);
    expect(monday.weeks[0]!.map((day) => day?.date ?? null)).toEqual([...Array(6).fill(null), "2026-02-01"]);
  });

  it("has all days of every month once", () => {
    for (let index = 0; index < 48; index += 1) {
      const date = new Date(Date.UTC(2024, index, 1));
      const month = date.toISOString().slice(0, 7);
      const days = getCalendarMonth(month, { firstDayOfWeek: (index % 7) + 1 })
        .weeks.flat()
        .filter(Boolean);
      expect(days).toHaveLength(new Date(Date.UTC(2024, index + 1, 0)).getUTCDate());
    }
  });

  it("respects the limits", () => {
    const limits = { min: "2026-07-06", max: "2026-07-20" };
    const month = getCalendarMonth("2026-07", limits);
    expect([month.previous, month.next]).toEqual([null, null]);
    expect(
      month.weeks
        .flat()
        .filter((day) => day && !day.outside)
        .map((day) => day!.number),
    ).toEqual(Array.from({ length: 15 }, (_, index) => String(index + 6)));
    expect(getCalendarStart({ ...limits, today: "2027-01-01" })).toBe("2026-07");
    expect(getCalendarStart({ value: "2025-03-04", ...limits })).toBe("2025-03");
    expect(getCalendarTabStop("2026-07", [null, "2026-08-01"], limits)).toBe("2026-07-06");
  });

  it.each([
    ["ArrowLeft", {}, "2026-01-30"],
    ["ArrowDown", {}, "2026-02-07"],
    ["Home", {}, "2026-01-26"],
    ["End", {}, "2026-02-01"],
    ["PageDown", {}, "2026-02-28"],
    ["PageUp", { shiftKey: true }, "2025-01-31"],
    ["ArrowLeft", { altKey: true }, null],
    ["a", {}, null],
  ])("moves with %s", (key, init, expected) => {
    expect(moveCalendarDay("2026-01-31", new KeyboardEvent("keydown", { key, ...init }))).toBe(expected);
  });

  it("moves in the direction of the text and stays in the limits", () => {
    const left = new KeyboardEvent("keydown", { key: "ArrowLeft" });
    expect(moveCalendarDay("2026-01-31", left, { rtl: true })).toBe("2026-02-01");
    expect(moveCalendarDay("2026-01-31", left, { min: "2026-01-31" })).toBe("2026-01-31");
  });
});

describe("Calendar controller", () => {
  it("selects days, changes months, and restores the element", () => {
    document.body.innerHTML = `<div class="cf-calendar" data-value="2026-07-14" data-max="2026-08-20">Loading</div>`;
    const root = find(".cf-calendar");
    const onValueChange = vi.fn();
    const onMonthChange = vi.fn();
    const calendar = createCalendarController(root, {
      onValueChange,
      onMonthChange,
      isDateDisabled: (date) => date === "2026-07-16",
      renderDay: (date) => (date === "2026-07-15" ? "2 events" : null),
    });
    const day = (date: string) => find(`[data-date="${date}"]`);
    expect(find(".cf-calendar__title").textContent).toBe("July 2026");
    expect(day("2026-07-14").getAttribute("aria-pressed")).toBe("true");
    expect(day("2026-07-15").textContent).toBe("Wednesday, July 15, 2026152 events");
    expect(root.querySelectorAll("[data-date][tabindex='0']")).toHaveLength(1);

    day("2026-07-15").click();
    day("2026-07-15").click();
    day("2026-07-16").click();
    expect(onValueChange.mock.calls).toEqual([["2026-07-15"]]);
    expect(calendar.getValue()).toBe("2026-07-15");
    expect(document.activeElement).toBe(day("2026-07-15"));

    expect(press("PageDown").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(day("2026-08-15"));
    expect(onMonthChange.mock.calls).toEqual([["2026-08"]]);
    find(".cf-calendar__next").click();
    expect(calendar.getMonth()).toBe("2026-08");
    find(".cf-calendar__previous").click();
    expect(calendar.getMonth()).toBe("2026-07");

    calendar.destroy();
    expect(root.textContent).toBe("Loading");
  });

  it("starts with initDesignSystem", () => {
    document.body.innerHTML = `<div class="cf-calendar" data-cf-calendar data-month="2026-07"></div>`;
    const system = initDesignSystem(document);
    expect(document.querySelectorAll(".cf-calendar__day")).toHaveLength(31);
    system.destroy();
    expect(find(".cf-calendar").innerHTML).toBe("");
  });
});

describe("shortcuts", () => {
  let controller: ShortcutsController | undefined;
  const start = (map: ShortcutMap, options = {}) => (controller = createShortcuts(map, options));
  afterEach(() => {
    controller?.destroy();
    vi.useRealTimers();
  });

  it("writes a sequence", () => {
    expect(formatShortcut("g o", true)).toBe("G O");
    expect(getShortcutKeys("g o")).toEqual(["G", "O"]);
    expect(getShortcutSeparator("g o")).toBe("then");
    expect(getShortcutSeparator("mod+k")).toBe("+");
    expect(getAriaKeyShortcuts("g o")).toBe("");
    expect(formatShortcut("Page Down")).toBe("Page Down");
  });

  it("accepts the name of a key in lowercase and uppercase", () => {
    const play = vi.fn();
    start({ Space: play });
    press(" ", {}, document.body);
    expect(play).toHaveBeenCalledOnce();
  });

  it("runs actions and prevents the default, except after false", () => {
    const save = vi.fn();
    const remove = vi.fn();
    start({ "mod+s": save, delete: remove, backspace: remove, "mod+c": () => false });
    expect(press("s", { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(press("s").defaultPrevented).toBe(false);
    expect(press("S", { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    press("Delete");
    press("Backspace");
    expect(press("c", { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(save).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(2);
    controller!.destroy();
    press("Delete");
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it("finds signs on layouts that need Shift, and letters on layouts without Latin letters", () => {
    const help = vi.fn();
    const zoom = vi.fn();
    const move = vi.fn();
    start({ "?": help, "mod+/": zoom, m: move, "shift+n": move });
    press("?", { shiftKey: true });
    press("?");
    press("/", { shiftKey: true, ctrlKey: true });
    press("ь", { code: "KeyM" });
    press("N", { shiftKey: true });
    press("n");
    expect(help).toHaveBeenCalledTimes(2);
    expect(zoom).toHaveBeenCalledTimes(1);
    expect(move).toHaveBeenCalledTimes(2);
  });

  it("runs a sequence only in time and in order", () => {
    const open = vi.fn();
    const single = vi.fn();
    start({ "g o": open, o: single });
    const at = (key: string, time: number) => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true });
      Object.defineProperty(event, "timeStamp", { value: time });
      document.body.dispatchEvent(event);
    };
    at("g", 1000);
    at("Shift", 1100);
    at("o", 1200);
    expect([open, single].map((fn) => fn.mock.calls.length)).toEqual([1, 0]);
    at("g", 5000);
    at("o", 7000);
    expect([open, single].map((fn) => fn.mock.calls.length)).toEqual([1, 1]);
    at("g", 8000);
    at("x", 8100);
    at("o", 8200);
    expect([open, single].map((fn) => fn.mock.calls.length)).toEqual([1, 2]);
  });

  it("leaves the keys of controls and text fields alone", () => {
    document.body.innerHTML = `<input /><textarea></textarea><select></select><div contenteditable="true" tabindex="0"></div>
      <button>Play</button><div id="canvas" role="application" tabindex="0"></div>`;
    const calls: string[] = [];
    const log = (name: string) => () => calls.push(name);
    start({
      m: log("m"),
      space: log("space"),
      "mod+s": log("save"),
      "mod+z": log("undo"),
      home: log("home"),
    });
    const all = (selector: string) => {
      calls.length = 0;
      const target = find(selector);
      press("m", {}, target);
      press(" ", {}, target);
      press("s", { ctrlKey: true }, target);
      press("z", { ctrlKey: true }, target);
      press("Home", {}, target);
      return [...calls];
    };
    for (const field of ["input", "textarea", "select", "[contenteditable]"])
      expect(all(field), field).toEqual(["save"]);
    expect(all("button")).toEqual(["m", "save", "undo"]);
    expect(all("#canvas")).toEqual(["m", "space", "save", "undo", "home"]);
    expect(all("body")).toEqual(["m", "space", "save", "undo", "home"]);
    find("button").addEventListener("keydown", (event) => event.preventDefault());
    expect(all("button")).toEqual([]);
  });

  it("does nothing while a dialog or a menu is open", () => {
    const action = vi.fn();
    start({ "mod+s": action });
    document.body.innerHTML = `<dialog open></dialog>`;
    press("s", { ctrlKey: true }, document.body);
    document.body.innerHTML = `<div role="menu" data-state="open"></div>`;
    press("s", { ctrlKey: true }, document.body);
    expect(action).not.toHaveBeenCalled();
    document.body.innerHTML = `<div role="menu" data-state="closed"></div>`;
    press("s", { ctrlKey: true }, document.body);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("turns off single keys", () => {
    document.body.innerHTML = `<div id="canvas" role="application" tabindex="0"></div>`;
    const single = vi.fn();
    const other = vi.fn();
    const map = { m: single, "?": single, "g o": single, "mod+s": other, delete: other };
    start(map, { singleKeys: false });
    const all = () => {
      for (const key of ["m", "?", "g", "o", "Delete"]) press(key);
      press("s", { ctrlKey: true });
    };
    all();
    expect([single, other].map((fn) => fn.mock.calls.length)).toEqual([0, 2]);
    press("m", {}, find("#canvas"));
    expect(single).toHaveBeenCalledTimes(1);
    controller!.update(map);
    all();
    expect(single).toHaveBeenCalledTimes(4);
  });
});

describe("tabs with a sync key", () => {
  const tabs = (key: string, names: string[]) => `<div class="cf-tabs" data-sync-key="${key}">
    <div role="tablist">${names.map((name) => `<button role="tab" data-value="${name}">${name}</button>`).join("")}</div>
    ${names.map(() => `<div role="tabpanel"></div>`).join("")}</div>`;

  it("have the same selection and save it", () => {
    document.body.innerHTML =
      tabs("os", ["mac", "linux"]) + tabs("os", ["linux", "windows"]) + tabs("a", ["mac", "linux"]);
    const roots = [...document.querySelectorAll<HTMLElement>(".cf-tabs")];
    const onValueChange = vi.fn();
    const controllers = roots.map((root) => createTabsController(root, { onValueChange }));
    const values = () => controllers.map((controller) => controller.getValue());
    roots[1]!.querySelectorAll("button")[1]!.click();
    expect(values()).toEqual(["mac", "windows", "mac"]);
    roots[0]!.querySelectorAll("button")[1]!.click();
    expect(values()).toEqual(["linux", "linux", "mac"]);
    expect(onValueChange.mock.calls).toEqual([["windows"], ["linux"], ["linux"]]);
    controllers.forEach((controller) => controller.destroy());

    document.body.innerHTML = tabs("os", ["mac", "linux"]);
    const next = createTabsController(find(".cf-tabs"));
    expect(next.getValue()).toBe("linux");
    next.destroy();
  });

  it("work without storage", () => {
    const denied = () => {
      throw new Error("denied");
    };
    vi.stubGlobal("localStorage", { getItem: denied, setItem: denied });
    const onValue = vi.fn();
    const first = createTabsSync("os", onValue);
    const second = createTabsSync("os", vi.fn());
    expect(first.get()).toBeNull();
    second.set("linux");
    expect(onValue).toHaveBeenCalledWith("linux");
    first.destroy();
    second.set("mac");
    expect(onValue).toHaveBeenCalledTimes(1);
    second.destroy();
  });
});
