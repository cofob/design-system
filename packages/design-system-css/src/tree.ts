import {
  addListener,
  createAttributeStore,
  createCleanup,
  eventElement,
  isRtl,
  ownerDocument,
  queryAll,
  rootOf,
} from "./internal/dom.js";
import {
  clickRow,
  createRowsMemory,
  eventRowElement,
  findRowElement,
  getRowTabStop,
  handleRowKey,
  moveToRow,
  trackRowFocus,
  updateRows,
  type RowModel,
  type RowsContext,
  type RowsMemory,
} from "./internal/rows.js";
import type { Controller, TreeItemModel, TreeMove, TreePlace } from "./types.js";

interface TreeNode<Item> {
  id: string;
  children?: readonly Item[] | undefined;
}

/** A visible row of a tree. */
export interface TreeRow extends RowModel {
  /** ID of the item above it. */
  parent: string | null;
  disabled: boolean;
  href: string | undefined;
  /** Whether the children are visible. `undefined` for an item without children. */
  expanded: boolean | undefined;
}

/** What the shared behavior of Tree reads and changes. Each adapter keeps the state itself. */
export interface TreeContext extends RowsContext<TreeRow> {
  items: readonly TreeItemModel[];
  expanded: ReadonlySet<string>;
  /** ID of the item whose name is edited. */
  renaming: string | null;
  /** The move that would happen if the pointer dropped the items now. */
  drop: TreeMove | null;
  setExpanded(expanded: string[]): void;
  /** Whether the focus is in the tree. Then Tab reaches the buttons of the row. */
  setInside(inside: boolean): void;
  setRenaming(id: string | null): void;
  setDrop(move: TreeMove | null): void;
  onRename?: ((id: string, label: string) => void) | undefined;
  onMove?: ((move: TreeMove) => void) | undefined;
  canMove?: ((move: TreeMove) => boolean) | undefined;
  onItemContextMenu?: ((id: string) => void) | undefined;
}

/** What the shared behavior of Tree keeps between two events. */
export interface TreeMemory extends RowsMemory {
  dragged: readonly string[] | null;
  /** The closed row below the pointer, and since when. */
  hovered: string | null;
  hoveredAt: number;
  renaming: string | null;
}

/** Creates the memory of one tree. */
export function createTreeMemory(): TreeMemory {
  return { ...createRowsMemory(), dragged: null, hovered: null, hoveredAt: 0, renaming: null };
}

/** Whether the tree has links. Then the current page takes the place of the selection. */
export function hasTreeLinks(items: readonly TreeItemModel[]): boolean {
  return items.some(({ href, children }) => href !== undefined || hasTreeLinks(children ?? []));
}

/** The visible rows of a tree from top to bottom. */
export function getTreeRows(items: readonly TreeItemModel[], expanded: ReadonlySet<string>): TreeRow[] {
  const rows: TreeRow[] = [];
  const links = hasTreeLinks(items);
  const add = (siblings: readonly TreeItemModel[], parent: string | null) => {
    for (const { id, label, disabled = false, href, children } of siblings) {
      const open = children?.length ? expanded.has(id) : undefined;
      rows.push({ id, label, disabled, href, parent, selectable: !links && !disabled, expanded: open });
      if (open) add(children!, id);
    }
  };
  add(items, null);
  return rows;
}

/** The items from the root to the item with the ID, or an empty list. */
function findPath(items: readonly TreeItemModel[], id: string): TreeItemModel[] {
  for (const item of items) {
    if (item.id === id) return [item];
    const path = findPath(item.children ?? [], id);
    if (path.length > 0) return [item, ...path];
  }
  return [];
}

/** Adds the parents of the items to the open ones, so that the items are visible. */
export function expandTreeParents(
  items: readonly TreeItemModel[],
  ids: readonly string[],
  expanded: readonly string[],
): readonly string[] {
  const parents = ids.flatMap((id) => findPath(items, id).slice(0, -1)).map(({ id }) => id);
  const added = [...new Set(parents)].filter((id) => !expanded.includes(id));
  return added.length > 0 ? [...expanded, ...added] : expanded;
}

/**
 * Returns the items after a move. Use it in `onMove` if the items are nested objects. The items stay as they are if
 * the target is one of the moved items or below it.
 */
export function moveTreeItems<Item extends TreeNode<Item>>(items: readonly Item[], move: TreeMove): Item[] {
  const moved: Item[] = [];
  const take = (siblings: readonly Item[]): Item[] =>
    siblings.flatMap((item) => {
      if (move.ids.includes(item.id)) {
        moved.push(item);
        return [];
      }
      return [item.children ? { ...item, children: take(item.children) } : item];
    });
  let placed = false;
  const put = (siblings: readonly Item[]): Item[] =>
    siblings.flatMap((item) => {
      if (item.id !== move.target) return [item.children ? { ...item, children: put(item.children) } : item];
      placed = true;
      if (move.place === "inside") return [{ ...item, children: [...(item.children ?? []), ...moved] }];
      return move.place === "before" ? [...moved, item] : [item, ...moved];
    });
  const next = put(take(items));
  return placed ? next : [...items];
}

/** A move by one step: up, down, into the item before, or out of the parent. */
export type TreeDirection = "up" | "down" | "in" | "out";

/**
 * Finds the move of items by one step, for buttons or a menu next to the drag. Returns null at the end of the way.
 * The step starts at the last ID.
 */
export function findTreeMove(
  items: readonly TreeItemModel[],
  ids: readonly string[],
  direction: TreeDirection,
): TreeMove | null {
  const path = findPath(items, ids.at(-1) ?? "");
  const item = path.at(-1);
  if (!item) return null;
  const parent = path.at(-2);
  const siblings = parent?.children ?? items;
  const index = siblings.indexOf(item);
  const others = (part: readonly TreeItemModel[]) => part.filter(({ id }) => !ids.includes(id));
  const previous = others(siblings.slice(0, index)).at(-1)?.id;
  const [target, place]: [string | undefined, TreePlace] =
    direction === "up"
      ? [previous, "before"]
      : direction === "down"
        ? [others(siblings.slice(index + 1))[0]?.id, "after"]
        : direction === "in"
          ? [previous, "inside"]
          : [parent?.id, "after"];
  return target === undefined ? null : { ids: collectIds(items, ids), target, place };
}

/** The IDs in the order of the tree, without the items below another one of them. */
function collectIds(items: readonly TreeItemModel[], ids: readonly string[]): string[] {
  return items.flatMap(({ id, children }) => (ids.includes(id) ? [id] : collectIds(children ?? [], ids)));
}

/** The items that move with a row: the selection if the row is a part of it, in the order of the tree. */
function movedIds(context: TreeContext, id: string): string[] {
  return collectIds(context.items, context.value.includes(id) ? context.value : [id]);
}

function isAllowed(context: TreeContext, move: TreeMove): boolean {
  const path = findPath(context.items, move.target);
  if (move.ids.length === 0 || path.length === 0 || path.some(({ id }) => move.ids.includes(id)))
    return false;
  if (move.place === "inside" && path.at(-1)!.disabled) return false;
  return context.canMove?.(move) ?? true;
}

function moveItems(context: TreeContext, memory: TreeMemory, move: TreeMove): void {
  // The page puts the rows in a new place, and they lose the focus.
  memory.refocus = focusedId(context);
  context.onMove?.(move);
  // The moved items stay visible.
  if (move.place === "inside" && !context.expanded.has(move.target))
    context.setExpanded([...context.expanded, move.target]);
}

/** The first allowed place at the height of the pointer. */
function findDrop(context: TreeContext, memory: TreeMemory, event: DragEvent): TreeMove | null {
  const element = eventRowElement(context.root, event);
  const row = context.rows.find(({ id }) => id === element?.dataset.value);
  if (!memory.dragged || !element || !row) return null;
  const box = element.getBoundingClientRect();
  const share = (event.clientY - box.top) / box.height;
  // Below an open item is its first child and not the next item.
  const last: TreePlace = row.expanded ? "inside" : "after";
  const nearest: TreePlace = share < 0.5 ? "before" : last;
  const places: TreePlace[] = share < 0.3 || share > 0.7 ? [nearest, "inside"] : ["inside", nearest];
  for (const place of places) {
    const move = { ids: memory.dragged, target: row.id, place };
    if (isAllowed(context, move)) return move;
  }
  return null;
}

function handleDrag(context: TreeContext, memory: TreeMemory, event: DragEvent): void {
  if (event.type === "dragstart") {
    const id = eventRowElement(context.root, event)?.dataset.value;
    const row = context.rows.find((candidate) => candidate.id === id);
    if (!context.onMove || !row) return;
    if (row.disabled || context.renaming !== null) {
      event.preventDefault();
      return;
    }
    memory.dragged = movedIds(context, row.id);
    if (!context.value.includes(row.id) && row.selectable) context.setValue([row.id]);
    // Firefox starts only with data. The type keeps the ID out of text fields.
    event.dataTransfer?.setData("application/x-cf-tree", row.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    return;
  }
  if (!memory.dragged) return;
  const next = event.relatedTarget as Node | null;
  if (event.type === "dragleave" && next && context.root.contains(next)) return;
  const drop = event.type === "dragover" || event.type === "drop" ? findDrop(context, memory, event) : null;
  if (drop) event.preventDefault();
  if (event.type === "dragover") {
    if (drop && event.dataTransfer) event.dataTransfer.dropEffect = "move";
    const id = drop?.place === "inside" ? drop.target : null;
    if (id !== memory.hovered) {
      memory.hovered = id;
      memory.hoveredAt = event.timeStamp;
    } else if (
      id !== null &&
      event.timeStamp - memory.hoveredAt > 700 &&
      context.rows.some((row) => row.id === id && row.expanded === false)
    )
      context.setExpanded([...context.expanded, id]);
  } else {
    memory.hovered = null;
    if (event.type !== "dragleave") memory.dragged = null;
  }
  const shown = event.type === "dragover" ? drop : null;
  if (shown?.target !== context.drop?.target || shown?.place !== context.drop?.place) context.setDrop(shown);
  if (event.type === "drop" && drop) moveItems(context, memory, drop);
}

/** Alt and an arrow key move the items up, down, into the item before them, or out of their parent. */
function moveWithKey(context: TreeContext, memory: TreeMemory, event: KeyboardEvent, row: TreeRow): boolean {
  const { key } = event;
  if (!/^Arrow/.test(key) || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  event.preventDefault();
  if (row.disabled) return true;
  const inward = (key === "ArrowRight") !== isRtl(context.root);
  const move = findTreeMove(
    context.items,
    [...movedIds(context, row.id).filter((id) => id !== row.id), row.id],
    key === "ArrowUp" ? "up" : key === "ArrowDown" ? "down" : inward ? "in" : "out",
  );
  if (move && isAllowed(context, move)) moveItems(context, memory, move);
  return true;
}

function toggleRow(context: TreeContext, row: TreeRow): void {
  if (row.expanded === undefined) return;
  const { expanded } = context;
  if (!row.expanded) {
    context.setExpanded([...expanded, row.id]);
    return;
  }
  // The focus must not stay in a row that disappears.
  const active = focusedId(context);
  if (active !== null && findPath(context.items, active).some(({ id }) => id === row.id)) {
    context.setFocused(row.id);
    findRowElement(context.root, row.id)?.focus();
  }
  context.setExpanded([...expanded].filter((id) => id !== row.id));
}

/** ID of the row that has the focus. */
function focusedId({ root }: TreeContext): string | null {
  const active = rootOf(root).activeElement;
  if (!active || !root.contains(active)) return null;
  return active.closest<HTMLElement>(".cf-tree__row")?.dataset.value ?? null;
}

/** The default action of an item: follow the link, report it, or open and close it. */
function openRow(context: TreeContext, row: TreeRow, event: KeyboardEvent | MouseEvent): void {
  if (row.disabled) return;
  if (row.href !== undefined) {
    const { ctrlKey, metaKey, shiftKey } = event;
    findRowElement(context.root, row.id)
      ?.querySelector("a[href]")
      ?.dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }),
      );
  } else if (context.onOpen) context.onOpen(row.id);
  else toggleRow(context, row);
}

function handleClick(context: TreeContext, memory: TreeMemory, event: MouseEvent, row: TreeRow): void {
  const target = eventElement(event)!;
  if (target.closest(".cf-tree__toggle")) {
    event.preventDefault();
    if (event.type === "click") toggleRow(context, row);
    return;
  }
  const control = target.closest("a, button, input");
  if (control && !control.matches("a.cf-tree__label")) return;
  if (event.type === "dblclick") {
    if (!row.selectable) return;
    if (context.onRename) context.setRenaming(row.id);
    else openRow(context, row, event);
    return;
  }
  context.setFocused(row.id);
  findRowElement(context.root, row.id)?.focus();
  if (row.disabled) event.preventDefault();
  else if (row.selectable) clickRow(context, memory, event, row.id);
  else if (row.href !== undefined) {
    // The other clicks open a new tab or window.
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !context.value.includes(row.id))
      context.setValue([row.id]);
  } else toggleRow(context, row);
}

function handleKey(context: TreeContext, memory: TreeMemory, event: KeyboardEvent, row: TreeRow): void {
  const { rows } = context;
  const { key } = event;
  if (event.altKey) {
    if (context.onMove) moveWithKey(context, memory, event, row);
    return;
  }
  if (key !== "*" && handleRowKey(context, memory, event, row.id)) return;
  const rtl = isRtl(context.root);
  const index = rows.indexOf(row);
  if (key === (rtl ? "ArrowLeft" : "ArrowRight")) {
    if (row.expanded === false) toggleRow(context, row);
    else if (row.expanded) moveToRow(context, memory, event, rows[index + 1]);
  } else if (key === (rtl ? "ArrowRight" : "ArrowLeft")) {
    if (row.expanded) toggleRow(context, row);
    else
      moveToRow(
        context,
        memory,
        event,
        rows.find(({ id }) => id === row.parent),
      );
  } else if (key === "Enter" && !event.isComposing) openRow(context, row, event);
  else if (key === "F2" && context.onRename && !row.disabled) context.setRenaming(row.id);
  else if (key === "*") {
    const closed = rows.filter(({ parent, expanded }) => parent === row.parent && expanded === false);
    if (closed.length > 0) context.setExpanded([...context.expanded, ...closed.map(({ id }) => id)]);
  } else return;
  event.preventDefault();
}

function handleRenameKey(context: TreeContext, event: KeyboardEvent, row: TreeRow): void {
  if (event.isComposing || (event.key !== "Enter" && event.key !== "Escape")) return;
  event.preventDefault();
  // The input reports its text when it loses the focus.
  if (event.key === "Escape") (event.target as HTMLInputElement).value = row.label;
  findRowElement(context.root, row.id)?.focus();
}

/** Handles an event of a tree. The adapters call it for the events in `treeEvents`. */
export function handleTreeEvent(context: TreeContext, memory: TreeMemory, event: Event): void {
  if (event.type.startsWith("dr")) {
    handleDrag(context, memory, event as DragEvent);
    return;
  }
  const { root, rows } = context;
  const element = eventRowElement(root, event);
  const row = rows.find(({ id }) => id === element?.dataset.value);
  const input = eventElement(event)?.closest<HTMLInputElement>(".cf-tree__input");
  if (event.type === "focusin" || event.type === "focusout") {
    context.setInside(trackRowFocus(context, memory, event as FocusEvent));
    // The input keeps the focus while another window is active.
    if (event.type === "focusin" || !input || !row || rootOf(root).activeElement === input) return;
    if (context.renaming === null) return;
    context.setRenaming(null);
    const label = input.value.trim();
    if (label && label !== row.label) context.onRename?.(row.id, label);
    return;
  }
  if (!row) return;
  if (input) {
    if (event.type === "keydown") handleRenameKey(context, event as KeyboardEvent, row);
  } else if (event.type === "keydown") {
    if (eventElement(event)?.matches(".cf-tree__row, a.cf-tree__label"))
      handleKey(context, memory, event as KeyboardEvent, row);
  } else if (event.type === "contextmenu") {
    context.setFocused(row.id);
    if (row.selectable && !context.value.includes(row.id)) {
      memory.anchor = row.id;
      context.setValue([row.id]);
    }
    context.onItemContextMenu?.(row.id);
  } else handleClick(context, memory, event as MouseEvent, row);
}

/** The events that `handleTreeEvent` handles. */
export const treeEvents = [
  "click",
  "dblclick",
  "keydown",
  "contextmenu",
  "focusin",
  "focusout",
  "dragstart",
  "dragover",
  "dragleave",
  "dragend",
  "drop",
] as const;

/**
 * Call it after each change of a tree. It returns the focus after its row was removed or moved, shows a row that was
 * selected from outside, and puts the focus in the input of a new name.
 */
export function updateTree(context: TreeContext, memory: TreeMemory): void {
  if (context.renaming !== memory.renaming) {
    memory.renaming = context.renaming;
    const input = context.root.querySelector<HTMLInputElement>(".cf-tree__input");
    input?.focus();
    input?.select();
  }
  updateRows(context, memory, (id, first) => {
    if (first) return;
    const expanded = [...context.expanded];
    const next = expandTreeParents(context.items, [id], expanded);
    if (next !== expanded) context.setExpanded([...next]);
  });
}

/** Options of `createTreeController`. */
export interface TreeControllerOptions {
  /** Lets the user select several items. `data-multiple="true"` does the same. */
  multiple?: boolean;
  /** Set to false to keep the letter keys for shortcuts of the page. */
  typeahead?: boolean;
  onValueChange?: (value: string[]) => void;
  onExpandedChange?: (expanded: string[]) => void;
  /** Runs after Enter or a double click. Without it, both open and close the item. */
  onOpen?: (id: string) => void;
  /** Lets the user change the names with F2 or a double click. The controller changes the text. */
  onRename?: (id: string, label: string) => void;
  /** Lets the user move items with the pointer or the keyboard. The controller moves the elements. */
  onMove?: (move: TreeMove) => void;
  /** Returns false for a place that is not allowed. */
  canMove?: (move: TreeMove) => boolean;
  /** Runs after a right click or the menu key. The item is selected already. */
  onItemContextMenu?: (id: string, event: MouseEvent) => void;
}

/** Reads and changes a tree. A change with it does not call the callbacks. */
export interface TreeController extends Controller {
  getValue(): readonly string[];
  setValue(value: readonly string[]): void;
  getExpanded(): readonly string[];
  setExpanded(expanded: readonly string[]): void;
  /** Shows the input for a new name. */
  rename(id: string): void;
  /** Moves the selected items by one step and calls `onMove`. */
  move(direction: TreeDirection): void;
}

interface TreeElements {
  item: HTMLElement;
  row: HTMLElement;
  label: HTMLElement;
}

/**
 * Makes a tree of nested lists with `.cf-tree__row` elements. Without it, the lists show all items.
 * It adds the roles, the buttons that open and close the items, the keyboard, and the selection.
 */
export function createTreeController(root: HTMLElement, options: TreeControllerOptions = {}): TreeController {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const document = ownerDocument(root);
  const memory = createTreeMemory();
  const multiple = options.multiple ?? root.dataset.multiple === "true";
  const elements = new Map<string, TreeElements>();
  const toggles = new Map<HTMLElement, HTMLElement>();
  const input = document.createElement("input");
  input.className = "cf-tree__input";
  input.setAttribute("aria-label", root.dataset.renameLabel ?? "New name");

  let focused: string | null = null;
  let inside = false;
  let renaming: string | null = null;
  let drop: TreeMove | null = null;
  /** The markup does not show the state yet. */
  let changed = false;
  /** A key can move the focus, and the focus sends events during the first one. */
  let depth = 0;

  const groupOf = (item: Element) => item.querySelector<HTMLElement>(":scope > .cf-tree__group");
  const readItems = (list: Element): TreeItemModel[] =>
    queryAll<HTMLElement>(list, ":scope > .cf-tree__item").flatMap((item) => {
      const row = item.querySelector<HTMLElement>(":scope > .cf-tree__row");
      const label = row?.querySelector<HTMLElement>(".cf-tree__label");
      if (!row || !label) return [];
      const text = label.textContent.trim();
      const href = label.getAttribute("href") ?? undefined;
      const id = row.dataset.value ?? href ?? text;
      attributes.set(row, "data-value", id);
      elements.set(id, { item, row, label });
      const group = groupOf(item);
      return [
        {
          id,
          label: text,
          children: group ? readItems(group) : [],
          disabled: row.dataset.disabled === "true",
          ...(href === undefined ? {} : { href }),
        },
      ];
    });
  const read = () => {
    elements.clear();
    return readItems(root);
  };

  let items = read();
  const having = (test: (parts: TreeElements) => boolean) =>
    [...elements].filter(([, parts]) => test(parts)).map(([id]) => id);
  let value = having(
    ({ row, label }) => row.dataset.selected === "true" || label.hasAttribute("aria-current"),
  );
  let expanded: readonly string[] = expandTreeParents(
    items,
    value,
    having(({ row }) => row.dataset.expanded === "true"),
  );

  const renderList = (
    siblings: readonly TreeItemModel[],
    level: number,
    stop: string | undefined,
    links: boolean,
  ) => {
    siblings.forEach(({ id, children = [], disabled, href }, index) => {
      const { item, row, label } = elements.get(id)!;
      const selected = value.includes(id);
      const open = children.length > 0 ? expanded.includes(id) : null;
      const buttons = queryAll<HTMLElement>(row, ".cf-tree__actions button");
      const set = (name: string, next: string | number | boolean | null) =>
        attributes.set(row, name, next === null ? null : String(next));
      attributes.set(item, "role", "none");
      set("role", "treeitem");
      set("aria-level", level);
      set("aria-posinset", index + 1);
      set("aria-setsize", siblings.length);
      set("aria-expanded", open);
      set("aria-selected", links ? null : selected);
      set("aria-current", href !== undefined && selected ? "page" : null);
      set("aria-disabled", disabled ? true : null);
      set("tabindex", id === stop ? 0 : -1);
      set("draggable", options.onMove && !disabled && renaming !== id ? true : null);
      set("data-drop", drop?.target === id ? drop.place : null);
      // The buttons are not a part of the name.
      set("aria-label", buttons.length > 0 || renaming === id ? label.textContent.trim() : null);
      for (const button of buttons)
        attributes.set(button, "tabindex", inside && id === stop && renaming !== id ? "0" : "-1");
      if (href !== undefined) {
        attributes.set(label, "tabindex", "-1");
        attributes.set(label, "aria-current", null);
      }
      if (open !== null && !toggles.has(row)) {
        const toggle = document.createElement("span");
        toggle.className = "cf-tree__toggle";
        toggle.setAttribute("aria-hidden", "true");
        row.prepend(toggle);
        toggles.set(row, toggle);
      } else if (open === null) {
        toggles.get(row)?.remove();
        toggles.delete(row);
      }
      const group = groupOf(item);
      if (group) attributes.set(group, "role", "group");
      renderList(children, level + 1, stop, links);
    });
  };
  const render = () => {
    const rows = getTreeRows(items, new Set(expanded));
    const shown = renaming === null ? undefined : elements.get(renaming);
    if (shown && !shown.row.contains(input)) {
      input.value = shown.label.textContent.trim();
      shown.label.hidden = true;
      shown.label.after(input);
    } else if (!shown && input.isConnected) {
      input.previousElementSibling?.removeAttribute("hidden");
      input.remove();
    }
    renderList(items, 1, getRowTabStop(rows, focused, value)?.id, hasTreeLinks(items));
    observer.takeRecords();
  };

  const place = ({ ids, target, place: position }: TreeMove) => {
    const { item } = elements.get(target)!;
    const moved = ids.flatMap((id) => elements.get(id)?.item ?? []);
    if (position === "before") item.before(...moved);
    else if (position === "after") item.after(...moved);
    else {
      let group = groupOf(item);
      if (!group) {
        group = document.createElement("ul");
        group.className = "cf-tree__group";
        item.append(group);
      }
      group.append(...moved);
    }
    items = read();
  };

  const context = (event?: Event): TreeContext => ({
    root,
    items,
    rows: getTreeRows(items, new Set(expanded)),
    value,
    multiple,
    typeahead: options.typeahead ?? true,
    expanded: new Set(expanded),
    renaming,
    drop,
    setValue(next) {
      value = next;
      changed = true;
      options.onValueChange?.([...next]);
    },
    setExpanded(next) {
      expanded = next;
      changed = true;
      options.onExpandedChange?.([...next]);
    },
    setFocused(id) {
      changed ||= id !== focused;
      focused = id;
    },
    setInside(next) {
      changed ||= next !== inside;
      inside = next;
    },
    setRenaming(id) {
      changed ||= id !== renaming;
      renaming = id;
    },
    setDrop(next) {
      drop = next;
      changed = true;
    },
    canMove: options.canMove,
    onOpen: options.onOpen,
    onRename: options.onRename
      ? (id, label) => {
          elements.get(id)!.label.textContent = label;
          items = read();
          changed = true;
          options.onRename!(id, label);
        }
      : undefined,
    onMove: options.onMove
      ? (move) => {
          place(move);
          changed = true;
          options.onMove!(move);
        }
      : undefined,
    onItemContextMenu: (id) => options.onItemContextMenu?.(id, event as MouseEvent),
  });
  /** Shows the new state. An update can change it again. */
  const update = () => {
    render();
    changed = false;
    updateTree(context(), memory);
    if (changed) render();
    changed = false;
  };

  const observer = new MutationObserver(() => {
    items = read();
    if (renaming !== null && !elements.has(renaming)) renaming = null;
    update();
  });
  observer.observe(root, { childList: true, subtree: true });
  cleanup.add(() => observer.disconnect());
  attributes.set(root, "role", "tree");
  if (multiple) attributes.set(root, "aria-multiselectable", "true");
  for (const type of treeEvents) {
    cleanup.add(
      addListener(root, type, (event) => {
        if (event.defaultPrevented) return;
        depth += 1;
        try {
          handleTreeEvent(context(event), memory, event);
        } finally {
          depth -= 1;
        }
        if (changed && depth === 0) update();
      }),
    );
  }
  update();

  return {
    getValue: () => [...value],
    setValue(next) {
      value = [...(multiple ? next : next.slice(0, 1))];
      update();
    },
    getExpanded: () => [...expanded],
    setExpanded(next) {
      expanded = [...next];
      update();
    },
    rename(id) {
      if (!elements.has(id)) return;
      renaming = id;
      update();
    },
    move(direction) {
      const next = findTreeMove(items, value, direction);
      if (!options.onMove || !next || !isAllowed(context(), next)) return;
      moveItems(context(), memory, next);
      // The focus stays at the button.
      memory.refocus = null;
      update();
    },
    destroy() {
      cleanup.destroy();
      renaming = null;
      if (input.isConnected) {
        input.previousElementSibling?.removeAttribute("hidden");
        input.remove();
      }
      for (const toggle of toggles.values()) toggle.remove();
      attributes.restore();
    },
  };
}
