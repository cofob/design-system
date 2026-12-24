<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import type { HTMLFormAttributes, HTMLTextareaAttributes } from "svelte/elements";
  import {
    createFileDropController,
    createSuggestionsController,
    handleFormattingKey,
    isSendKey,
    suggestionResultsLabel,
    type SuggestionsController,
    type SuggestionsState,
  } from "@cofob/design-system-css";
  import { cx, keepServerState } from "../internal.js";
  import type { DensityProps, MessageSuggestion, MessageSuggestions } from "../types.js";

  interface Props extends Omit<HTMLFormAttributes, "children">, DensityProps {
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /**
     * Receives the message without spaces around it. The field is cleared after that. Return a promise to show
     * the pending state until it settles. The text stays if the result is false or the promise rejects.
     */
    onSend?: (message: string) => boolean | void | Promise<boolean | void>;
    /** Also sends a message without text, for example one that has only attachments. */
    allowEmpty?: boolean;
    pending?: boolean;
    disabled?: boolean;
    label?: string;
    sendLabel?: string;
    placeholder?: string;
    name?: string;
    error?: string;
    /** Buttons before the send button. */
    actions?: Snippet;
    /** Content above the text, such as a MessageQuote or an AttachmentList. */
    header?: Snippet;
    /** Receives files that the person pastes, or drops on the composer or on the Panel around it. */
    onFiles?: (files: File[]) => void;
    /** Shortcuts for bold, italic, strikethrough, and code add Markdown marks to the text. */
    formatting?: boolean;
    /** Lists that open while the person types a word that starts with a sign, such as @ for people. */
    suggestions?: readonly MessageSuggestions[];
    /** Announces the number of suggestions. */
    resultsLabel?: (count: number) => string;
    /** The textarea, for a binding. */
    input?: HTMLTextAreaElement | undefined;
    inputProps?: Omit<
      HTMLTextareaAttributes,
      "value" | "defaultValue" | "disabled" | "name" | "placeholder" | "children"
    >;
  }

  const generatedId = $props.id();

  let {
    defaultValue = "",
    value = $bindable(defaultValue),
    onValueChange,
    onSend,
    allowEmpty = false,
    pending = false,
    disabled = false,
    label = "Message",
    sendLabel = "Send",
    placeholder = label,
    name = "message",
    error,
    actions,
    header,
    onFiles,
    formatting = false,
    suggestions,
    resultsLabel = suggestionResultsLabel,
    input = $bindable(),
    inputProps = {},
    density,
    class: className,
    onsubmit,
    onreset,
    ...rest
  }: Props = $props();

  let sending = $state(false);
  const initialValue = untrack(() => value);
  const errorId = $derived(error ? `cf-message-composer-${generatedId}-error` : undefined);
  const busy = $derived(pending || sending);
  const canSend = $derived(!busy && !disabled && (allowEmpty || value.trim() !== ""));

  let form: HTMLFormElement;
  const takesFiles = $derived(onFiles !== undefined && !disabled);
  $effect(() => {
    if (!takesFiles) return;
    const controller = createFileDropController(form, (files) => onFiles?.(files));
    return () => controller.destroy();
  });

  let popup = $state<HTMLDivElement>();
  let found = $state.raw<SuggestionsState<MessageSuggestion> | null>(null);
  let controller: SuggestionsController | undefined;
  const listId = `cf-message-composer-${generatedId}-suggestions`;

  $effect(() => {
    if (!input || !popup) return;
    const current = createSuggestionsController<MessageSuggestion>(input, popup, {
      getSuggestions: () => suggestions ?? [],
      onChange: (state) => (found = state),
    });
    controller = current;
    return () => {
      current.destroy();
      found = null;
    };
  });
  $effect(() => {
    void found;
    controller?.update();
  });

  function setValue(next: string) {
    if (next === value) return;
    value = next;
    onValueChange?.(next);
  }

  const inputId = $derived(inputProps.id ?? `cf-message-composer-${generatedId}-input`);
  // The person can type before Svelte runs.
  keepServerState(
    untrack(() => inputId),
    () => input,
    (element) => (element.value === element.defaultValue ? undefined : element.value),
    (typed) => {
      if (typed !== undefined) setValue(typed);
    },
  );

  type FormEvent = SubmitEvent & { currentTarget: EventTarget & HTMLFormElement };

  async function send(event: FormEvent) {
    if (!canSend) {
      event.preventDefault();
      return;
    }
    onsubmit?.(event);
    if (event.defaultPrevented || !onSend) return;
    event.preventDefault();
    const form = event.currentTarget;
    let result = onSend(value.trim());
    if (result instanceof Promise) {
      sending = true;
      try {
        result = await result;
      } finally {
        sending = false;
      }
    }
    if (result === false) return;
    setValue("");
    if (form.contains(document.activeElement)) input?.focus();
  }
</script>

{#snippet content(part: string | Snippet<[MessageSuggestion]>, item: MessageSuggestion)}
  {#if typeof part === "string"}{part}{:else}{@render part(item)}{/if}
{/snippet}

<form
  {...rest}
  bind:this={form}
  class={cx("cf-message-composer", className)}
  data-density={density}
  aria-busy={busy || undefined}
  onsubmit={send}
  onreset={(event) => {
    onreset?.(event);
    // The browser restores its own default after this event.
    setTimeout(() => {
      if (event.defaultPrevented) return;
      if (input) input.value = initialValue;
      setValue(initialValue);
    });
  }}
>
  <div class="cf-message-composer__control">
    {#if header}<div class="cf-message-composer__header">{@render header()}</div>{/if}
    <textarea
      rows="1"
      required={!allowEmpty}
      aria-label={label}
      aria-invalid={error ? "true" : undefined}
      aria-autocomplete={suggestions ? "list" : undefined}
      aria-controls={found ? listId : undefined}
      aria-activedescendant={found ? `${listId}-${found.active}` : undefined}
      {...inputProps}
      bind:this={input}
      id={inputId}
      class={cx("cf-message-composer__input", inputProps.class)}
      {name}
      {placeholder}
      {disabled}
      readonly={busy || inputProps.readonly}
      {value}
      aria-describedby={[inputProps["aria-describedby"], errorId].filter(Boolean).join(" ") || undefined}
      oninput={(event) => {
        inputProps.oninput?.(event);
        if (!event.defaultPrevented) setValue(event.currentTarget.value);
      }}
      onkeydown={(event) => {
        inputProps.onkeydown?.(event);
        if (event.defaultPrevented) return;
        if (formatting && handleFormattingKey(event)) return;
        if (!isSendKey(event)) return;
        event.preventDefault();
        if (canSend) event.currentTarget.form?.requestSubmit();
      }}></textarea>
    <div class="cf-message-composer__actions">
      {@render actions?.()}
      <button
        type="submit"
        class="cf-icon-button"
        data-variant="primary"
        aria-label={sendLabel}
        title={sendLabel}
        aria-disabled={!canSend || undefined}
        {disabled}
        data-cf-message-send
        onclick={(event) => {
          if (canSend) return;
          // Without this, the browser shows its own message about the required field.
          event.preventDefault();
          input?.focus();
        }}
      >
        <span class="cf-message-composer__send-icon" aria-hidden="true"></span>
      </button>
    </div>
  </div>
  {#if suggestions}
    <div
      bind:this={popup}
      class="cf-menu cf-message-composer__suggestions"
      popover="manual"
      data-placement="top"
    >
      {#if found}
        <ul id={listId} class="cf-listbox" role="listbox" aria-label={found.label}>
          {#each found.items as item, index (item.id)}
            <li
              id={`${listId}-${index}`}
              role="option"
              class="cf-listbox__option"
              data-index={index}
              aria-selected={index === found.active}
            >
              {#if item.leading}<span class="cf-listbox__leading">{@render item.leading(item)}</span>{/if}
              <span class="cf-listbox__content">
                <span class="cf-listbox__label">{item.label}</span>
                {#if item.description}
                  <span class="cf-listbox__description">{@render content(item.description, item)}</span>
                {/if}
              </span>
              {#if item.trailing}
                <span class="cf-listbox__trailing">{@render content(item.trailing, item)}</span>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </div>
    <span class="cf-visually-hidden" aria-live="polite">{found ? resultsLabel(found.items.length) : ""}</span>
  {/if}
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{/if}
</form>
