import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createCalendarController,
  createComboboxController,
  createFieldListController,
  createLineChartController,
  createPollController,
  createReactionsController,
  createTreeController,
  createVoiceRecorderController,
  getLineChartDrawing,
} from "../src/index.js";

const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const tick = () => new Promise((resolve) => setTimeout(resolve));

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("turns the microphone off when the recording cannot start", async () => {
  document.body.innerHTML = `<div id="voice"></div>`;
  const stop = vi.fn();
  const close = vi.fn();
  Object.defineProperty(window, "navigator", {
    value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop }] }) } },
    configurable: true,
  });
  vi.stubGlobal(
    "MediaRecorder",
    class extends EventTarget {
      static isTypeSupported = () => true;
      state = "inactive";
    },
  );
  vi.stubGlobal(
    "AudioContext",
    class {
      close = close;
      createAnalyser = () => ({});
      createMediaStreamSource = () => {
        throw new Error("No source");
      };
    },
  );
  const controller = createVoiceRecorderController(find("#voice"));
  await controller.start();
  expect(find("#voice").dataset.state).toBe("error");
  expect(stop).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
  controller.destroy();
});

it("reads the first point of a time axis with a step", () => {
  const start = 1766534400003;
  const drawing = getLineChartDrawing({
    xType: "time",
    step: 60_000,
    series: [
      {
        label: "CPU",
        points: [
          { x: start, y: 0 },
          { x: start + 120_000, y: 20 },
        ],
      },
    ],
  });
  expect(drawing.positions[0]).toBe(start);
  expect(drawing.read(drawing.positions[0]!)).toMatchObject({
    active: true,
    index: 0,
    values: [{ text: "0" }],
  });
});

describe("form reset", () => {
  it("reports the initial value of a combobox once", async () => {
    document.body.innerHTML = `<form><div class="cf-combobox"><input role="combobox" /><input type="hidden" value="a" />
      <ul role="listbox"><li role="option" data-value="a">A</li><li role="option" data-value="b">B</li></ul></div></form>`;
    const onValueChange = vi.fn();
    const controller = createComboboxController(find(".cf-combobox"), { onValueChange });
    controller.select("b");
    onValueChange.mockClear();
    expect(controller.getValue()).toBe("b");
    find<HTMLFormElement>("form").reset();
    await tick();
    find<HTMLFormElement>("form").reset();
    await tick();
    expect(onValueChange).toHaveBeenCalledOnce();
    controller.destroy();
  });

  it("restores the text of a removed row", async () => {
    document.body.innerHTML = `<form><fieldset class="cf-field-list"><div class="cf-field-list__rows">
      <div class="cf-field-list__row"><input name="a" value="orig" /><input type="checkbox" checked />
      <select><option>One</option><option selected>Two</option></select>
      <button class="cf-field-list__remove" type="button"></button></div></div><template></template>
      <button class="cf-field-list__add" type="button">Add</button></fieldset></form>`;
    const controller = createFieldListController(find(".cf-field-list"));
    find<HTMLInputElement>("[name]").value = "edited";
    find<HTMLInputElement>("[type=checkbox]").checked = false;
    find<HTMLSelectElement>("select").value = "One";
    find(".cf-field-list__remove").click();
    find<HTMLFormElement>("form").reset();
    await tick();
    expect(find<HTMLInputElement>("[name]").value).toBe("orig");
    expect(find<HTMLInputElement>("[type=checkbox]").checked).toBe(true);
    expect(find<HTMLSelectElement>("select").value).toBe("Two");
    controller.destroy();
  });

  it("disables the vote button of a poll, and keeps an authored disabled option", async () => {
    document.body.innerHTML = `<form><label class="cf-poll__option"><input type="radio" name="p" value="a" />
      <span class="cf-poll__share"></span></label>
      <label class="cf-poll__option"><input type="radio" name="p" value="b" disabled /></label>
      <span class="cf-poll__status">Two people voted</span><button data-cf-poll-vote>Vote</button></form>`;
    const controller = createPollController(find<HTMLFormElement>("form"));
    expect(find<HTMLInputElement>("[value=b]").disabled).toBe(true);
    find("[value=a]").click();
    expect(find("button").getAttribute("aria-disabled")).toBeNull();
    find<HTMLFormElement>("form").reset();
    await tick();
    expect(find("button").getAttribute("aria-disabled")).toBe("true");
    controller.destroy();
    expect(find(".cf-poll__status").textContent).toBe("Two people voted");
  });
});

it("does not count a formatted number of reactions", () => {
  document.body.innerHTML = `<ul><li><button class="cf-reactions__item" aria-pressed="false">
    <span class="cf-reactions__count">1.2K</span></button></li></ul>`;
  const controller = createReactionsController(find("ul"));
  find("button").click();
  expect(find("button").getAttribute("aria-pressed")).toBe("true");
  expect(find(".cf-reactions__count").textContent).toBe("1.2K");
  controller.destroy();
});

it("ends a rename when the row goes away", async () => {
  const row = (id: string) =>
    `<li class="cf-tree__item" data-id="${id}"><div class="cf-tree__row"><span class="cf-tree__label">${id}</span></div></li>`;
  document.body.innerHTML = `<ul class="cf-tree">${row("a")}${row("b")}</ul>`;
  const controller = createTreeController(find(".cf-tree"), { onRename: vi.fn(), onMove: vi.fn() });
  controller.rename("a");
  find('[data-id="a"]').remove();
  await tick();
  const event = new Event("dragstart", { bubbles: true, cancelable: true });
  find('[data-id="b"] .cf-tree__row').dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  controller.destroy();
});

it("ignores invalid options in the attributes", () => {
  document.body.innerHTML = `<div id="calendar" data-month=""></div><div id="chart" data-cf-line-chart="{"></div>`;
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  createCalendarController(find("#calendar")).destroy();
  createLineChartController(find("#chart")).destroy();
  expect(report).toHaveBeenCalledOnce();
});
