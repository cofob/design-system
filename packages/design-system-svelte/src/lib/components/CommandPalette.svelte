<script lang="ts">
  import { onDestroy, tick, type Snippet } from "svelte";
  import type { HTMLDialogAttributes } from "svelte/elements";
  import {
    createCommandPaletteShortcut,
    createCommandSearch,
    getAriaKeyShortcuts,
    matchesCommand,
    restoreFocus,
    type CommandSearchState,
  } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { CommandGroup, CommandItem, DensityProps } from "../types.js";
  import Shortcut from "./Shortcut.svelte";

  interface TriggerControls {
    open: () => void;
    expanded: boolean;
    controls: string;
    /** Value for `aria-keyshortcuts` on the trigger. */
    keyShortcuts: string | undefined;
  }

  interface Props extends Omit<HTMLDialogAttributes, "children" | "open" | "onselect">, DensityProps {
    groups?: readonly CommandGroup[];
    /**
     * Loads more groups while the user types on the first page. They are shown after the matching `groups`
     * and are not filtered again. The signal aborts when the query changes or the palette closes.
     */
    search?: (query: string, signal: AbortSignal) => Promise<readonly CommandGroup[]>;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Runs for every selected command, after the command's own handler. */
    onSelect?: (command: CommandItem, event: MouseEvent) => void;
    trigger?: Snippet<[TriggerControls]>;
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

  interface OpenPage {
    /** The command that opened the page, and the ID of its element. */
    command: CommandItem;
    id: string;
  }

  const generatedId = $props.id();

  let {
    groups = [],
    search,
    defaultOpen = false,
    open = $bindable(defaultOpen),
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
    id,
    density,
    class: className,
    oncancel,
    onclose,
    onclick,
    ...rest
  }: Props = $props();

  const dialogId = $derived(id ?? `cf-command-palette-${generatedId}`);
  const listId = $derived(`${dialogId}-list`);
  const keyShortcuts = $derived(shortcut ? getAriaKeyShortcuts(shortcut) : undefined);
  let query = $state("");
  let activeId = $state<string | null>(null);
  let path = $state.raw<readonly OpenPage[]>([]);
  let results = $state.raw<CommandSearchState<CommandGroup>>({
    groups: [],
    loading: false,
    failed: false,
    revision: 0,
  });
  let dialog: HTMLDialogElement;
  let listElement: HTMLElement;
  let inputElement: HTMLInputElement;
  let returnFocus: HTMLElement | null = null;
  let pressStartedInside = false;

  const searcher = createCommandSearch<CommandGroup>(
    async (text, signal) => (await search?.(text, signal)) ?? [],
    (state) => (results = state),
  );
  onDestroy(() => searcher.stop());

  function filterGroups(source: readonly CommandGroup[], prefix: string, text: string) {
    return source.flatMap((group, groupIndex) => {
      const labelId = `${prefix}-${groupIndex}`;
      const commands = group.commands.flatMap((command, index) =>
        matchesCommand(command, text) ? [{ command, id: `${labelId}-${index}` }] : [],
      );
      return commands.length > 0 ? [{ group, labelId, commands }] : [];
    });
  }

  // Reads the pages from the current groups, so that an open page follows the props.
  const page = $derived.by(() => {
    let current: OpenPage | undefined;
    for (const { command: opener, id: openerId } of path) {
      const commands = (current?.command.groups ?? groups).flatMap((group) => group.commands);
      current = {
        command: commands.find((candidate) => candidate.id === opener.id) ?? opener,
        id: openerId,
      };
    }
    return current;
  });
  const visibleGroups = $derived(
    page
      ? filterGroups(page.command.groups ?? [], page.id, query)
      : [
          ...filterGroups(groups, listId, query),
          ...filterGroups(results.groups, `${listId}-loaded-${results.revision}`, ""),
        ],
  );
  const enabled = $derived(
    visibleGroups.flatMap(({ commands }) => commands.filter(({ command }) => !command.disabled)),
  );
  const active = $derived(enabled.find((entry) => entry.id === activeId) ?? enabled[0]);
  const empty = $derived(visibleGroups.length === 0);
  const status = $derived.by(() => {
    if (!open) return "";
    if (!page) {
      if (results.failed) return errorLabel;
      if (results.loading) return loadingLabel;
      if (search && !query.trim()) return "";
    }
    return empty ? emptyLabel : "";
  });

  function setOpen(next: boolean) {
    if (open === next) return;
    open = next;
    onOpenChange?.(next);
  }

  function show() {
    returnFocus = document.activeElement as HTMLElement | null;
    setOpen(true);
  }

  /** Closes immediately and returns focus, so whatever runs next can move focus itself. */
  function closeNow() {
    if (dialog.open) dialog.close();
    restoreFocus(returnFocus);
    returnFocus = null;
    query = "";
    activeId = null;
    path = [];
    searcher.run("");
    setOpen(false);
    // A binding can refuse the change after the dialog has closed.
    sync();
  }

  function sync() {
    if (open && !dialog.open) {
      returnFocus ??= document.activeElement as HTMLElement | null;
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }

  $effect(sync);

  $effect(() => {
    if (!shortcut) return;
    const controller = createCommandPaletteShortcut(dialog, shortcut, () => (open ? closeNow() : show()));
    return () => controller.destroy();
  });

  async function activate(entry: { id: string } | undefined) {
    if (!entry) return;
    activeId = entry.id;
    await tick();
    document.getElementById(entry.id)?.scrollIntoView?.({ block: "nearest" });
  }

  function move(offset: number) {
    if (!active) return;
    void activate(enabled[(enabled.indexOf(active) + offset + enabled.length) % enabled.length]);
  }

  function showPage(next: readonly OpenPage[], entry?: { id: string }) {
    path = next;
    query = "";
    activeId = null;
    listElement.scrollTop = 0;
    inputElement.focus();
    void activate(entry);
  }

  function goBack() {
    if (path.length === 1) searcher.run("");
    showPage(path.slice(0, -1), path.at(-1));
  }

  function select(command: CommandItem, itemId: string, event: MouseEvent) {
    if (command.disabled) {
      event.preventDefault();
      return;
    }
    if (command.groups) {
      event.preventDefault();
      searcher.stop();
      showPage([...path, { command, id: itemId }]);
      return;
    }
    if (dialog.open) closeNow();
    command.onSelect?.(event);
    onSelect?.(command, event);
  }

  function handleKeydown(event: KeyboardEvent) {
    // Safari reports the Enter that ends composition only through keyCode 229.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "ArrowDown") move(1);
    else if (event.key === "ArrowUp") move(-1);
    else if (event.key === "Home") void activate(enabled[0]);
    else if (event.key === "End") void activate(enabled.at(-1));
    else if (event.key === "Enter") {
      // A held key must not run a command on the page that it has just opened.
      if (active && !event.repeat) document.getElementById(active.id)?.click();
    } else if (event.key === "Backspace" && query === "" && page) {
      if (!event.repeat) goBack();
    } else return;
    event.preventDefault();
  }
</script>

{#snippet itemContent(command: CommandItem)}
  <span class="cf-command-palette__item-content">
    <span class="cf-command-palette__item-label">{command.label}</span>
    {#if command.description}<span class="cf-command-palette__item-description">{command.description}</span
      >{/if}
  </span>
  {#if command.shortcut}<Shortcut class="cf-command-palette__shortcut" shortcut={command.shortcut} />{/if}
  {#if command.groups}<span class="cf-command-palette__item-arrow" aria-hidden="true"></span>{/if}
{/snippet}

{#if trigger}{@render trigger({ open: show, expanded: open, controls: dialogId, keyShortcuts })}{/if}
<dialog
  aria-label={label}
  {...rest}
  bind:this={dialog}
  id={dialogId}
  class={cx("cf-command-palette", className)}
  data-density={density}
  data-state={open ? "open" : "closed"}
  data-cf-command-palette
  data-cf-command-palette-managed="true"
  oncancel={(event) => {
    oncancel?.(event);
    if (event.target !== dialog || event.defaultPrevented) return;
    event.preventDefault();
    closeNow();
  }}
  onclose={(event) => {
    onclose?.(event);
    // The event is late: an immediate reopen or a command may already have moved on.
    if (event.target === dialog && !dialog.open && returnFocus) closeNow();
  }}
  onpointerdowncapture={(event) => (pressStartedInside = event.target !== dialog)}
  onclick={(event) => {
    // A drag that starts inside and ends on the backdrop also reports the dialog as the click target.
    const onBackdrop = event.target === dialog && !pressStartedInside;
    pressStartedInside = false;
    onclick?.(event);
    if (!event.defaultPrevented && onBackdrop) closeNow();
  }}
>
  <div class="cf-command-palette__surface">
    <div class="cf-command-palette__search">
      {#if page}
        <button type="button" class="cf-command-palette__back" aria-label={backLabel} onclick={goBack}
          ><span aria-hidden="true">←</span></button
        >
      {/if}
      <input
        bind:this={inputElement}
        class="cf-command-palette__input"
        type="text"
        role="combobox"
        aria-label={placeholder}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open && !empty}
        aria-activedescendant={open ? active?.id : undefined}
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        {placeholder}
        value={query}
        oninput={(event) => {
          query = event.currentTarget.value;
          if (search && !page) searcher.run(query);
          activeId = null;
          listElement.scrollTop = 0;
        }}
        onkeydown={handleKeydown}
      />
      <button type="button" class="cf-command-palette__close" aria-label={closeLabel} onclick={closeNow}
        ><span aria-hidden="true">×</span></button
      >
    </div>
    <div class="cf-command-palette__title" aria-live="polite">{page?.command.label ?? ""}</div>
    <!-- The input owns keyboard behavior; the list only keeps pointer use from moving focus. -->
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div
      bind:this={listElement}
      class="cf-command-palette__list"
      id={listId}
      role="listbox"
      aria-label={label}
      hidden={empty}
      onmousedown={(event) => event.preventDefault()}
    >
      {#each visibleGroups as { group, labelId, commands } (labelId)}
        <div class="cf-command-palette__group" role="group" aria-labelledby={labelId}>
          <div class="cf-command-palette__group-label" id={labelId}>{group.label}</div>
          {#each commands as { command, id: itemId } (command.id)}
            {@const itemProps = {
              class: "cf-command-palette__item",
              id: itemId,
              role: "option",
              tabindex: -1,
              "aria-selected": itemId === active?.id,
              "aria-disabled": command.disabled || undefined,
              "data-active": itemId === active?.id ? "" : undefined,
              onclick: (event: MouseEvent) => select(command, itemId, event),
              onpointermove: () => {
                if (!command.disabled && itemId !== active?.id) activeId = itemId;
              },
            } as const}
            {#if command.href === undefined || command.groups}
              <button type="button" {...itemProps}>{@render itemContent(command)}</button>
            {:else}
              <a href={command.href} {...itemProps}>{@render itemContent(command)}</a>
            {/if}
          {/each}
        </div>
      {/each}
    </div>
    <div class="cf-command-palette__status" role="status">{status}</div>
  </div>
</dialog>
