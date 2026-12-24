import { isRtl, ownerDocument } from "./dom.js";

const WINDOW_MARGIN = 8;
/** Space between a control and the menu below it. */
const OFFSET = 4;

/** The first position with enough space. */
function fit(size: number, space: number, ...positions: [number, ...number[]]): number | null {
  const last = space - size - WINDOW_MARGIN;
  return positions.find((position) => position >= WINDOW_MARGIN && position <= last) ?? null;
}

const clamp = (position: number, size: number, space: number) =>
  Math.max(WINDOW_MARGIN, Math.min(position, space - size - WINDOW_MARGIN));

export type MenuAnchor =
  | { side: "point"; x: number; y: number }
  /** Below the control, or above it. */
  | { side: "below"; element: Element }
  /** Next to the menu that has the item. Below the item if the window is too narrow. */
  | { side: "beside"; element: Element; menu: Element };

/** Gives an open menu in the top layer its position in the window. */
export function placeMenu(floating: HTMLElement, anchor: MenuAnchor): void {
  const { documentElement } = ownerDocument(floating);
  // The first frame of the animation is smaller than the menu.
  const width = floating.offsetWidth;
  const height = floating.offsetHeight;
  const rtl = isRtl(anchor.side === "point" ? floating : anchor.element);
  const horizontal = (start: number, end: number) => {
    const [preferred, other] = rtl ? [end - width, start] : [start, end - width];
    return { preferred, position: fit(width, documentElement.clientWidth, preferred, other) };
  };
  const vertical = (preferred: number, other: number) =>
    fit(height, documentElement.clientHeight, preferred, other) ??
    clamp(preferred, height, documentElement.clientHeight);

  let left: { preferred: number; position: number | null };
  let top: number;
  if (anchor.side === "point") {
    left = horizontal(anchor.x, anchor.x);
    top = vertical(anchor.y, anchor.y - height);
  } else {
    const box = anchor.element.getBoundingClientRect();
    const below = () => vertical(box.bottom + OFFSET, box.top - OFFSET - height);
    if (anchor.side === "below") {
      left = horizontal(box.left, box.right);
      top = below();
    } else {
      const menu = anchor.menu.getBoundingClientRect();
      // The first item stands next to the item that opens the menu.
      const inset = floating.clientTop + parseFloat(getComputedStyle(floating).paddingTop || "0");
      left = horizontal(menu.right, menu.left);
      top = left.position === null ? below() : vertical(box.top - inset, box.bottom + inset - height);
    }
  }
  floating.style.inset = "auto";
  floating.style.left = `${Math.round(left.position ?? clamp(left.preferred, width, documentElement.clientWidth))}px`;
  floating.style.top = `${Math.round(top)}px`;
}
