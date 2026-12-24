import { addListener, createCleanup, eventElement, isRtl, ownerDocument } from "./internal/dom.js";
import { moveNumber, scaleSteps, type NumberMoveOptions } from "./number.js";
import type { Controller } from "./types.js";

export interface NumberScrubOptions {
  /** Called when a drag starts. `value` is null for an empty field. Escape brings it back if `restore` is true. */
  start(): { value: number | null; restore: boolean };
  /** Limits and step size. */
  limits(): NumberMoveOptions;
  /** Shows and reports the number of one step. */
  write(value: number | null): void;
  /** Called at the end. `changed` is false if the value is back at its start. */
  end(changed: boolean): void;
}

const pixelsPerStep = 4;

/** Changes the number of a field when the person drags its label or its leading content along the line. */
export function createNumberScrubController(root: HTMLElement, options: NumberScrubOptions): Controller {
  const cleanup = createCleanup();
  const document = ownerDocument(root);
  const input = root.querySelector<HTMLInputElement>(".cf-number-field__input");
  let drag: { pointer: number; x: number; moved: boolean; ended: boolean } | null = null;
  let origin: { value: number | null; restore: boolean } = { value: null, restore: true };
  let value: number | null = null;
  let written = false;
  let ignoreClick = false;

  const finish = (cancelled: boolean) => {
    if (!drag?.moved || drag.ended) return;
    drag.ended = true;
    if (cancelled && origin.restore && value !== origin.value) {
      value = origin.value;
      options.write(value);
    }
    options.end(written && (!origin.restore || value !== origin.value));
  };
  const release = (event: Event, cancelled: boolean) => {
    if (!drag || (event as PointerEvent).pointerId !== drag.pointer) return;
    finish(cancelled);
    if (drag.moved) {
      // The browser sends a click after the drag. It must not move the focus into the field.
      ignoreClick = true;
      setTimeout(() => {
        ignoreClick = false;
      });
    }
    drag = null;
  };

  cleanup.add(
    addListener(root, "pointerdown", (event) => {
      const press = event as PointerEvent;
      const handle = eventElement(event)?.closest<HTMLElement>(".cf-field__label, .cf-number-field__leading");
      if (!handle || !input || press.button !== 0 || press.isPrimary === false) return;
      if (input.matches(":disabled") || input.readOnly) return;
      // No text selection. The click still follows and moves the focus into the field.
      event.preventDefault();
      handle.setPointerCapture?.(press.pointerId);
      drag = { pointer: press.pointerId, x: press.clientX, moved: false, ended: false };
    }),
  );
  cleanup.add(
    addListener(root, "pointermove", (event) => {
      const move = event as PointerEvent;
      if (!drag || drag.ended || move.pointerId !== drag.pointer) return;
      const steps = Math.trunc((move.clientX - drag.x) / pixelsPerStep);
      if (steps === 0) return;
      drag.x += steps * pixelsPerStep;
      if (!drag.moved) {
        drag.moved = true;
        written = false;
        origin = options.start();
        value = origin.value;
      }
      const next = moveNumber(value, scaleSteps(isRtl(root) ? -steps : steps, move), options.limits());
      if (next === value && (written || origin.restore)) return;
      value = next;
      written = true;
      options.write(next);
    }),
  );
  cleanup.add(addListener(root, "pointerup", (event) => release(event, false)));
  cleanup.add(addListener(root, "pointercancel", (event) => release(event, true)));
  cleanup.add(addListener(root, "lostpointercapture", (event) => release(event, false)));
  cleanup.add(
    addListener(
      document,
      "keydown",
      (event) => {
        if ((event as KeyboardEvent).key !== "Escape" || !drag?.moved || drag.ended) return;
        // The same key must not also close a dialog around the field.
        event.preventDefault();
        event.stopPropagation();
        finish(true);
      },
      true,
    ),
  );
  cleanup.add(
    addListener(
      root,
      "click",
      (event) => {
        if (ignoreClick) {
          event.preventDefault();
          event.stopPropagation();
          ignoreClick = false;
        } else if (eventElement(event)?.closest(".cf-number-field__leading")) input?.focus();
      },
      true,
    ),
  );
  return cleanup;
}
