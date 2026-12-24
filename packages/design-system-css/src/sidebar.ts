import { createDialogController, type DialogController } from "./dialog.js";
import { addListener, createCleanup, eventElement, focusElement, queryAll, rootOf } from "./internal/dom.js";
import { VIEWPORT_QUERIES, watchMediaQuery } from "./media-query.js";

/**
 * Shows the navigation of a `[data-cf-sidebar]` element in its drawer on a narrow screen. The navigation is
 * one element: it moves into the drawer when the drawer opens, and back when it closes.
 */
export function createSidebarController(root: HTMLElement): DialogController {
  const nav = root.querySelector<HTMLElement>(":scope > .cf-sidebar__nav");
  const dialog = root.querySelector<HTMLDialogElement>(":scope > dialog");
  const body = dialog?.querySelector<HTMLElement>(".cf-drawer__body");
  if (!nav || !dialog || !body) throw new Error("Sidebar requires a navigation and a drawer.");

  const cleanup = createCleanup();
  const place = root.ownerDocument.createComment("cf-sidebar");
  const controller = createDialogController(dialog, {
    onOpenChange(open) {
      if (open) {
        nav.before(place);
        body.append(nav);
      } else place.replaceWith(nav);
    },
  });
  cleanup.add(
    addListener(body, "click", (event) => {
      if (followsLink(event as MouseEvent)) controller.close();
    }),
  );
  cleanup.add(
    watchMediaQuery(VIEWPORT_QUERIES.md, (wide) => {
      if (!wide || !controller.isOpen()) return;
      const restore = keepSidebarFocus(root);
      controller.close();
      restore();
    }),
  );

  return {
    ...controller,
    destroy() {
      controller.close();
      cleanup.destroy();
      controller.destroy();
    },
  };
}

/**
 * Call it before the open drawer of a sidebar closes because the screen becomes wide, and call the result after
 * the navigation is back in the page. The button of the drawer is hidden then, so the focus goes to the same
 * element of the navigation, or to its first one.
 */
export function keepSidebarFocus(root: Element): () => void {
  const elements = () =>
    queryAll(root, ".cf-sidebar__nav :is(a[href], button, summary, input, select, textarea)");
  const active = rootOf(root).activeElement;
  const inside = Boolean(active?.closest("dialog")) && root.contains(active);
  const index = active ? elements().indexOf(active) : -1;
  return () => {
    if (inside) focusElement(elements()[Math.max(0, index)]);
  };
}

/** True for a click that opens a link in the same tab. */
export function followsLink(event: MouseEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
  const link = eventElement(event)?.closest<HTMLAnchorElement>("a[href]");
  return Boolean(link) && link?.target !== "_blank";
}
