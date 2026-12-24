import { createCommandSearch, type CommandSearch, type CommandSearchState } from "./command-search.js";
import { createDialogController, type DialogController } from "./dialog.js";
import {
  addListener,
  createAttributeStore,
  createCleanup,
  createId,
  discoverControls,
  eventElement,
  isDisabled,
  normalizeElements,
  ownerDocument,
  queryAll,
} from "./internal/dom.js";
import { formatShortcut, getAriaKeyShortcuts, isApplePlatform, matchesShortcut } from "./shortcut.js";
import type { CommandGroupModel, CommandModel, Controller } from "./types.js";

export interface CommandPaletteControllerOptions {
  triggers?: Element | Iterable<Element> | null;
  /** Global shortcut such as `mod+k`. Falls back to `data-shortcut`; null disables it. */
  shortcut?: string | null;
  initialOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs for every enabled command, just before its own click handlers and link navigation. */
  onSelect?: (value: string, element: HTMLElement) => void;
  /** Loads more groups while the user types on the first page. They are not filtered again. */
  search?: CommandSearch;
}

export interface CommandPaletteController extends DialogController {
  /** Applies a query as if the user had typed it. */
  setQuery(query: string): void;
}

interface CommandRecord {
  element: HTMLElement;
  group: HTMLElement | null;
  model: CommandModel;
  /** The nested page that shows the command, or null for the first page. */
  page: string | null;
}

const ITEM_SELECTOR = "[data-cf-command-palette-item], [role='option']";

function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

/** Matches when every word of the query occurs in the label, description, or keywords. */
export function matchesCommand(command: CommandModel, query: string): boolean {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = normalizeSearch(
    [command.label, command.description ?? "", ...(command.keywords ?? [])].join(" "),
  );
  return words.every((word) => text.includes(word));
}

function hasOtherModal(dialog: HTMLDialogElement): boolean {
  return queryAll<HTMLDialogElement>(ownerDocument(dialog), "dialog[open]").some((candidate) => {
    if (candidate === dialog) return false;
    try {
      return candidate.matches(":modal");
    } catch {
      return true;
    }
  });
}

const NON_TEXT_INPUT =
  "[type='button'], [type='checkbox'], [type='color'], [type='file'], [type='image'], [type='radio'], [type='range'], [type='reset'], [type='submit']";

/** True when the key would type a character into the focused field. */
function typesText(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey || event.key?.length !== 1) return false;
  const target = event.composedPath()[0] as HTMLElement | undefined;
  return (
    target?.isContentEditable === true ||
    target?.matches?.(`textarea, select, input:not(${NON_TEXT_INPUT})`) === true
  );
}

/**
 * Listens for a palette shortcut on the document. Keys that another handler already prevented, characters
 * typed into a field, a visible modal, and a palette inside hidden content are left alone.
 */
export function createCommandPaletteShortcut(
  dialog: HTMLDialogElement,
  shortcut: string,
  onTrigger: () => void,
): Controller {
  const document = ownerDocument(dialog);
  const platform = document.defaultView?.navigator.platform ?? "";
  const remove = addListener(document, "keydown", (event) => {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.defaultPrevented || isComposingKey(keyboardEvent) || !dialog.isConnected) return;
    if (!matchesShortcut(keyboardEvent, shortcut, platform) || typesText(keyboardEvent)) return;
    if (!dialog.open) {
      if (keyboardEvent.repeat || hasOtherModal(dialog)) return;
      if (dialog.parentElement?.checkVisibility?.() === false) return;
    }
    keyboardEvent.preventDefault();
    if (!keyboardEvent.repeat) onTrigger();
  });
  return { destroy: remove };
}

/** True while an input method owns the keyboard. Safari reports its final Enter only through keyCode. */
function isComposingKey(event: { isComposing: boolean; keyCode: number }): boolean {
  return event.isComposing || event.keyCode === 229;
}

function commandModel(element: HTMLElement): CommandModel {
  const text = (part: string) =>
    element.querySelector(`.cf-command-palette__item-${part}`)?.textContent?.trim();
  const label = element.dataset.label ?? text("label") ?? element.textContent?.trim() ?? "";
  return {
    id: element.dataset.value ?? label,
    label,
    description: text("description") ?? "",
    keywords: [element.dataset.keywords ?? ""],
  };
}

/** Builds the elements of loaded groups. Nested pages follow the group that opens them. */
function renderGroups(
  document: Document,
  groups: readonly CommandGroupModel[],
  page: string | null = null,
): HTMLElement[] {
  const element = (tag: string, part: string, text?: string) => {
    const node = document.createElement(tag);
    node.className = `cf-command-palette__${part}`;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  return groups.flatMap((group) => {
    const root = element("div", "group");
    const label = element("div", "group-label", group.label);
    label.id = createId("cf-command-palette-group");
    root.setAttribute("role", "group");
    root.setAttribute("aria-labelledby", label.id);
    if (page) root.dataset.cfCommandPalettePage = page;
    root.append(label);
    const nested: HTMLElement[] = [];
    for (const command of group.commands) {
      const isLink = command.href !== undefined && !command.groups;
      const item = element(isLink ? "a" : "button", "item");
      if (isLink) item.setAttribute("href", command.href!);
      else item.setAttribute("type", "button");
      item.setAttribute("role", "option");
      item.dataset.value = command.id;
      if (command.disabled) item.setAttribute("aria-disabled", "true");
      const content = element("span", "item-content");
      content.append(element("span", "item-label", command.label));
      if (command.description) content.append(element("span", "item-description", command.description));
      item.append(content);
      if (command.shortcut)
        item.append(element("kbd", "shortcut", formatShortcut(command.shortcut, isApplePlatform())));
      if (command.groups) {
        const target = createId("cf-command-palette-page");
        item.dataset.cfCommandPaletteOpen = target;
        const arrow = element("span", "item-arrow");
        arrow.setAttribute("aria-hidden", "true");
        item.append(arrow);
        nested.push(...renderGroups(document, command.groups, target));
      }
      root.append(item);
    }
    return [root, ...nested];
  });
}

/** Enhances a native dialog that contains a combobox input and a listbox of links and buttons. */
export function createCommandPaletteController(
  dialog: HTMLDialogElement,
  options: CommandPaletteControllerOptions = {},
): CommandPaletteController {
  const input = dialog.querySelector<HTMLInputElement>("[data-cf-command-palette-input], [role='combobox']");
  const list = dialog.querySelector<HTMLElement>("[data-cf-command-palette-list], [role='listbox']");
  if (!input || !list) throw new Error("CommandPalette requires an input and a listbox.");

  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const status = dialog.querySelector<HTMLElement>("[data-cf-command-palette-status]");
  const title = dialog.querySelector<HTMLElement>("[data-cf-command-palette-title]");
  const backButton = dialog.querySelector<HTMLElement>("[data-cf-command-palette-back]");
  const shortcut = options.shortcut === undefined ? dialog.dataset.shortcut : options.shortcut;
  const triggers = options.triggers
    ? normalizeElements(options.triggers)
    : discoverControls(dialog, "data-cf-command-palette-trigger");
  let records: CommandRecord[] = [];
  let active: HTMLElement | null = null;
  let loaded: HTMLElement[] = [];
  let searchState: CommandSearchState = { groups: [], loading: false, failed: false, revision: 0 };
  /** The commands that opened the nested pages, from the first page to the current one. */
  const openers: HTMLElement[] = [];
  const filteredOut = new WeakSet<HTMLElement>();

  if (!list.id) attributes.set(list, "id", createId("cf-command-palette-list"));
  attributes.set(list, "role", "listbox");
  attributes.set(input, "role", "combobox");
  attributes.set(input, "aria-autocomplete", "list");
  attributes.set(input, "aria-controls", list.id);
  attributes.set(input, "aria-expanded", "false");
  if (backButton) attributes.set(backButton, "hidden", "");
  // The dialog controller maintains these three. Writing them here first lets destroy() restore them.
  attributes.set(dialog, "data-state", dialog.open ? "open" : "closed");
  for (const trigger of triggers) {
    attributes.set(trigger, "aria-expanded", String(dialog.open));
    if (dialog.id && !trigger.hasAttribute("aria-controls"))
      attributes.set(trigger, "aria-controls", dialog.id);
    if (!trigger.hasAttribute("aria-haspopup")) attributes.set(trigger, "aria-haspopup", "dialog");
    if (shortcut) attributes.set(trigger, "aria-keyshortcuts", getAriaKeyShortcuts(shortcut));
  }

  const available = () =>
    records.flatMap(({ element }) => (element.hidden || isDisabled(element) ? [] : [element]));
  const setActive = (element: HTMLElement | null, reveal = false) => {
    active = element;
    for (const record of records) {
      attributes.set(record.element, "aria-selected", String(record.element === element));
      attributes.set(record.element, "data-active", record.element === element ? "" : null);
    }
    attributes.set(input, "aria-activedescendant", element?.id ?? null);
    if (reveal) element?.scrollIntoView?.({ block: "nearest" });
  };
  /** Hides an element until the query matches again. Elements that the author hid stay hidden. */
  const setVisible = (element: HTMLElement, visible: boolean): boolean => {
    if (element.hidden && !filteredOut.has(element)) return false;
    if (visible) filteredOut.delete(element);
    else filteredOut.add(element);
    attributes.set(element, "hidden", visible ? null : "");
    return visible;
  };
  const statusText = (empty: boolean) => {
    if (openers.length === 0) {
      if (searchState.failed) return status?.dataset.errorLabel ?? "Could not load results";
      if (searchState.loading) return status?.dataset.loadingLabel ?? "Loading results";
      if (options.search && !input.value.trim()) return "";
    }
    return empty ? (status?.dataset.emptyLabel ?? "No commands found") : "";
  };
  const filter = (keepActive = false) => {
    const query = input.value;
    const page = openers.at(-1)?.dataset.cfCommandPaletteOpen ?? null;
    const visibleGroups = new Set<HTMLElement | null>();
    for (const { element, group, model, page: ownPage } of records) {
      const groupHidden = group !== null && group.hidden && !filteredOut.has(group);
      const matches =
        ownPage === page &&
        (matchesCommand(model, query) || (page === null && group !== null && loaded.includes(group)));
      if (setVisible(element, !groupHidden && matches)) visibleGroups.add(group);
    }
    for (const group of new Set(records.map((record) => record.group))) {
      if (group) setVisible(group, visibleGroups.has(group));
    }
    const empty = visibleGroups.size === 0;
    attributes.set(list, "hidden", empty ? "" : null);
    attributes.set(input, "aria-expanded", String(!empty));
    const text = statusText(empty);
    if (status && status.textContent !== text) status.textContent = text;
    const items = available();
    if (keepActive && active && items.includes(active)) return setActive(active);
    list.scrollTop = 0;
    setActive(items[0] ?? null);
  };
  /** Reads the items at every opening, so commands can be added while the palette is closed. */
  const collect = () => {
    records = queryAll<HTMLElement>(list, ITEM_SELECTOR).map((element) => {
      if (!element.id) attributes.set(element, "id", createId("cf-command-palette-item"));
      attributes.set(element, "role", "option");
      attributes.set(element, "tabindex", "-1");
      const group = element.closest<HTMLElement>("[data-cf-command-palette-group], [role='group']");
      return {
        element,
        group,
        model: commandModel(element),
        page: group?.dataset.cfCommandPalettePage ?? null,
      };
    });
  };
  const removeLoaded = () => {
    for (const group of loaded) {
      for (const element of [group, ...queryAll(group, "*")]) attributes.forget(element);
      group.remove();
    }
    loaded = [];
  };
  const search = options.search
    ? createCommandSearch(options.search, (next) => {
        const changed = next.revision !== searchState.revision;
        searchState = next;
        if (changed) {
          removeLoaded();
          loaded = renderGroups(ownerDocument(dialog), next.groups);
          list.append(...loaded);
          collect();
        }
        if (dialogController.isOpen()) filter(true);
      })
    : null;
  const showPage = (nextActive?: HTMLElement) => {
    const opener = openers.at(-1);
    input.value = "";
    if (title) title.textContent = opener ? commandModel(opener).label : "";
    if (backButton) attributes.set(backButton, "hidden", opener ? null : "");
    filter();
    if (nextActive && available().includes(nextActive)) setActive(nextActive, true);
    input.focus();
  };
  const goBack = () => {
    const opener = openers.pop();
    if (!opener) return;
    if (openers.length === 0) search?.run("");
    showPage(opener);
  };
  const handleInput = () => {
    if (openers.length === 0) search?.run(input.value);
    filter();
  };
  const itemOf = (event: Event): HTMLElement | null =>
    eventElement(event)?.closest<HTMLElement>(ITEM_SELECTOR) ?? null;

  const dialogController = createDialogController(dialog, {
    triggers,
    onOpenChange(open) {
      input.value = "";
      openers.length = 0;
      if (title) title.textContent = "";
      if (backButton) attributes.set(backButton, "hidden", "");
      if (open) {
        // Loaded groups stay until now, so that a command from them can still run after the palette closed.
        search?.run("");
        collect();
        filter();
      } else {
        search?.stop();
        attributes.set(input, "aria-expanded", "false");
        if (status) status.textContent = "";
      }
      options.onOpenChange?.(open);
    },
  });

  const move = (offset: number) => {
    const items = available();
    if (items.length === 0) return;
    const index = active ? items.indexOf(active) : -1;
    const next = index < 0 ? (offset > 0 ? 0 : items.length - 1) : index + offset;
    setActive(items[(next + items.length) % items.length] ?? null, true);
  };

  cleanup.add(addListener(input, "input", handleInput));
  cleanup.add(
    addListener(input, "keydown", (event) => {
      const keyboardEvent = event as KeyboardEvent;
      if (isComposingKey(keyboardEvent)) {
        // Escape and Enter belong to the input method here, so keep them away from the dialog.
        keyboardEvent.stopPropagation();
        return;
      }
      if (keyboardEvent.ctrlKey || keyboardEvent.metaKey || keyboardEvent.altKey) return;
      if (keyboardEvent.key === "ArrowDown") move(1);
      else if (keyboardEvent.key === "ArrowUp") move(-1);
      else if (keyboardEvent.key === "Home") setActive(available()[0] ?? null, true);
      else if (keyboardEvent.key === "End") setActive(available().at(-1) ?? null, true);
      else if (keyboardEvent.key === "Enter") {
        // A held key must not run a command on the page that it has just opened.
        const item = keyboardEvent.repeat ? null : active;
        if (item?.dataset.cfCommandPaletteOpen) item.click();
        else if (item) {
          dialogController.close();
          // The dialog returns focus in a microtask. Run afterwards so a command can move focus itself.
          queueMicrotask(() => item.click());
        }
      } else if (keyboardEvent.key === "Backspace" && !input.value && openers.length > 0) {
        if (!keyboardEvent.repeat) goBack();
      } else return;
      keyboardEvent.preventDefault();
    }),
  );
  if (backButton) cleanup.add(addListener(backButton, "click", goBack));
  // Keeps focus in the input while the pointer is used.
  cleanup.add(addListener(list, "mousedown", (event) => event.preventDefault()));
  cleanup.add(
    addListener(list, "pointermove", (event) => {
      const item = itemOf(event);
      if (item && item !== active && !isDisabled(item)) setActive(item);
    }),
  );
  cleanup.add(
    addListener(
      list,
      "click",
      (event) => {
        const item = itemOf(event);
        if (!item) return;
        if (isDisabled(item)) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (item.dataset.cfCommandPaletteOpen) {
          event.preventDefault();
          search?.stop();
          openers.push(item);
          showPage();
          return;
        }
        dialogController.close();
        options.onSelect?.(commandModel(item).id, item);
      },
      true,
    ),
  );
  for (const closeButton of queryAll(dialog, "[data-cf-command-palette-close]")) {
    cleanup.add(addListener(closeButton, "click", () => dialogController.close()));
  }
  if (shortcut) {
    const shortcutController = createCommandPaletteShortcut(dialog, shortcut, () =>
      dialogController.toggle(),
    );
    cleanup.add(() => shortcutController.destroy());
  }
  if (dialogController.isOpen()) {
    collect();
    filter();
  } else if (options.initialOpen) dialogController.open();

  return {
    ...dialogController,
    setQuery(query) {
      input.value = query;
      handleInput();
    },
    destroy() {
      dialogController.close();
      search?.stop();
      cleanup.destroy();
      dialogController.destroy();
      removeLoaded();
      attributes.restore();
    },
  };
}
