import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createAudioPlayerController,
  createComboboxController,
  createVideoPlayerController,
} from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function mountCombobox(value = "") {
  document.body.innerHTML = `
    <form>
      <div data-cf-combobox>
        <label for="framework">Framework</label>
        <input id="framework" data-cf-combobox-input>
        <input type="hidden" name="framework" data-cf-combobox-value value="${value}">
        <div data-cf-combobox-listbox>
          <div role="option" data-value="astro" data-label="Astro">Astro <span>Content sites</span></div>
          <div role="option" data-value="react" data-label="React">React</div>
          <div role="option" data-value="svelte" data-label="Svelte">Svelte</div>
        </div>
      </div>
    </form>
    <button id="outside">Outside</button>
  `;
  const root = document.querySelector<HTMLElement>("[data-cf-combobox]")!;
  const form = document.querySelector("form")!;
  const input = root.querySelector<HTMLInputElement>("[data-cf-combobox-input]")!;
  const listbox = root.querySelector<HTMLElement>("[data-cf-combobox-listbox]")!;
  const onValueChange = vi.fn();
  const controller = createComboboxController(root, { onValueChange });
  const press = (key: string, init: KeyboardEventInit = {}) =>
    input.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  const type = (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const active = () => root.querySelector("[data-active]")?.getAttribute("data-value") ?? null;
  const submitted = () => new FormData(form).get("framework");
  return { controller, root, form, input, listbox, onValueChange, press, type, active, submitted };
}

describe("combobox controller", () => {
  it("offers every option and highlights the selection when reopened", () => {
    const { input, root, active, press, submitted } = mountCombobox("svelte");
    input.focus();
    expect(root.querySelectorAll("[role='option']:not([hidden])")).toHaveLength(3);
    expect(active()).toBe("svelte");
    press("Enter");
    expect(submitted()).toBe("svelte");
  });

  it("reopens on click and on ArrowDown without skipping the first option", () => {
    const { input, controller, active, press } = mountCombobox();
    input.focus();
    press("Escape");
    expect(controller.isOpen()).toBe(false);
    press("ArrowDown");
    expect(active()).toBe("astro");
    press("Escape");
    input.click();
    expect(controller.isOpen()).toBe(true);
  });

  it("selects the first match with Enter and searches descriptions", () => {
    const { input, press, type, submitted } = mountCombobox();
    input.focus();
    type("content");
    press("Enter");
    expect(submitted()).toBe("astro");
    expect(input.value).toBe("Astro");
  });

  it("leaves Enter to an active IME composition", () => {
    const { input, press, type, onValueChange } = mountCombobox();
    input.focus();
    type("re");
    press("Enter", { isComposing: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("clears the submitted value with the text and reverts unmatched text on blur", () => {
    const { input, type, submitted, onValueChange } = mountCombobox("svelte");
    input.focus();
    type("sve nonsense");
    document.querySelector<HTMLButtonElement>("#outside")!.focus();
    expect(input.value).toBe("Svelte");
    expect(submitted()).toBe("svelte");

    input.focus();
    type("");
    expect(submitted()).toBe("");
    expect(onValueChange).toHaveBeenLastCalledWith("", "");
  });

  it("selects on click rather than pointerdown so touch scrolling is possible", () => {
    const { input, root, submitted } = mountCombobox();
    const option = root.querySelector<HTMLElement>("[data-value='react']")!;
    input.focus();
    option.dispatchEvent(new Event("pointerdown", { bubbles: true, cancelable: true }));
    expect(submitted()).toBe("");
    const mousedown = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    option.dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);
    option.click();
    expect(submitted()).toBe("react");
  });

  it("restores its initial selection on form reset", async () => {
    const { input, form, controller, press, type, submitted } = mountCombobox("svelte");
    input.focus();
    type("react");
    press("Enter");
    expect(submitted()).toBe("react");
    form.reset();
    await vi.waitFor(() => expect(submitted()).toBe("svelte"));
    expect(input.value).toBe("Svelte");
    expect(controller.getValue()).toBe("svelte");
  });

  it("names the listbox after the field label and cleans up", () => {
    const { listbox, controller } = mountCombobox();
    expect(document.getElementById(listbox.getAttribute("aria-labelledby")!)?.textContent).toBe("Framework");
    controller.destroy();
    expect(listbox.hasAttribute("aria-labelledby")).toBe(false);
    expect(document.querySelector("label")!.id).toBe("");
  });
});

function mountMedia(kind: "audio" | "video", duration: number) {
  const time = { current: 0 };
  document.body.innerHTML = `
    <div>
      <${kind}></${kind}>
      <button data-cf-${kind}-play></button>
      <input type="range" step="any" data-cf-${kind}-timeline>
      <span data-cf-${kind}-time></span>
      <button data-cf-${kind}-mute></button>
      <input type="range" min="0" max="1" step="0.01" data-cf-${kind}-volume>
      <button data-cf-video-fullscreen></button>
    </div>
  `;
  const root = document.body.firstElementChild as HTMLElement;
  const media = root.querySelector<HTMLMediaElement>(kind)!;
  vi.spyOn(media, "pause").mockImplementation(() => undefined);
  Object.defineProperty(media, "duration", { configurable: true, get: () => duration });
  Object.defineProperty(media, "currentTime", {
    configurable: true,
    get: () => time.current,
    set: (value: number) => {
      time.current = value;
    },
  });
  const controller = kind === "audio" ? createAudioPlayerController(root) : createVideoPlayerController(root);
  return { root, media, controller, time, label: root.querySelector(`[data-cf-${kind}-time]`)! };
}

describe.each(["audio", "video"] as const)("%s player controller", (kind) => {
  it("formats media of an hour or longer", () => {
    const { controller, label } = mountMedia(kind, 3725);
    controller.seek(3661);
    expect(label.textContent).toBe("1:01:01 / 1:02:05");
  });

  it("keeps a live stream position instead of jumping to its start", () => {
    const { controller, label, time } = mountMedia(kind, Number.POSITIVE_INFINITY);
    controller.seek(100);
    expect(time.current).toBe(100);
    expect(label.textContent).toBe("1:40 / 0:00");
    controller.seek(Number.NaN);
    expect(time.current).toBe(100);
  });

  it("follows volume changes made outside its controls and unmutes to the same level", () => {
    const { controller, media, root } = mountMedia(kind, 60);
    media.volume = 0.3;
    media.muted = true;
    media.dispatchEvent(new Event("volumechange"));
    expect(root.dataset.muted).toBe("true");
    controller.toggleMute();
    expect(media.volume).toBeCloseTo(0.3);
  });

  it("removes generated value text on destroy", () => {
    const { controller, root } = mountMedia(kind, 60);
    controller.destroy();
    expect(root.querySelectorAll("[aria-valuetext]")).toHaveLength(0);
  });
});

it("does not raise an unhandled rejection when fullscreen is denied", async () => {
  const { root } = mountMedia("video", 60);
  const onUnhandled = vi.fn();
  process.on("unhandledRejection", onUnhandled);
  root.requestFullscreen = () => Promise.reject(new TypeError("denied"));
  root.querySelector<HTMLButtonElement>("[data-cf-video-fullscreen]")!.click();
  await new Promise((resolve) => setTimeout(resolve, 20));
  process.off("unhandledRejection", onUnhandled);
  expect(onUnhandled).not.toHaveBeenCalled();
});
