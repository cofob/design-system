import type { LayerId } from "./scene";

export interface TourPosition {
  chapter: "intro" | "configure" | "parts";
  /** From 0 to 1. */
  explode: number;
  layer?: LayerId;
  /** Width of the text on the right side. 0 if the text is below the keyboard. */
  panel: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Reads the position of the page. Elements with `data-layer` are the steps of the exploded view. */
export function getTourPosition(): TourPosition {
  const configure = document.querySelector("#configure")!.getBoundingClientRect();
  const parts = document.querySelector("#parts")!.getBoundingClientRect();
  const panel = document.querySelector("[data-tour-panel]")!.getBoundingClientRect();
  const wide = panel.width < innerWidth * 0.6;
  const middle = innerHeight * (wide ? 0.5 : 0.75);
  const chapter = parts.top < middle ? "parts" : configure.top < middle ? "configure" : "intro";
  if (chapter !== "parts") return { chapter, explode: 0, panel: wide ? innerWidth - panel.left : 0 };

  let layer: LayerId | undefined;
  let nearest = Infinity;
  for (const step of document.querySelectorAll<HTMLElement>("[data-layer]")) {
    const { top, height } = step.getBoundingClientRect();
    const distance = Math.abs(top + height / 2 - middle);
    if (distance < nearest) {
      nearest = distance;
      layer = step.dataset.layer as LayerId;
    }
  }
  // It opens while the first screen height scrolls and closes at the end.
  const opened = clamp((middle - parts.top) / (innerHeight * 0.55));
  const closed = clamp((parts.bottom - innerHeight * 0.6) / (innerHeight * 0.4));
  const linear = Math.min(opened, closed);
  const explode = Math.round(linear * linear * (3 - 2 * linear) * 500) / 500;
  return { chapter, explode, layer, panel: wide ? innerWidth - panel.left : 0 };
}
