import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  createAudioPlayerController,
  createChatThreadController,
  createEmojiPickerController,
  createMessageComposerController,
  createPollController,
  createReactionsController,
  createVoiceRecorderController,
  getFileExtension,
  getPollResults,
  getWaveformPath,
  showChatMessage,
  toggleTextMark,
} from "../src/index.js";
import { resampleWaveform } from "../src/waveform.js";

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));

beforeEach(() => vi.useRealTimers());
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

it("reads the extension of a file", () => {
  expect(getFileExtension("Route.pdf")).toBe("PDF");
  expect(getFileExtension("archive.tar.gz")).toBe("GZ");
  expect(getFileExtension("README")).toBe("");
  expect(getFileExtension("notes.markdown")).toBe("");
});

it("changes the number of levels of a waveform", () => {
  expect(resampleWaveform([0.2, 0.8, 0.4, 0.6], 2)).toEqual([0.8, 0.6]);
  expect(resampleWaveform([0.5], 3)).toEqual([0.5, 0.5, 0.5]);
  expect(resampleWaveform([], 2)).toEqual([0, 0]);
  expect(getWaveformPath([1]).match(/M/gu)).toHaveLength(40);
});

it("adds, removes, and nests text marks", () => {
  document.body.innerHTML = "<textarea></textarea>";
  const input = get<HTMLTextAreaElement>("textarea");
  const onInput = vi.fn();
  input.addEventListener("input", onInput);
  input.value = "say hello now";
  input.setSelectionRange(3, 10);
  toggleTextMark(input, "**");
  expect(input.value).toBe("say **hello** now");
  expect(input.value.slice(input.selectionStart, input.selectionEnd)).toBe("hello");
  toggleTextMark(input, "*");
  expect(input.value).toBe("say ***hello*** now");
  toggleTextMark(input, "**");
  expect(input.value).toBe("say *hello* now");
  toggleTextMark(input, "*");
  expect(input.value).toBe("say hello now");
  expect(onInput).toHaveBeenCalledTimes(4);
});

it("calculates the results of a poll", () => {
  const options = [{ id: "a", votes: 2 }, { id: "b" }];
  expect(getPollResults(options, ["b"])).toEqual({ total: 3, shares: [67, 33] });
  expect(getPollResults([{ id: "a" }], [])).toEqual({ total: 0, shares: [0] });
});

it("shows the results of an HTML poll after a vote and opens it again", async () => {
  document.body.innerHTML = `<form>
    <label class="cf-poll__option" data-votes="1"><input type="radio" name="p" value="a"><span class="cf-poll__share"></span></label>
    <label class="cf-poll__option" data-votes="2"><input type="radio" name="p" value="b"><span class="cf-poll__share"></span></label>
    <span class="cf-poll__status"></span><button data-cf-poll-vote>Vote</button></form>`;
  const form = get<HTMLFormElement>("form");
  const sent = vi.fn(() => new FormData(form).get("p"));
  form.addEventListener("submit", sent);
  const controller = createPollController(form);
  expect(get("button").getAttribute("aria-disabled")).toBe("true");
  form.requestSubmit();
  expect(sent).not.toHaveBeenCalled();
  get<HTMLInputElement>("input").click();
  expect(get("button").hasAttribute("aria-disabled")).toBe(false);
  form.requestSubmit();
  expect(sent).toHaveReturnedWith("a");
  await settled();
  expect(form.dataset.voted).toBe("true");
  expect([...document.querySelectorAll(".cf-poll__share")].map((node) => node.textContent)).toEqual([
    "50%",
    "50%",
  ]);
  expect(get(".cf-poll__status").textContent).toBe("4 votes");
  expect(get("button").textContent).toBe("Change vote");
  form.requestSubmit();
  expect(form.hasAttribute("data-voted")).toBe(false);
  expect(sent).toHaveBeenCalledTimes(1);
  controller.destroy();
  expect(get("button").textContent).toBe("Vote");
  expect(get<HTMLInputElement>("input").disabled).toBe(false);
});

it("toggles HTML reactions and moves the focus from a reaction that goes away", async () => {
  const item = (id: string, count: number, pressed: boolean) =>
    `<li><button id="${id}" class="cf-reactions__item" aria-pressed="${pressed}"><span class="cf-reactions__count">${count}</span></button></li>`;
  document.body.innerHTML = `<ul>${item("a", 1, true)}${item("b", 2, false)}</ul>`;
  const controller = createReactionsController(get("ul"));
  get("#b").click();
  expect(get("#b").getAttribute("aria-pressed")).toBe("true");
  expect(get("#b").textContent).toBe("3");
  get("#a").focus();
  get("#a").click();
  expect(document.querySelector("#a")).toBeNull();
  await vi.waitFor(() => expect(document.activeElement).toBe(get("#b")));
  controller.destroy();
  get("#b").click();
  expect(get("#b").textContent).toBe("3");
});

it("searches an emoji picker and keeps one item in the Tab order", () => {
  const item = (label: string, words: string) =>
    `<button class="cf-emoji-picker__item" aria-label="${label}" data-keywords="${words}"></button>`;
  document.body.innerHTML = `<div id="picker"><input data-cf-emoji-search>
    <div class="cf-emoji-picker__group">${item("Smile", "happy")}${item("Laugh", "happy joke")}</div>
    <div class="cf-emoji-picker__group">${item("Tree", "forest")}</div><p data-cf-emoji-empty hidden>Nothing</p></div>`;
  const controller = createEmojiPickerController(get("#picker"));
  const stops = () =>
    [...document.querySelectorAll("[tabindex='0']")].map((node) => node.getAttribute("aria-label"));
  const search = get<HTMLInputElement>("input");
  const type = (value: string) => {
    search.value = value;
    search.dispatchEvent(new Event("input"));
  };
  expect(stops()).toEqual(["Smile"]);
  press(search, "ArrowDown");
  press(document.activeElement!, "ArrowRight");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Laugh");
  expect(stops()).toEqual(["Laugh"]);
  type("FOR");
  expect(stops()).toEqual(["Tree"]);
  expect(get<HTMLElement>(".cf-emoji-picker__group").hidden).toBe(true);
  const onClick = vi.fn();
  get("[aria-label=Tree]").addEventListener("click", onClick);
  press(search, "Enter");
  expect(onClick).toHaveBeenCalledOnce();
  type("nothing here");
  expect(get("[data-cf-emoji-empty]").hidden).toBe(false);
  controller.destroy();
  expect(document.querySelectorAll("[tabindex], .cf-emoji-picker__item[hidden]")).toHaveLength(0);
});

it("receives pasted files, and keeps pasted text", () => {
  document.body.innerHTML = `<div class="cf-panel"><form><textarea class="cf-message-composer__input"></textarea>
    <button data-cf-message-send></button></form></div>`;
  const onFiles = vi.fn();
  const controller = createMessageComposerController(get<HTMLFormElement>("form"), { onFiles });
  const file = new File(["a"], "a.txt");
  const send = (target: Element, type: string, data: object) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    target.dispatchEvent(Object.assign(event, data));
    return event;
  };
  send(get("textarea"), "paste", { clipboardData: { files: [file], types: ["Files"] } });
  expect(onFiles).toHaveBeenLastCalledWith([file]);
  const text = send(get("textarea"), "paste", {
    clipboardData: { files: [file], types: ["text/plain", "Files"] },
  });
  expect(text.defaultPrevented).toBe(false);
  send(get(".cf-panel"), "dragover", { dataTransfer: { types: ["Files"] } });
  expect(get("form").dataset.dragging).toBe("true");
  send(get(".cf-panel"), "drop", { dataTransfer: { types: ["Files"], files: [file, file] } });
  expect(get("form").dataset.dragging).toBeUndefined();
  expect(onFiles).toHaveBeenLastCalledWith([file, file]);
  controller.destroy();
  send(get(".cf-panel"), "drop", { dataTransfer: { types: ["Files"], files: [file] } });
  expect(onFiles).toHaveBeenCalledTimes(2);
});

it("draws the waveform of an HTML audio player without volume elements", () => {
  document.body.innerHTML = `<div data-waveform="0.2 1"><audio></audio><button data-cf-audio-play></button>
    <input type="range" data-cf-audio-timeline><span data-cf-audio-time></span></div>`;
  const controller = createAudioPlayerController(get("div"));
  expect(document.querySelectorAll(".cf-audio-player__waveform path")).toHaveLength(2);
  controller.destroy();
  expect(document.querySelector("svg")).toBeNull();
});

/** Each row is 50px high, and the view shows two of them. */
function setupThread(ids: number[], options = {}, extra = "") {
  const row = (id: number) =>
    `<li class="cf-chat__row" data-message-id="${id}"><span class="cf-chat__text">m${id}</span></li>`;
  document.body.innerHTML = `<ol tabindex="0" ${extra}>${ids.map(row).join("")}<li class="cf-chat__new">
    <span data-cf-chat-status></span><button data-cf-chat-new hidden><span data-cf-chat-new-count></span></button>
    <button data-cf-chat-end hidden></button></li></ol>`;
  const thread = get("ol");
  let top = 0;
  const all = () => [...thread.querySelectorAll(".cf-chat__row")];
  const max = () => Math.max(0, all().length * 50 - 100);
  Object.defineProperties(thread, {
    clientHeight: { value: 100 },
    scrollHeight: { get: () => all().length * 50 },
    scrollTop: {
      get: () => Math.min(top, max()),
      set: (value) => (top = Math.max(0, Math.min(value, max()))),
    },
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const index = all().indexOf(this.closest(".cf-chat__row") as Element);
    if (this === thread) return { top: 0, bottom: 100, height: 100 } as DOMRect;
    const start = index * 50 - thread.scrollTop;
    return { top: start, bottom: start + 50, height: 50 } as DOMRect;
  });
  const show = (next: number[]) => {
    for (const element of all())
      if (!next.includes(Number((element as HTMLElement).dataset.messageId))) element.remove();
    let last: Element | null = null;
    for (const id of next) {
      let element: Element | null = thread.querySelector(`[data-message-id="${id}"]`);
      if (!element) {
        const box = document.createElement("template");
        box.innerHTML = row(id);
        element = box.content.firstElementChild!;
        if (last) last.after(element);
        else thread.prepend(element);
      }
      last = element;
    }
  };
  const controller = createChatThreadController(thread, options);
  const scroll = (value: number) => {
    thread.scrollTop = value;
    thread.dispatchEvent(new Event("scroll"));
  };
  return { thread, controller, show, scroll };
}
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const settled = () => new Promise((resolve) => setTimeout(resolve));

it("asks for older messages near the start and keeps the view", async () => {
  const onLoadOlder = vi.fn();
  const { thread, controller, show, scroll } = setupThread(
    range(11, 20),
    { onLoadOlder },
    'data-has-older="true"',
  );
  expect(thread.scrollTop).toBe(400);
  expect(onLoadOlder).not.toHaveBeenCalled();
  scroll(60);
  scroll(50);
  expect(onLoadOlder).toHaveBeenCalledOnce();
  show(range(6, 15));
  await settled();
  expect(thread.scrollTop).toBe(300);
  expect(get("[data-cf-chat-new]").hidden).toBe(true);
  controller.destroy();
  vi.restoreAllMocks();
});

it("does not count later messages as new and goes to the end", async () => {
  const onLoadNewer = vi.fn();
  const onJumpToEnd = vi.fn(() => {
    harness.thread.dataset.hasNewer = "false";
    harness.show(range(91, 100));
  });
  const harness: ReturnType<typeof setupThread> = setupThread(
    range(1, 10),
    { onLoadNewer, onJumpToEnd },
    'data-has-newer="true"',
  );
  const { thread, controller, show, scroll } = harness;
  expect(get("[data-cf-chat-end]").hidden).toBe(false);
  scroll(350);
  expect(onLoadNewer).toHaveBeenCalledOnce();
  show(range(6, 15));
  await settled();
  expect(thread.scrollTop).toBe(100);
  expect(get("[data-cf-chat-new]").hidden).toBe(true);
  get("[data-cf-chat-end]").click();
  await settled();
  expect(onJumpToEnd).toHaveBeenCalledOnce();
  expect(thread.scrollTop).toBe(400);
  expect(get("[data-cf-chat-end]").hidden).toBe(true);
  controller.destroy();
  vi.restoreAllMocks();
});

it("shows a message and moves the focus with the arrow keys", () => {
  const { thread, controller } = setupThread(range(1, 10), {}, 'data-focusable-messages="true"');
  expect(showChatMessage(thread, "5")).toBe(true);
  expect(document.activeElement).toBe(get('[data-message-id="5"]'));
  expect(get('[data-message-id="5"]').dataset.shown).toBe("true");
  expect(thread.scrollTop).toBe(175);
  press(document.activeElement!, "ArrowUp");
  expect(document.activeElement).toBe(get('[data-message-id="4"]'));
  thread.focus();
  press(thread, "ArrowUp");
  expect((document.activeElement as HTMLElement).dataset.messageId).toBe("5");
  expect(showChatMessage(thread, "404")).toBe(false);
  controller.destroy();
  vi.restoreAllMocks();
});

const recorderMarkup = `<div id="voice"><button data-cf-voice-cancel></button><span data-cf-voice-status></span>
  <span data-cf-voice-time></span><span data-cf-voice-levels></span><button data-cf-voice-send disabled></button></div>`;

it("reports a missing microphone and can be canceled with Escape", async () => {
  document.body.innerHTML = recorderMarkup;
  const onCancel = vi.fn();
  const controller = createVoiceRecorderController(get("#voice"), { onCancel });
  await controller.start();
  expect(get("#voice").dataset.state).toBe("error");
  expect(get("[data-cf-voice-status]").textContent).toBe("The microphone is not available.");
  expect(get<HTMLButtonElement>("[data-cf-voice-send]").disabled).toBe(true);
  press(get("[data-cf-voice-cancel]"), "Escape");
  expect(onCancel).toHaveBeenCalledOnce();
  controller.destroy();
});

it("sends a recording and turns the microphone off", async () => {
  document.body.innerHTML = recorderMarkup;
  const stopTrack = vi.fn();
  const getUserMedia = vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] }));
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  Object.defineProperty(window, "navigator", {
    value: { mediaDevices: { getUserMedia } },
    configurable: true,
  });
  vi.stubGlobal(
    "MediaRecorder",
    class extends EventTarget {
      static isTypeSupported = () => true;
      state = "inactive";
      mimeType = "audio/webm";
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.dispatchEvent(Object.assign(new Event("dataavailable"), { data: new Blob(["sound"]) }));
      }
    },
  );
  vi.stubGlobal(
    "AudioContext",
    class {
      createAnalyser = () => ({ getFloatTimeDomainData: (samples: Float32Array) => samples.fill(0.25) });
      createMediaStreamSource = () => ({ connect: vi.fn() });
      close = vi.fn();
    },
  );
  const onSend = vi.fn();
  const controller = createVoiceRecorderController(get("#voice"), { onSend });
  await controller.start();
  expect(get("#voice").dataset.state).toBe("recording");
  await new Promise((resolve) => setTimeout(resolve, 250));
  get("[data-cf-voice-send]").click();
  expect(onSend).toHaveBeenCalledOnce();
  const recording = onSend.mock.calls[0]![0];
  expect(recording.duration).toBe(1);
  expect(recording.waveform).toHaveLength(40);
  expect(recording.waveform[0]).toBeCloseTo(0.8);
  expect(recording.blob.type).toBe("audio/webm");
  expect(stopTrack).toHaveBeenCalledOnce();
  expect(get("#voice").dataset.state).toBe("idle");
  controller.destroy();
});
