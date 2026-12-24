import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  eventElement,
  isRtl,
  ownerDocument,
  queryAll,
  rootOf,
} from "./internal/dom.js";
import { createStatus, readLabels } from "./internal/chips.js";
import { createMenuController, type MenuController } from "./menu.js";
import type { BoardColumnModel, BoardItemModel, BoardLabels, BoardMove, Controller } from "./types.js";

/** The texts of a board in English. */
export const boardLabels: BoardLabels = {
  move: (label) => `Move ${label}`,
  up: "Up",
  down: "Down",
  to: (column) => `To ${column}`,
  moved: (label, column, position, count) => `${label}: ${column}, ${position} of ${count}`,
};

/** The keys that move a card, for `aria-keyshortcuts` of its button. */
export const boardKeyShortcuts = "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight";

/** A card that a person drags, and the place where it would go. */
export interface BoardDrag {
  id: string;
  /** `null` outside the board, and for the place that the card has already. */
  move: BoardMove | null;
  /** The card at that place, and the side of it. `null` for an empty column. */
  edge: { id: string; side: "top" | "bottom" | "start" | "end" } | null;
}

/** What the shared behavior of Board reads and changes. Each adapter keeps the state itself. */
export interface BoardContext {
  root: HTMLElement;
  columns: readonly BoardColumnModel[];
  labels: BoardLabels;
  drag: BoardDrag | null;
  setDrag(drag: BoardDrag | null): void;
  onMove(move: BoardMove): void;
  /** Writes to the live region. */
  say(text: string): void;
}

/** What the shared behavior of Board keeps between two events. */
export interface BoardMemory {
  /** The card that was moved, until the columns show it at its new place. */
  moved: { id: string; place: string; focus: number } | null;
  menu: { id: string; controller: MenuController } | null;
}

/** Creates the memory of one board. */
export function createBoardMemory(): BoardMemory {
  return { moved: null, menu: null };
}

/** Returns the columns after a move. Use it in `onMove`. */
export function moveBoardItems<
  Item extends { id: string },
  Column extends { id: string; items: readonly Item[] },
>(columns: readonly Column[], move: BoardMove): Column[] {
  const moved = columns.flatMap(({ items }) => items).find(({ id }) => id === move.id);
  if (!moved || move.before === move.id || !columns.some(({ id }) => id === move.column)) return [...columns];
  return columns.map((column) => {
    const items = column.items.filter(({ id }) => id !== move.id);
    if (column.id !== move.column)
      return items.length === column.items.length ? column : { ...column, items };
    const index = items.findIndex(({ id }) => id === move.before);
    items.splice(index < 0 ? items.length : index, 0, moved);
    return { ...column, items };
  });
}

const focusable = "a[href], button, input, select, textarea, summary, [tabindex]";
const moveButton = ".cf-board__move";
const cardOf = (element: Element | null | undefined) =>
  element?.closest<HTMLElement>(".cf-board__card") ?? null;
const findCard = (root: HTMLElement, id: string) =>
  queryAll<HTMLElement>(root, ".cf-board__card").find((card) => card.dataset.value === id) ?? null;

function findPlace({ columns }: BoardContext, id: string) {
  const column = columns.findIndex(({ items }) => items.some((item) => item.id === id));
  if (column < 0) return null;
  const { items } = columns[column]!;
  const index = items.findIndex((item) => item.id === id);
  return { column, index, items, item: items[index]!, key: `${column} ${index}` };
}

type Direction = "up" | "down" | "previous" | "next";

/** The move of a card by one place, or to the start of a column. */
function findMove(context: BoardContext, id: string, target: Direction | { column: string }) {
  const place = findPlace(context, id);
  if (!place) return null;
  const { index, items } = place;
  if (target === "up" || target === "down") {
    if (!items[target === "up" ? index - 1 : index + 1]) return null;
    const before = items[target === "up" ? index - 1 : index + 2]?.id ?? null;
    return { id, column: context.columns[place.column]!.id, before };
  }
  const column =
    typeof target === "object"
      ? context.columns.find((candidate) => candidate.id === target.column)
      : context.columns[place.column + (target === "next" ? 1 : -1)];
  return column ? { id, column: column.id, before: column.items[0]?.id ?? null } : null;
}

function move(context: BoardContext, memory: BoardMemory, next: BoardMove | null): void {
  const place = next && findPlace(context, next.id);
  if (!place) return;
  const card = findCard(context.root, next.id);
  const active = rootOf(context.root).activeElement;
  const inMenu = active?.closest(".cf-board__menu") != null;
  // The card can be a new element in the other column. The same control in it gets the focus.
  const controls = card ? queryAll(card, focusable) : [];
  const focus = controls.findIndex((control) => (inMenu ? control.matches(moveButton) : control === active));
  memory.moved = { id: next.id, place: place.key, focus };
  context.onMove(next);
}

function createItem(document: Document, target: string, label: string, shortcut?: string) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = "cf-menu__item";
  item.setAttribute("role", "menuitem");
  item.dataset.target = target;
  const text = document.createElement("span");
  text.className = "cf-menu__label";
  text.textContent = label;
  item.append(text);
  if (shortcut) {
    const hint = document.createElement("kbd");
    hint.className = "cf-menu__shortcut";
    hint.textContent = shortcut;
    // The button of the card has `aria-keyshortcuts`.
    hint.setAttribute("aria-hidden", "true");
    item.append(hint);
  }
  return item;
}

/** One menu serves all cards. It exists only while it is open. */
function openMenu(context: BoardContext, memory: BoardMemory, button: HTMLElement, id: string): void {
  const { root, columns, labels } = context;
  const host = root.querySelector<HTMLElement>(":scope > .cf-board__menu");
  const place = findPlace(context, id);
  if (memory.menu || !host || !place) return;
  const document = ownerDocument(root);
  const menu = document.createElement("div");
  menu.className = "cf-menu";
  menu.id = createId("cf-board-menu");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", labels.move(place.item.label));
  menu.setAttribute("popover", "");
  if (place.index > 0) menu.append(createItem(document, "up", labels.up, "Alt+↑"));
  if (place.index < place.items.length - 1) menu.append(createItem(document, "down", labels.down, "Alt+↓"));
  columns.forEach((column, index) => {
    if (index !== place.column)
      menu.append(createItem(document, `column:${column.id}`, labels.to(column.label)));
  });
  if (!menu.firstChild) return;
  host.replaceChildren(menu);
  const controller = createMenuController(menu, {
    trigger: button,
    onOpenChange(open) {
      // The menu still returns the focus, and the click that closed it can still come to the button.
      if (!open) setTimeout(() => closeMenu(memory, controller));
    },
  });
  memory.menu = { id, controller };
  controller.open("first");
}

function closeMenu(memory: BoardMemory, controller = memory.menu?.controller): void {
  if (!controller || memory.menu?.controller !== controller) return;
  memory.menu = null;
  controller.destroy();
}

/** The place at the pointer. A wide column has several cards in a row. */
function findDrop(context: BoardContext, id: string, event: DragEvent): BoardDrag {
  const element = eventElement(event)?.closest<HTMLElement>(".cf-board__column");
  const index = queryAll(context.root, ".cf-board__column").findIndex((column) => column === element);
  const column = context.columns[index];
  const own = findPlace(context, id);
  if (!element || !column || !own) return { id, move: null, edge: null };
  const cards = queryAll<HTMLElement>(element, ".cf-board__card").map((card) => ({
    id: card.dataset.value!,
    box: card.getBoundingClientRect(),
  }));
  const rtl = isRtl(context.root);
  const { clientX: x, clientY: y } = event;
  let before = cards.length;
  let inline = false;
  for (const [position, { box }] of cards.entries()) {
    if (y > box.bottom) continue;
    const shared = cards.some(
      (other) => other.box !== box && other.box.top < box.bottom && other.box.bottom > box.top,
    );
    const center = box.left + box.width / 2;
    if (y < box.top || (shared ? (rtl ? x > center : x < center) : y < box.top + box.height / 2)) {
      before = position;
      inline = shared;
      break;
    }
    // Behind the last card of its row.
    const next = cards[position + 1];
    if (shared && (!next || next.box.top >= box.bottom)) {
      before = position + 1;
      inline = true;
      break;
    }
  }
  const same = index === own.column;
  if (same && (before === own.index || before === own.index + 1)) return { id, move: null, edge: null };
  const nextCard = cards[before];
  // At the end of a row, the line belongs to the card before it.
  const last = !nextCard || (inline && before > 0 && nextCard.box.top >= cards[before - 1]!.box.bottom);
  const edgeCard = last ? cards[before - 1] : nextCard;
  return {
    id,
    move: { id, column: column.id, before: nextCard?.id ?? null },
    edge: edgeCard
      ? { id: edgeCard.id, side: last ? (inline ? "end" : "bottom") : inline ? "start" : "top" }
      : null,
  };
}

function handleDrag(context: BoardContext, memory: BoardMemory, event: DragEvent): void {
  const { drag, root } = context;
  if (event.type === "dragstart") {
    // Selected text has no element as its target.
    const card = cardOf(eventElement(event));
    if (!card?.draggable || !root.contains(card)) return;
    const { dataTransfer } = event;
    if (dataTransfer) {
      const box = card.getBoundingClientRect();
      // Firefox starts only with data. The type keeps the ID out of text fields.
      dataTransfer.setData("application/x-cf-board", card.dataset.value!);
      dataTransfer.effectAllowed = "move";
      // A link in the card would show only itself.
      dataTransfer.setDragImage?.(card, event.clientX - box.left, event.clientY - box.top);
    }
    context.setDrag({ id: card.dataset.value!, move: null, edge: null });
    return;
  }
  if (!drag) return;
  if (event.type === "dragend") context.setDrag(null);
  else if (event.type === "dragleave") {
    if (!root.contains(event.relatedTarget as Node | null))
      context.setDrag({ ...drag, move: null, edge: null });
  } else {
    const next = findDrop(context, drag.id, event);
    if (eventElement(event)?.closest(".cf-board__column")) event.preventDefault();
    if (event.type === "drop") {
      context.setDrag(null);
      move(context, memory, next.move);
    } else {
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      if (
        next.move?.column !== drag.move?.column ||
        next.edge?.id !== drag.edge?.id ||
        next.edge?.side !== drag.edge?.side
      )
        context.setDrag(next);
    }
  }
}

/** Handles an event of a board. The adapters call it for the events in `boardEvents`. */
export function handleBoardEvent(context: BoardContext, memory: BoardMemory, event: Event): void {
  if (event.type.startsWith("dr")) {
    handleDrag(context, memory, event as DragEvent);
    return;
  }
  const target = eventElement(event);
  const id = cardOf(target)?.dataset.value;
  if (event.type === "click") {
    const item = target?.closest<HTMLElement>(".cf-board__menu [data-target]");
    const button = target?.closest<HTMLElement>(moveButton);
    if (item && memory.menu) {
      const name = item.dataset.target!;
      const to = name.startsWith("column:") ? { column: name.slice(7) } : (name as Direction);
      move(context, memory, findMove(context, memory.menu.id, to));
    } else if (button && id !== undefined) openMenu(context, memory, button, id);
    return;
  }
  const { key, altKey, ctrlKey, metaKey, shiftKey } = event as KeyboardEvent;
  if (id === undefined || !altKey || ctrlKey || metaKey || shiftKey || !key.startsWith("Arrow")) return;
  if (target!.closest("input, select, textarea, [contenteditable='true']")) return;
  event.preventDefault();
  const forward = (key === "ArrowRight") !== isRtl(context.root);
  const direction = key === "ArrowUp" ? "up" : key === "ArrowDown" ? "down" : forward ? "next" : "previous";
  move(context, memory, findMove(context, id, direction));
}

/** The events that `handleBoardEvent` handles. */
export const boardEvents = [
  "click",
  "keydown",
  "dragstart",
  "dragover",
  "dragleave",
  "dragend",
  "drop",
] as const;

/** Call it after each change of a board. It returns the focus to a moved card and announces its new place. */
export function updateBoard(context: BoardContext, memory: BoardMemory): void {
  const { moved } = memory;
  if (!moved) return;
  const place = findPlace(context, moved.id);
  if (place?.key === moved.place) return;
  memory.moved = null;
  if (!place) return;
  const { root, columns, labels } = context;
  const card = findCard(root, moved.id);
  const active = rootOf(root).activeElement;
  // The person can be in another part of the page when a slow answer comes.
  if (card && moved.focus >= 0 && (!active || active === root.ownerDocument.body || root.contains(active))) {
    queryAll<HTMLElement>(card, focusable)[moved.focus]?.focus();
    card.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
  context.say(
    labels.moved(place.item.label, columns[place.column]!.label, place.index + 1, place.items.length),
  );
}

/** Stops the menu. Call it when the board is removed. */
export function destroyBoard(memory: BoardMemory): void {
  closeMenu(memory);
}

/** Options of `createBoardController`. */
export interface BoardControllerOptions {
  /** Runs after a person moved a card. The controller has moved the element. */
  onMove?: (move: BoardMove) => void;
}

/**
 * Lets a person move the `.cf-board__card` elements of a board by dragging, with the keyboard, or with a menu that
 * it adds to each card. Without it, the board only shows the cards.
 */
export function createBoardController(root: HTMLElement, options: BoardControllerOptions = {}): Controller {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const document = ownerDocument(root);
  const memory = createBoardMemory();
  const template = readLabels(root, boardLabels);
  const labels: BoardLabels = {
    ...template,
    moved: (label, column, position, count) => {
      const text = root.dataset.movedLabel;
      if (text === undefined) return boardLabels.moved(label, column, position, count);
      const values: Record<string, string | number> = { label, column, position, count };
      return text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
    },
  };
  const status = createStatus(root, "data-cf-board-status");
  const host = document.createElement("div");
  host.className = "cf-board__menu";
  root.append(host);
  const buttons = new Map<HTMLElement, HTMLButtonElement>();
  let columns: BoardColumnModel[] = [];
  let drag: BoardDrag | null = null;

  const columnElements = () => queryAll<HTMLElement>(root, ".cf-board__column");
  const listOf = (column: HTMLElement) => column.querySelector<HTMLElement>(".cf-board__list");
  const read = () => {
    columns = columnElements().map((column) => ({
      id: column.dataset.value ?? "",
      label: column.querySelector(".cf-board__title")?.textContent.trim() ?? "",
      items: queryAll<HTMLElement>(column, ".cf-board__card").map((card): BoardItemModel => ({
        id: card.dataset.value ?? "",
        label:
          card.dataset.label ??
          (card.querySelector("a, .cf-heading") ?? card).textContent.replaceAll(/\s+/gu, " ").trim(),
      })),
    }));
  };
  const render = () => {
    columnElements().forEach((element, index) => {
      const column = columns[index]!;
      const count = element.querySelector(".cf-board__count");
      if (count && count.textContent !== String(column.items.length))
        count.textContent = String(column.items.length);
      attributes.set(element, "data-drop", drag?.move?.column === column.id && !drag.edge ? "true" : null);
      queryAll<HTMLElement>(element, ".cf-board__card").forEach((card, position) => {
        const { id, label } = column.items[position]!;
        attributes.set(card, "draggable", "true");
        attributes.set(card, "data-dragged", drag?.id === id ? "true" : null);
        attributes.set(card, "data-drop", drag?.edge?.id === id ? drag.edge.side : null);
        let button = buttons.get(card);
        if (!button) {
          button = document.createElement("button");
          button.type = "button";
          button.className = "cf-board__move";
          button.setAttribute("aria-haspopup", "menu");
          button.setAttribute("aria-keyshortcuts", boardKeyShortcuts);
          buttons.set(card, button);
          card.append(button);
        }
        button.setAttribute("aria-label", labels.move(label));
      });
    });
    for (const [card, button] of buttons) {
      if (root.contains(card)) continue;
      button.remove();
      buttons.delete(card);
    }
    observer.takeRecords();
  };
  const context = (): BoardContext => ({
    root,
    columns,
    labels,
    drag,
    setDrag(next) {
      drag = next;
      render();
    },
    onMove(next) {
      const card = findCard(root, next.id);
      const index = columns.findIndex(({ id }) => id === next.column);
      const list = columnElements()[index] && listOf(columnElements()[index]!);
      if (!card || !list) return;
      list.insertBefore(card, next.before === null ? null : findCard(root, next.before));
      read();
      render();
      options.onMove?.(next);
    },
    say: (text) => status.say(text),
  });
  const observer = new MutationObserver((records) => {
    if (records.every(({ target }) => host.contains(target))) return;
    read();
    render();
    updateBoard(context(), memory);
  });
  read();
  render();
  observer.observe(root, { childList: true, subtree: true });
  cleanup.add(() => observer.disconnect());
  for (const type of boardEvents) {
    cleanup.add(
      addListener(root, type, (event) => {
        if (event.defaultPrevented) return;
        handleBoardEvent(context(), memory, event);
        updateBoard(context(), memory);
      }),
    );
  }

  return {
    destroy() {
      cleanup.destroy();
      destroyBoard(memory);
      host.remove();
      status.destroy();
      for (const button of buttons.values()) button.remove();
      attributes.restore();
    },
  };
}
