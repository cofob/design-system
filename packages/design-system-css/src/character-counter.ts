import { addListener, createCleanup, onFormReset } from "./internal/dom.js";
import type { Controller } from "./types.js";

type TextControl = HTMLInputElement | HTMLTextAreaElement;

const announcementDelay = 1000;
const defaultLabel = "Characters left";

export interface CharacterCountOptions {
  /** Called when the number of characters changes, also after a form reset. */
  onCountChange?: (count: number) => void;
  /** Called after a pause in typing. The text is empty while the limit is not near. */
  onAnnounce?: (text: string) => void;
  /** Text for screen readers before the number of characters that are left. */
  label?: string;
}

export interface CharacterCountController extends Controller {
  /** Reads the control again after a script has changed its value. */
  update(): void;
}

/** Follows the length of a text control, and announces it only when 10% of `maxlength` or less is left. */
export function watchCharacterCount(
  control: TextControl,
  options: CharacterCountOptions = {},
): CharacterCountController {
  const cleanup = createCleanup();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = () => options.onCountChange?.(control.value.length);
  const announce = () => {
    const left = control.maxLength - control.value.length;
    const near = control.maxLength >= 0 && left <= control.maxLength / 10;
    options.onAnnounce?.(near ? `${options.label ?? defaultLabel}: ${left}` : "");
  };
  cleanup.add(
    addListener(control, "input", () => {
      update();
      clearTimeout(timer);
      timer = setTimeout(announce, announcementDelay);
    }),
  );
  cleanup.add(
    onFormReset(control, () => {
      clearTimeout(timer);
      update();
      options.onAnnounce?.("");
    }),
  );
  update();
  return {
    update,
    destroy() {
      clearTimeout(timer);
      cleanup.destroy();
    },
  };
}

/** Shows the number of characters of the input or textarea in the same `.cf-field`. */
export function createCharacterCounterController(root: HTMLElement): CharacterCountController {
  const control = root.closest(".cf-field")?.querySelector<TextControl>("input, textarea");
  if (!control) throw new Error("A character counter requires an input or a textarea in the same field.");

  const value = root.querySelector<HTMLElement>("[data-cf-character-counter-value]");
  const status = root.querySelector<HTMLElement>("[data-cf-character-counter-status]");
  const authored = value?.textContent ?? "";
  const label = root.dataset.label;
  const watcher = watchCharacterCount(control, {
    ...(label ? { label } : {}),
    onCountChange(count) {
      if (value) value.textContent = `${count}/${control.maxLength}`;
    },
    onAnnounce(text) {
      if (status) status.textContent = text;
    },
  });
  return {
    update: watcher.update,
    destroy() {
      watcher.destroy();
      if (value) value.textContent = authored;
      if (status) status.textContent = "";
    },
  };
}
