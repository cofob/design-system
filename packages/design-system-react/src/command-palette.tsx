"use client";

import {
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from "react";
import type { DialogHTMLAttributes, HTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode } from "react";
import {
  createCommandPaletteShortcut,
  createCommandSearch,
  getAriaKeyShortcuts,
  matchesCommand,
  restoreFocus,
} from "@cofob/design-system-css";
import type {
  CommandGroupModel,
  CommandModel,
  CommandSearchController,
  CommandSearchState,
} from "@cofob/design-system-css";
import { useControllableState, useMergedRef } from "./client-utils.js";
import { ShortcutText } from "./shortcut.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export type CommandSelectEvent = ReactMouseEvent<HTMLElement>;

export interface CommandItem extends CommandModel {
  /** Runs after the palette has closed. Prevent the event to stop navigation for a command with `href`. */
  onSelect?: (event: CommandSelectEvent) => void;
  /** Commands of a nested page. Selecting the command opens the page and does not call `onSelect`. */
  groups?: readonly CommandGroup[];
}

export interface CommandGroup extends Omit<CommandGroupModel, "commands"> {
  commands: readonly CommandItem[];
}

export interface CommandPaletteProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "onSelect" | "children">, DensityProps {
  groups?: readonly CommandGroup[];
  /**
   * Loads more groups while the user types on the first page. They are shown after the matching `groups` and
   * are not filtered again. The signal aborts when the query changes or the palette closes.
   */
  search?: (query: string, signal: AbortSignal) => Promise<readonly CommandGroup[]>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs for every selected command, after the command's own handler. */
  onSelect?: (command: CommandItem, event: CommandSelectEvent) => void;
  trigger?: ReactNode;
  /** Global shortcut such as `mod+k`, where mod is Command on Apple platforms and Control elsewhere. */
  shortcut?: string;
  label?: string;
  placeholder?: string;
  emptyLabel?: string;
  loadingLabel?: string;
  errorLabel?: string;
  backLabel?: string;
  closeLabel?: string;
}

interface TriggerProps extends HTMLAttributes<HTMLElement> {
  "aria-keyshortcuts"?: string;
}

interface OpenPage {
  /** The command that opened the page, and the ID of its element. */
  command: CommandItem;
  id: string;
}

const noGroups: readonly CommandGroup[] = [];
const idleSearch: CommandSearchState<CommandGroup> = {
  groups: noGroups,
  loading: false,
  failed: false,
  revision: 0,
};

/** Filters grouped commands in a modal dialog and runs the active one. */
export const CommandPalette = forwardRef<HTMLDialogElement, CommandPaletteProps>(function CommandPalette(
  {
    groups = noGroups,
    search,
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    onSelect,
    trigger,
    shortcut,
    label = "Command palette",
    placeholder = "Search commands",
    emptyLabel = "No commands found",
    loadingLabel = "Loading results",
    errorLabel = "Could not load results",
    backLabel = "Back",
    closeLabel = "Close command palette",
    id: providedId,
    density,
    className,
    onCancel,
    onClose,
    onClick,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [path, setPath] = useState<readonly OpenPage[]>([]);
  const [results, setResults] = useState(idleSearch);
  const [closeCount, countClose] = useReducer((count: number) => count + 1, 0);
  const [dialogRef, setDialog] = useMergedRef(forwardedRef);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const pressStartedInsideRef = useRef(false);
  const generatedId = useId();
  const dialogId = providedId ?? generatedId;
  const listId = `${dialogId}-list`;

  const filterGroups = (source: readonly CommandGroup[], prefix: string, text: string) =>
    source.flatMap((group, groupIndex) => {
      const labelId = `${prefix}-${groupIndex}`;
      const commands = group.commands.flatMap((command, index) =>
        matchesCommand(command, text) ? [{ command, id: `${labelId}-${index}` }] : [],
      );
      return commands.length > 0 ? [{ group, labelId, commands }] : [];
    });
  // Reads the pages from the current groups, so that an open page follows the props.
  let pageGroups = groups;
  let page: OpenPage | undefined;
  for (const { command: opener, id } of path) {
    const commands = pageGroups.flatMap((group) => group.commands);
    const command = commands.find((candidate) => candidate.id === opener.id) ?? opener;
    pageGroups = command.groups ?? noGroups;
    page = { command, id };
  }
  const visibleGroups = [
    ...filterGroups(pageGroups, page?.id ?? listId, query),
    ...(page ? [] : filterGroups(results.groups, `${listId}-loaded-${results.revision}`, "")),
  ];
  const enabled = visibleGroups.flatMap(({ commands }) =>
    commands.filter(({ command }) => !command.disabled),
  );
  const active = enabled.find(({ id }) => id === activeId) ?? enabled[0];
  const empty = visibleGroups.length === 0;
  const status = () => {
    if (!open) return "";
    if (!page) {
      if (results.failed) return errorLabel;
      if (results.loading) return loadingLabel;
      if (search && !query.trim()) return "";
    }
    return empty ? emptyLabel : "";
  };

  const searchRef = useRef(search);
  useEffect(() => {
    searchRef.current = search;
  });
  const searchControllerRef = useRef<CommandSearchController | null>(null);
  useEffect(() => {
    const controller = createCommandSearch<CommandGroup>(
      async (text, signal) => (await searchRef.current?.(text, signal)) ?? noGroups,
      setResults,
    );
    searchControllerRef.current = controller;
    return () => controller.stop();
  }, []);

  /** Closes immediately and returns focus, so whatever runs next can move focus itself. */
  const closeNow = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
    restoreFocus(returnFocusRef.current);
    returnFocusRef.current = null;
    setQuery("");
    setActiveId(null);
    setPath([]);
    searchControllerRef.current?.run("");
    setOpen(false);
    countClose();
  }, [dialogRef, setOpen]);

  // closeCount reruns this when the dialog has closed but a controlled parent keeps it open.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusRef.current ??= document.activeElement as HTMLElement | null;
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open, closeCount, dialogRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const trackPress = (event: Event) => {
      pressStartedInsideRef.current = event.target !== dialog;
    };
    dialog.addEventListener("pointerdown", trackPress);
    return () => dialog.removeEventListener("pointerdown", trackPress);
  }, [dialogRef]);

  const toggleRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    toggleRef.current = () => (open ? closeNow() : setOpen(true));
  });
  useEffect(() => {
    if (!shortcut || !dialogRef.current) return;
    const controller = createCommandPaletteShortcut(dialogRef.current, shortcut, () => toggleRef.current());
    return () => controller.destroy();
  }, [dialogRef, shortcut]);

  const activate = (command: { id: string } | undefined) => {
    if (!command) return;
    setActiveId(command.id);
    document.getElementById(command.id)?.scrollIntoView?.({ block: "nearest" });
  };
  const move = (offset: number) => {
    if (!active) return;
    activate(enabled[(enabled.indexOf(active) + offset + enabled.length) % enabled.length]);
  };
  const showPage = (next: readonly OpenPage[], nextActiveId: string | null) => {
    setPath(next);
    setQuery("");
    setActiveId(nextActiveId);
    if (listRef.current) listRef.current.scrollTop = 0;
    inputRef.current?.focus();
  };
  const goBack = () => {
    if (path.length === 1) searchControllerRef.current?.run("");
    showPage(path.slice(0, -1), path.at(-1)?.id ?? null);
  };
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only a new page can hide the active command.
  }, [path]);
  const select = (command: CommandItem, id: string, event: CommandSelectEvent) => {
    if (command.disabled) {
      event.preventDefault();
      return;
    }
    if (command.groups) {
      event.preventDefault();
      searchControllerRef.current?.stop();
      showPage([...path, { command, id }], null);
      return;
    }
    if (dialogRef.current?.open) closeNow();
    command.onSelect?.(event);
    onSelect?.(command, event);
  };

  const triggerProps: TriggerProps = {
    "aria-controls": dialogId,
    "aria-expanded": open,
    "aria-haspopup": "dialog",
    "aria-keyshortcuts": shortcut ? getAriaKeyShortcuts(shortcut) : undefined,
  };
  const openFrom = (element: HTMLElement) => {
    returnFocusRef.current = element;
    setOpen(true);
  };

  return (
    <>
      {isValidElement<TriggerProps>(trigger)
        ? cloneElement(trigger, {
            ...triggerProps,
            onClick(event) {
              trigger.props.onClick?.(event);
              if (!event.defaultPrevented) openFrom(event.currentTarget);
            },
          })
        : trigger && (
            <button
              type="button"
              className="cf-button"
              data-variant="secondary"
              {...triggerProps}
              onClick={(event) => openFrom(event.currentTarget)}
            >
              {trigger}
            </button>
          )}
      <dialog
        aria-label={label}
        {...props}
        ref={setDialog}
        id={dialogId}
        className={cx("cf-command-palette", className)}
        data-density={density}
        data-state={open ? "open" : "closed"}
        data-cf-command-palette
        data-cf-command-palette-managed="true"
        onCancel={(event) => {
          onCancel?.(event);
          if (event.target !== event.currentTarget || event.defaultPrevented) return;
          event.preventDefault();
          closeNow();
        }}
        onClose={(event) => {
          onClose?.(event);
          // The event is late: an immediate reopen or a command may already have moved on.
          if (event.target === event.currentTarget && !event.currentTarget.open && returnFocusRef.current) {
            closeNow();
          }
        }}
        onClick={(event) => {
          // A drag that starts inside and ends on the backdrop also reports the dialog as the click target.
          const pressStartedInside = pressStartedInsideRef.current;
          pressStartedInsideRef.current = false;
          onClick?.(event);
          if (!event.defaultPrevented && event.target === event.currentTarget && !pressStartedInside)
            closeNow();
        }}
      >
        <div className="cf-command-palette__surface">
          <div className="cf-command-palette__search">
            {page ? (
              <button
                type="button"
                className="cf-command-palette__back"
                aria-label={backLabel}
                onClick={goBack}
              >
                <span aria-hidden="true">←</span>
              </button>
            ) : null}
            <input
              ref={inputRef}
              className="cf-command-palette__input"
              type="text"
              role="combobox"
              aria-label={placeholder}
              aria-autocomplete="list"
              aria-controls={listId}
              aria-expanded={open && !empty}
              aria-activedescendant={open ? active?.id : undefined}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={placeholder}
              value={query}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                if (search && !page) searchControllerRef.current?.run(event.currentTarget.value);
                setActiveId(null);
                if (listRef.current) listRef.current.scrollTop = 0;
              }}
              onKeyDown={(event) => {
                // Safari reports the Enter that ends composition only through keyCode 229.
                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (event.ctrlKey || event.metaKey || event.altKey) return;
                if (event.key === "ArrowDown") move(1);
                else if (event.key === "ArrowUp") move(-1);
                else if (event.key === "Home") activate(enabled[0]);
                else if (event.key === "End") activate(enabled.at(-1));
                else if (event.key === "Enter") {
                  const element = active ? document.getElementById(active.id) : null;
                  // A held key must not run a command on the page that it has just opened.
                  if (!event.repeat) element?.click();
                } else if (event.key === "Backspace" && query === "" && page) {
                  if (!event.repeat) goBack();
                } else return;
                event.preventDefault();
              }}
            />
            <button
              type="button"
              className="cf-command-palette__close"
              aria-label={closeLabel}
              onClick={closeNow}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <div className="cf-command-palette__title" aria-live="polite">
            {page?.command.label}
          </div>
          <div
            ref={listRef}
            className="cf-command-palette__list"
            id={listId}
            role="listbox"
            aria-label={label}
            hidden={empty}
            onMouseDown={(event) => event.preventDefault()}
          >
            {visibleGroups.map(({ group, labelId, commands }) => (
              <div className="cf-command-palette__group" role="group" aria-labelledby={labelId} key={labelId}>
                <div className="cf-command-palette__group-label" id={labelId}>
                  {group.label}
                </div>
                {commands.map(({ command, id }) => {
                  const itemProps = {
                    className: "cf-command-palette__item",
                    id,
                    role: "option",
                    tabIndex: -1,
                    "aria-selected": id === active?.id,
                    "aria-disabled": command.disabled || undefined,
                    "data-active": id === active?.id ? "" : undefined,
                    onClick: (event: CommandSelectEvent) => select(command, id, event),
                    onPointerMove: () => {
                      if (!command.disabled && id !== active?.id) setActiveId(id);
                    },
                  };
                  const content = (
                    <>
                      <span className="cf-command-palette__item-content">
                        <span className="cf-command-palette__item-label">{command.label}</span>
                        {command.description ? (
                          <span className="cf-command-palette__item-description">{command.description}</span>
                        ) : null}
                      </span>
                      {command.shortcut ? (
                        <kbd className="cf-command-palette__shortcut">
                          <ShortcutText shortcut={command.shortcut} />
                        </kbd>
                      ) : null}
                      {command.groups ? (
                        <span className="cf-command-palette__item-arrow" aria-hidden="true" />
                      ) : null}
                    </>
                  );
                  return command.href === undefined || command.groups ? (
                    <button type="button" key={command.id} {...itemProps}>
                      {content}
                    </button>
                  ) : (
                    <a href={command.href} key={command.id} {...itemProps}>
                      {content}
                    </a>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="cf-command-palette__status" role="status">
            {status()}
          </div>
        </div>
      </dialog>
    </>
  );
});
