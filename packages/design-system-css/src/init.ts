import { createEmojiPickerController } from "./emoji-picker.js";
import { createPollController } from "./poll.js";
import { createReactionsController } from "./reactions.js";
import { createLineChartController } from "./line-chart.js";
import { createBoardController } from "./board.js";
import { createFieldListController } from "./field-list.js";
import { createCalendarController } from "./calendar.js";
import { createLogController } from "./log.js";
import { createColorFieldController } from "./color-field.js";
import { createListboxController } from "./listbox.js";
import { createTreeController } from "./tree.js";
import { createPanelController } from "./panel.js";
import { createSplitterController } from "./splitter.js";
import { createStatusBarController } from "./status-bar.js";
import { createButtonTooltipController } from "./button-tooltip.js";
import { createContextMenuController } from "./context-menu.js";
import { createMenuBarController } from "./menu-bar.js";
import { createShortcutController } from "./shortcut.js";
import { createAccordionController } from "./accordion.js";
import { createAudioPlayerController } from "./audio-player.js";
import {
  createAnimatedStickerController,
  createAnimatedStickerToggleController,
} from "./animated-sticker.js";
import { createCommandPaletteController } from "./command-palette.js";
import { createCopyController } from "./copy.js";
import { createComboboxController } from "./combobox.js";
import { createHighlightController } from "./highlight.js";
import { createCharacterCounterController } from "./character-counter.js";
import { createPasswordInputController } from "./password-input.js";
import { createSearchFieldController } from "./search-field.js";
import { createTagsInputController } from "./tags-input.js";
import { createFileUploadController } from "./file-upload.js";
import { createFormController } from "./form.js";
import { createToggleGroupController } from "./toggle-group.js";
import { createTableSelectionController } from "./table-selection.js";
import { createTableSortController } from "./table-sort.js";
import { createRelativeTimeController } from "./relative-time.js";
import { createUptimeBarController } from "./uptime-bar.js";
import { createLightboxController } from "./lightbox.js";
import { createSidebarController } from "./sidebar.js";
import { createTabNavController } from "./tab-nav.js";
import { createConfirmDialogController } from "./confirm-dialog.js";
import { createChatThreadController } from "./chat-thread.js";
import { createMessageComposerController } from "./message-composer.js";
import { createDialogController } from "./dialog.js";
import {
  addListener,
  createAttributeStore,
  createCleanup,
  defaultRoot,
  discoverControls,
  queryAll,
} from "./internal/dom.js";
import { createLoadingButtonController } from "./loading-button.js";
import { createMenuController } from "./menu.js";
import { createNavbarController } from "./navbar.js";
import { createNumberFieldController } from "./number-field.js";
import { createPopoverController } from "./popover.js";
import { createTableOfContentsController } from "./table-of-contents.js";
import { createSkipLinkController } from "./skip-link.js";
import { createTabsController } from "./tabs.js";
import { createThemeController, type ThemeController, type ThemeControllerOptions } from "./theme.js";
import { createToastController, type ToastController } from "./toast.js";
import { createTooltipController } from "./tooltip.js";
import type { Controller, DesignSystemRoot, ThemePreference } from "./types.js";
import { createVideoPlayerController } from "./video-player.js";

export interface DesignSystemOptions {
  /** The first call for a document sets these values. Give the theme script the same ones. */
  theme?: Pick<ThemeControllerOptions, "storageKey" | "defaultPreference">;
  /** Time until a copy button shows its first label again, in milliseconds. The default is 1800. */
  copyResetAfter?: number;
}

export interface DesignSystemController extends Controller {
  theme: ThemeController;
  /** The controller of an initialized `[data-cf-toast-viewport]`; the first one when no viewport is given. */
  getToastController(viewport?: Element | null): ToastController | null;
}

type StartedElement = HTMLElement & HTMLDialogElement & HTMLFormElement & HTMLInputElement & HTMLTableElement;

interface Starter {
  selector: string;
  create: (element: StartedElement) => Controller;
  /** Elements that another controller or an adapter controls. */
  except?: string;
  /** Attribute of the buttons elsewhere on the page that open the element. */
  triggers?: string;
}

/** In the order of the start. An element with `data-cf-<name>-managed` belongs to React or Svelte. */
const starters: readonly Starter[] = [
  {
    selector: "[data-cf-animated-sticker]",
    create: createAnimatedStickerController,
    except: "[data-cf-animated-sticker-managed]",
  },
  {
    selector: "input[data-cf-animated-sticker-toggle]",
    create: createAnimatedStickerToggleController,
    except: "[data-cf-animated-sticker-toggle-managed]",
  },
  { selector: "[data-cf-navbar]", create: createNavbarController, except: "[data-cf-navbar-managed]" },
  // A sidebar and a confirm dialog control their own dialog.
  {
    selector: "dialog:is([data-cf-dialog], .cf-dialog, [data-cf-drawer], .cf-drawer)",
    create: createDialogController,
    except: "[data-cf-sidebar] > dialog, .cf-confirm-dialog",
    triggers: "data-cf-dialog-trigger",
  },
  { selector: "[data-cf-combobox]", create: createComboboxController, except: "[data-cf-combobox-managed]" },
  {
    selector: "[data-cf-audio-player]",
    create: createAudioPlayerController,
    except: "[data-cf-audio-player-managed]",
  },
  {
    selector: "[data-cf-video-player]",
    create: createVideoPlayerController,
    except: "[data-cf-video-player-managed]",
  },
  {
    selector: "[data-cf-popover]",
    create: createPopoverController,
    except: "[data-cf-menu], [data-cf-tooltip]",
    triggers: "data-cf-popover-trigger",
  },
  { selector: "[data-cf-menu]", create: createMenuController, triggers: "data-cf-menu-trigger" },
  { selector: "[data-cf-tabs]", create: createTabsController },
  { selector: "[data-cf-accordion]", create: createAccordionController },
  { selector: "[data-cf-tooltip]", create: createTooltipController, triggers: "data-cf-tooltip-trigger" },
  { selector: "[data-cf-toast-viewport]", create: createToastController },
  {
    selector: "[data-cf-number-field]",
    create: createNumberFieldController,
    except: "[data-cf-number-field-managed]",
  },
  {
    selector: "[data-cf-table-of-contents]",
    create: createTableOfContentsController,
    except: "[data-cf-table-of-contents-managed]",
  },
  {
    selector: "dialog[data-cf-command-palette]",
    create: createCommandPaletteController,
    except: "[data-cf-command-palette-managed]",
    triggers: "data-cf-command-palette-trigger",
  },
  { selector: "[data-cf-highlight]", create: createHighlightController },
  { selector: "[data-cf-character-counter]", create: createCharacterCounterController },
  { selector: "[data-cf-password-input]", create: createPasswordInputController },
  { selector: "[data-cf-search-field]", create: createSearchFieldController },
  {
    selector: "[data-cf-tags-input]",
    create: createTagsInputController,
    except: "[data-cf-tags-input-managed]",
  },
  { selector: "[data-cf-file-upload]", create: createFileUploadController },
  { selector: "[data-cf-toggle-group]", create: createToggleGroupController },
  // After the fields, because it shows errors at fields that other controllers prepare.
  { selector: "form[data-cf-form]", create: createFormController },
  { selector: "table[data-cf-table-sort]", create: createTableSortController },
  { selector: "[data-cf-table-selection]", create: createTableSelectionController },
  {
    selector: "[data-cf-uptime-bar]",
    create: createUptimeBarController,
    except: "[data-cf-uptime-bar-managed]",
  },
  {
    selector: "[data-cf-relative-time]",
    create: createRelativeTimeController,
    except: "[data-cf-relative-time-managed]",
  },
  { selector: "[data-cf-lightbox]", create: createLightboxController, except: "[data-cf-lightbox-managed]" },
  { selector: "[data-cf-sidebar]", create: createSidebarController, except: "[data-cf-sidebar-managed]" },
  { selector: "[data-cf-tab-nav]", create: createTabNavController, except: "[data-cf-tab-nav-managed]" },
  { selector: "dialog[data-cf-confirm-dialog]", create: createConfirmDialogController },
  { selector: "[data-cf-chat-thread]", create: createChatThreadController },
  {
    selector: "[data-cf-emoji-picker]",
    create: createEmojiPickerController,
    except: "[data-cf-emoji-picker-managed]",
  },
  { selector: "form[data-cf-poll]", create: createPollController, except: "[data-cf-poll-managed]" },
  {
    selector: "[data-cf-reactions]",
    create: (element) => createReactionsController(element),
    except: "[data-cf-reactions-managed]",
  },
  { selector: "[data-cf-line-chart]", create: (root) => createLineChartController(root) },
  { selector: "[data-cf-board]", create: createBoardController, except: "[data-cf-board-managed]" },
  {
    selector: "[data-cf-field-list]",
    create: createFieldListController,
    except: "[data-cf-field-list-managed]",
  },
  { selector: "[data-cf-log]", create: (element) => createLogController(element) },
  { selector: "[data-cf-calendar]", create: (element) => createCalendarController(element) },
  { selector: "[data-cf-color-field]", create: createColorFieldController },
  { selector: "[data-cf-tree]", create: createTreeController, except: "[data-cf-tree-managed]" },
  { selector: "[data-cf-listbox]", create: createListboxController, except: "[data-cf-listbox-managed]" },
  { selector: "[data-cf-splitter]", create: createSplitterController, except: "[data-cf-splitter-managed]" },
  { selector: "[data-cf-panel]", create: createPanelController },
  { selector: "[data-cf-status-bar]", create: createStatusBarController },
  {
    selector: "[data-cf-context-menu]",
    create: createContextMenuController,
    triggers: "data-cf-context-menu-trigger",
  },
  { selector: "[data-cf-menu-bar]", create: createMenuBarController },
  { selector: "[data-cf-button-tooltip]", create: createButtonTooltipController },
  { selector: "[data-cf-shortcut]", create: createShortcutController },
  { selector: "form[data-cf-message-composer]", create: createMessageComposerController },
];

interface Started {
  controller: Controller;
  users: number;
  triggers: readonly Element[];
}

/** The controllers that `initDesignSystem` has started, by element. Calls for the same element share them. */
const started = new WeakMap<Element, Map<unknown, Started>>();

/** Starts a controller, or uses the one that runs already. The last user that releases it destroys it. */
function share<T extends Controller>(
  element: Element,
  key: unknown,
  create: () => T,
  triggers: readonly Element[] = [],
): { controller: T; release: () => void } {
  const entries = started.get(element) ?? new Map<unknown, Started>();
  started.set(element, entries);
  let entry = entries.get(key);
  if (!entry) {
    entry = { controller: create(), users: 0, triggers };
    entries.set(key, entry);
  } else if (triggers.some((trigger) => !entry!.triggers.includes(trigger))) {
    // The controller knows only the buttons that were on the page when it started.
    entry.controller.destroy();
    entry.controller = create();
    entry.triggers = triggers;
  }
  const current = entry;
  current.users += 1;
  let released = false;
  return {
    controller: current.controller as T,
    release() {
      if (released) return;
      released = true;
      current.users -= 1;
      if (current.users > 0) return;
      entries.delete(key);
      current.controller.destroy();
    },
  };
}

function rootElement(root: DesignSystemRoot): HTMLElement | null {
  if (root.nodeType === 9) return (root as Document).documentElement;
  const document = root.ownerDocument;
  return document?.documentElement ?? null;
}

function isPreference(value: string | undefined): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

const themeNames: Record<ThemePreference, string> = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
};

function createThemeToggleController(toggle: HTMLElement, theme: ThemeController): Controller {
  const cleanup = createCleanup();
  // Restored on destroy, so that a later init still treats generated labels as generated.
  const attributes = createAttributeStore();
  attributes.remember(toggle, "aria-label", "aria-pressed", "title", "data-preference", "data-theme");
  const automaticLabel =
    !toggle.hasAttribute("aria-label") || toggle.hasAttribute("data-cf-theme-label-auto");
  const automaticTitle = !toggle.hasAttribute("title");
  cleanup.add(() => attributes.restore());
  cleanup.add(
    theme.subscribe(({ preference, resolvedTheme }) => {
      const next = preference === "light" ? "dark" : preference === "dark" ? "system" : "light";
      toggle.dataset.preference = preference;
      toggle.dataset.theme = resolvedTheme;
      const requested = toggle.dataset.themeValue;
      const explicit = isPreference(requested) ? themeNames[requested] : null;
      if (explicit) toggle.setAttribute("aria-pressed", String(requested === preference));
      if (automaticLabel) {
        toggle.setAttribute(
          "aria-label",
          explicit ?? `${themeNames[preference]}. Switch to ${themeNames[next]}.`,
        );
      }
      if (automaticTitle) toggle.setAttribute("title", explicit ?? themeNames[preference]);
    }),
  );
  cleanup.add(
    addListener(toggle, "click", () => {
      const requested = toggle.dataset.themeValue;
      if (isPreference(requested)) {
        theme.setPreference(requested);
        return;
      }
      const current = theme.getPreference();
      theme.setPreference(current === "light" ? "dark" : current === "dark" ? "system" : "light");
    }),
  );
  return cleanup;
}

/**
 * Starts the controllers of all `data-cf-*` elements below a root. A second call for the same elements, or for a
 * part of the page, uses the controllers that run already. They stop after each caller has called `destroy()`.
 */
export function initDesignSystem(
  root: DesignSystemRoot | null = defaultRoot(),
  options: DesignSystemOptions = {},
): DesignSystemController {
  const documentElement = root ? rootElement(root) : null;
  const createTheme = () => createThemeController({ ...options.theme, root: documentElement });
  if (!root || !documentElement) {
    const theme = createTheme();
    return { theme, getToastController: () => null, destroy: () => theme.destroy() };
  }

  const releases: (() => void)[] = [];
  const use = <T extends Controller>(...parameters: Parameters<typeof share<T>>): T => {
    const { controller, release } = share<T>(...parameters);
    releases.push(release);
    return controller;
  };
  const sharedTheme = share(documentElement, "theme", createTheme);
  const toastControllers = new Map<Element, ToastController>();
  const own = [
    createLoadingButtonController(root),
    createSkipLinkController(root),
    createCopyController(
      root,
      options.copyResetAfter === undefined ? {} : { copiedDuration: options.copyResetAfter },
    ),
  ];

  for (const starter of starters) {
    const { selector, create, except, triggers } = starter;
    for (const element of queryAll<StartedElement>(root, selector)) {
      if (except && element.matches(except)) continue;
      const controller = use(
        element,
        starter,
        () => create(element),
        triggers ? discoverControls(element, triggers) : [],
      );
      if (create === createToastController) toastControllers.set(element, controller as ToastController);
    }
  }
  for (const toggle of queryAll<HTMLElement>(root, "[data-cf-theme-toggle]"))
    use(toggle, "theme-toggle", () => createThemeToggleController(toggle, sharedTheme.controller));

  return {
    theme: { ...sharedTheme.controller, destroy: sharedTheme.release },
    getToastController: (viewport) =>
      (viewport ? toastControllers.get(viewport) : toastControllers.values().next().value) ?? null,
    destroy() {
      toastControllers.clear();
      for (const release of releases.splice(0).reverse()) release();
      for (const controller of own.splice(0)) controller.destroy();
      sharedTheme.release();
    },
  };
}
