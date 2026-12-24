import { ownerDocument } from "./dom.js";

/** Open surfaces in opening order, shared by every controller on the page. */
const layers: Element[] = [];

export interface Layer {
  sync(open: boolean): void;
  /** Whether this surface is the one that an Escape press must close. */
  ownsEscape(event: Event): boolean;
}

function coveredByModal(element: Element): boolean {
  try {
    return Array.from(ownerDocument(element).querySelectorAll("dialog:modal")).some(
      (dialog) => !dialog.contains(element),
    );
  } catch {
    return false;
  }
}

export function createLayer(element: Element): Layer {
  return {
    sync(open) {
      const index = layers.indexOf(element);
      if (open && index < 0) layers.push(element);
      else if (!open && index >= 0) layers.splice(index, 1);
    },
    ownsEscape(event) {
      const { key, isComposing } = event as KeyboardEvent;
      if (key !== "Escape" || isComposing || event.defaultPrevented) return false;
      const index = layers.indexOf(element);
      const covered = layers.some(
        (other, otherIndex) =>
          other !== element &&
          other.isConnected &&
          !coveredByModal(other) &&
          (element.contains(other) || (otherIndex > index && !other.contains(element))),
      );
      return !covered && !coveredByModal(element);
    },
  };
}
