import { createDialogController } from "./dialog.js";
import {
  addListener,
  createCleanup,
  createId,
  eventElement,
  focusElement,
  focusOutside,
  isRtl,
  ownerDocument,
  ownsFocus,
  queryAll,
  restoreFocus,
  visibleText,
} from "./internal/dom.js";
import type { Controller } from "./types.js";

const SWIPE_DISTANCE = 48;

export interface LightboxControllerOptions {
  /** Called when the user opens, changes, or closes the image. Null means closed. */
  onIndexChange?: (index: number | null) => void;
}

export interface LightboxController extends Controller {
  getIndex(): number | null;
  /** Shows the image of the link at this position, or closes with null. */
  setIndex(index: number | null): void;
}

/** The links around images. Each one points to the full image, so it also works without JavaScript. */
function imageLinks(root: Element): HTMLAnchorElement[] {
  return queryAll<HTMLAnchorElement>(root, "a[href]").filter((link) => link.querySelector("img"));
}

function alternativeText(link: Element): string {
  const images = queryAll<HTMLImageElement>(link, "img");
  // A responsive image also contains the hidden image of the other theme.
  const image = images.find((item) => item.getClientRects().length > 0) ?? images[0];
  return image?.alt || link.getAttribute("aria-label") || "";
}

function captionText(link: Element): string {
  const figure = link.closest("figure");
  const caption =
    link.querySelector("figcaption") ??
    // The caption of a figure with several images describes all of them.
    (figure && imageLinks(figure).length === 1 ? figure.querySelector("figcaption") : null);
  return caption ? visibleText(caption) : "";
}

function createView(document: Document) {
  const element = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string) => {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  };
  const button = (className: string) => {
    const node = element("button", `cf-icon-button ${className}`);
    node.type = "button";
    node.dataset.variant = "ghost";
    return node;
  };
  const dialog = element("dialog", "cf-lightbox__dialog");
  const close = button("cf-lightbox__close");
  const stage = element("div", "cf-lightbox__stage");
  const bar = element("div", "cf-lightbox__bar");
  const previous = button("cf-lightbox__previous");
  const details = element("div", "cf-lightbox__details");
  const next = button("cf-lightbox__next");
  const alternative = element("span", "cf-visually-hidden");
  const caption = element("div", "cf-lightbox__caption");
  const counter = element("div", "cf-lightbox__counter");
  // Right-to-left text would show the total first.
  counter.dir = "ltr";
  dialog.id = createId("cf-lightbox");
  details.id = `${dialog.id}-details`;
  details.setAttribute("aria-live", "polite");
  details.setAttribute("aria-atomic", "true");
  dialog.setAttribute("aria-describedby", details.id);
  close.setAttribute("data-cf-dialog-close", "");
  const cross = element("span", "cf-icon");
  cross.setAttribute("aria-hidden", "true");
  cross.textContent = "×";
  close.append(cross);
  details.append(alternative, caption, counter);
  bar.append(previous, details, next);
  dialog.append(close, stage, bar);
  return { dialog, close, stage, previous, next, alternative, caption, counter };
}

/** Opens the images behind the thumbnail links of `root` in a modal dialog. */
export function createLightboxController(
  root: HTMLElement,
  options: LightboxControllerOptions = {},
): LightboxController {
  const cleanup = createCleanup();
  const document = ownerDocument(root);
  const view = createView(document);
  const { dialog, stage } = view;
  const preloaded = new Map<string, HTMLImageElement>();
  let index: number | null = null;
  let opener: Element | null = null;
  let press: { id: number; x: number; y: number } | null = null;
  let pressedStage = false;

  const dialogController = createDialogController(dialog, {
    onOpenChange(open) {
      if (open || index === null) return;
      index = null;
      options.onIndexChange?.(null);
    },
  });

  const preload = (link: HTMLAnchorElement | undefined) => {
    if (!link || preloaded.has(link.href)) return;
    const image = document.createElement("img");
    image.src = link.href;
    preloaded.set(link.href, image);
  };

  const translate = () => {
    const { label, closeLabel, previousLabel, nextLabel } = root.dataset;
    dialog.setAttribute("aria-label", label ?? "Image viewer");
    const names: [HTMLElement, string][] = [
      [view.close, closeLabel ?? "Close"],
      [view.previous, previousLabel ?? "Previous image"],
      [view.next, nextLabel ?? "Next image"],
    ];
    for (const [button, name] of names) {
      button.setAttribute("aria-label", name);
      button.title = name;
    }
  };

  const setIndex = (requested: number | null) => {
    const open = dialogController.isOpen();
    // The platform closed the dialog, for example on Escape, but its close event has not arrived yet.
    if (!open) index = null;
    if (requested === index) return;
    if (requested === null) {
      index = null;
      dialogController.close();
      return;
    }
    const links = imageLinks(root);
    const position = Math.min(Math.max(requested, 0), links.length - 1);
    const link = links[position];
    if (!link || position === index) return;

    // A new element never shows the last image under the new caption.
    const image = document.createElement("img");
    image.className = "cf-lightbox__image";
    image.alt = alternativeText(link);
    image.draggable = false;
    const settle = () => {
      if (image.parentNode !== stage) return;
      delete stage.dataset.loading;
      preload(links[(position + 1) % links.length]);
      preload(links[(position - 1 + links.length) % links.length]);
    };
    image.addEventListener("load", settle);
    image.addEventListener("error", settle);
    stage.dataset.loading = "true";
    stage.replaceChildren(image);
    image.src = link.href;

    const caption = captionText(link);
    view.alternative.textContent = caption === image.alt ? "" : image.alt;
    view.caption.textContent = caption;
    view.caption.hidden = !caption;
    view.counter.textContent = `${position + 1} / ${links.length}`;
    for (const element of [view.counter, view.previous, view.next]) element.hidden = links.length < 2;

    if (!open) {
      translate();
      // The dialog lives next to the thumbnails, so that it keeps their theme and direction.
      if (!dialog.isConnected) root.append(dialog);
      opener = focusOutside(dialog);
      dialogController.open();
    }
    index = position;
  };

  const change = (next: number) => {
    const current = index;
    setIndex(next);
    if (index !== current) options.onIndexChange?.(index);
  };
  const step = (offset: 1 | -1) => {
    const count = imageLinks(root).length;
    if (index !== null && count > 1) change((index + offset + count) % count);
  };

  cleanup.add(
    addListener(root, "click", (event) => {
      const { altKey, button, ctrlKey, metaKey, shiftKey } = event as MouseEvent;
      if (event.defaultPrevented || button !== 0 || altKey || ctrlKey || metaKey || shiftKey) return;
      const link = eventElement(event)?.closest<HTMLAnchorElement>("a[href]");
      const position = link ? imageLinks(root).indexOf(link) : -1;
      if (!link || position < 0) return;
      event.preventDefault();
      // Some browsers do not focus a clicked link, and focus returns to it.
      focusElement(link);
      change(position);
    }),
  );
  cleanup.add(addListener(view.previous, "click", () => step(-1)));
  cleanup.add(addListener(view.next, "click", () => step(1)));
  cleanup.add(
    addListener(dialog, "keydown", (event) => {
      const { altKey, ctrlKey, key, metaKey, shiftKey } = event as KeyboardEvent;
      if ((key !== "ArrowLeft" && key !== "ArrowRight") || altKey || ctrlKey || metaKey || shiftKey) return;
      event.preventDefault();
      step((key === "ArrowRight") === isRtl(dialog) ? -1 : 1);
    }),
  );
  cleanup.add(
    addListener(stage, "pointerdown", (event) => {
      const { clientX, clientY, isPrimary, pointerId, pointerType } = event as PointerEvent;
      pressedStage = event.target === stage;
      // A second finger starts a browser zoom, and a zoomed page moves under one finger.
      const zoomed = (document.defaultView?.visualViewport?.scale ?? 1) > 1.01;
      press =
        isPrimary && pointerType !== "mouse" && !zoomed ? { id: pointerId, x: clientX, y: clientY } : null;
    }),
  );
  cleanup.add(
    addListener(stage, "pointerup", (event) => {
      const { clientX, clientY, pointerId } = event as PointerEvent;
      if (press?.id !== pointerId) return;
      const x = clientX - press.x;
      const y = clientY - press.y;
      press = null;
      if (Math.abs(x) < SWIPE_DISTANCE || Math.abs(x) < Math.abs(y)) return;
      pressedStage = false;
      step(x > 0 === isRtl(dialog) ? 1 : -1);
    }),
  );
  cleanup.add(
    addListener(stage, "pointercancel", () => {
      press = null;
    }),
  );
  cleanup.add(
    addListener(stage, "click", (event) => {
      if (event.target === stage && pressedStage) dialogController.close();
    }),
  );

  return {
    getIndex: () => index,
    setIndex,
    destroy() {
      const open = index !== null;
      index = null;
      if (open) dialog.close?.();
      cleanup.destroy();
      dialogController.destroy();
      dialog.remove();
      preloaded.clear();
      if (open && opener?.isConnected && ownsFocus(root)) restoreFocus(opener);
    },
  };
}
