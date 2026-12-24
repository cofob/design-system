<script lang="ts" generics="Multiple extends boolean = false">
  import type { HTMLAttributes, HTMLInputAttributes } from "svelte/elements";
  import { onDestroy, untrack } from "svelte";
  import {
    comboboxLabels,
    createOptionsLoader,
    groupComboboxOptions,
    type ComboboxLabels,
    type ComboboxOption,
    type OptionsLoadState,
  } from "@cofob/design-system-css";
  import ChipsControl from "../ChipsControl.svelte";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "onchange">, DensityProps {
    label: string;
    /** With `loadOptions`, the options for empty text. */
    options?: readonly ComboboxOption[];
    /** Loads the options while the user types. */
    loadOptions?: (query: string, signal: AbortSignal) => Promise<readonly ComboboxOption[]>;
    multiple?: Multiple;
    value?: Multiple extends true ? readonly string[] : string;
    defaultValue?: Multiple extends true ? readonly string[] : string;
    inputValue?: string;
    defaultInputValue?: string;
    name?: string;
    placeholder?: string;
    hint?: string;
    disabled?: boolean;
    required?: boolean;
    clearable?: boolean;
    noResultsLabel?: string;
    labels?: Partial<ComboboxLabels>;
    inputProps?: Omit<HTMLInputAttributes, "value" | "name">;
    onValueChange?: Multiple extends true
      ? (value: string[], options: ComboboxOption[]) => void
      : (value: string, option: ComboboxOption) => void;
    onInputValueChange?: (value: string) => void;
  }

  type Value = NonNullable<Props["value"]>;

  let {
    label,
    options = [],
    loadOptions,
    multiple = false as Multiple,
    defaultValue = (multiple ? [] : "") as Value,
    value = $bindable(defaultValue),
    defaultInputValue,
    inputValue = $bindable(
      defaultInputValue ?? options.find((option) => option.value === value)?.label ?? "",
    ),
    name,
    placeholder,
    hint,
    disabled = false,
    required = false,
    clearable = false,
    noResultsLabel = "No results found",
    labels,
    inputProps = {},
    onValueChange,
    onInputValueChange,
    density,
    class: className,
    onfocusout,
    ...rest
  }: Props = $props();

  const generatedId = $props.id();
  const inputId = $derived(inputProps.id ?? `cf-combobox-${generatedId}`);
  const listboxId = $derived(`${inputId}-listbox`);
  const labelId = $derived(`${inputId}-label`);
  const formError = getFormError();
  const error = $derived(formError(name));
  const errorId = $derived(`${inputId}-error`);
  const hintId = $derived(hint && !error ? `${inputId}-hint` : undefined);
  let open = $state(false);
  let activeIndex = $state(0);
  let input: HTMLInputElement;
  let listbox: HTMLDivElement;
  const initialValue = untrack(() => value);
  const initialInputValue = untrack(() => inputValue);
  let syncedValue = initialValue;
  let loadState = $state<OptionsLoadState>("idle");
  let loadedOptions = $state.raw<readonly ComboboxOption[]>([]);
  // Selected options keep their labels when other options replace them.
  let chosen = $state.raw<readonly ComboboxOption[]>([]);
  let notice = $state("");
  let focusSilently = false;

  const texts = $derived({ ...comboboxLabels, ...labels });
  const values = $derived((typeof value === "string" ? [] : value) as readonly string[]);
  const available = $derived(loadOptions && loadState !== "idle" ? loadedOptions : options);
  const selectedOption = $derived(
    multiple
      ? undefined
      : loadOptions
        ? findOption(value as string)
        : options.find((option) => option.value === value),
  );
  const filteredOptions = $derived.by(() => {
    const query = inputValue.trim().toLocaleLowerCase();
    if (!query || selectedOption?.label === inputValue || available !== options) return available;
    return available.filter((option) =>
      `${option.label} ${option.description ?? ""}`.toLocaleLowerCase().includes(query),
    );
  });
  const optionGroups = $derived(groupComboboxOptions(filteredOptions));
  const enabledOptions = $derived(
    optionGroups.flatMap((group) => group.options).filter((option) => !option.disabled),
  );
  const activeOption = $derived(
    enabledOptions[Math.min(activeIndex, Math.max(0, enabledOptions.length - 1))],
  );

  // Before the first search there can be no options to show.
  const expanded = $derived(open && !(loadOptions && loadState === "idle" && options.length === 0));
  const message = $derived(
    loadState === "loading" ? texts.loading : loadState === "error" ? texts.loadError : noResultsLabel,
  );
  const searching = $derived(inputValue.trim() !== "" && inputValue !== selectedOption?.label);
  const status = $derived.by(() => {
    if (notice || !expanded || !searching) return notice;
    return filteredOptions.length ? texts.results(filteredOptions.length) : message;
  });
  const locked = $derived(Boolean(disabled || inputProps.readonly));
  const clearId = $derived(`${inputId}-clear`);

  const loader = createOptionsLoader<ComboboxOption>({
    load: async (text, signal) => (await loadOptions?.(text, signal)) ?? [],
    onChange(state, nextOptions) {
      loadState = state;
      loadedOptions = nextOptions;
      activeIndex = 0;
    },
  });
  onDestroy(() => loader.destroy());

  function search(text: string) {
    if (loadOptions) loader.search(text);
  }

  function findOption(entry: string) {
    return [available, options, chosen].flat().find((option) => option.value === entry);
  }

  const labelOf = (entry: string) => findOption(entry)?.label ?? entry;
  const optionId = (option: ComboboxOption) => `${listboxId}-${available.indexOf(option)}`;

  function report(next: string | string[], option: ComboboxOption | ComboboxOption[]) {
    (
      onValueChange as ((value: typeof next, option: ComboboxOption | ComboboxOption[]) => void) | undefined
    )?.(next, option);
  }

  function changeValues(next: string[], announcement: string) {
    value = next as readonly string[] as Value;
    notice = announcement;
    report(
      [...next],
      next.map((entry) => findOption(entry) ?? { value: entry, label: entry }),
    );
  }

  function removeValue(entry: string) {
    const announcement = texts.removed(labelOf(entry));
    changeValues(
      values.filter((candidate) => candidate !== entry),
      announcement,
    );
  }

  function focusInput() {
    focusSilently = true;
    input.focus();
    focusSilently = false;
  }

  function clear() {
    setInputValue("");
    search("");
    open = false;
    focusInput();
    if (multiple) {
      if (values.length) changeValues([], texts.removed(values.map(labelOf).join(", ")));
    } else if (value !== "") {
      value = "" as Value;
      syncedValue = "" as Value;
      report("", { value: "", label: "" });
    }
  }

  function setInputValue(next: string) {
    if (inputValue === next) return;
    inputValue = next;
    onInputValueChange?.(next);
  }

  $effect(() => {
    if (multiple || value === syncedValue) return;
    syncedValue = value;
    untrack(() => setInputValue(selectedOption?.label ?? ""));
  });

  // Scroll only the listbox, so highlighting an option never moves the page.
  $effect(() => {
    if (!expanded || !activeOption) return;
    const option = document.getElementById(optionId(activeOption));
    if (!option) return;
    const bottom = option.offsetTop + option.offsetHeight;
    if (option.offsetTop < listbox.scrollTop) listbox.scrollTop = option.offsetTop;
    else if (bottom > listbox.scrollTop + listbox.clientHeight)
      listbox.scrollTop = bottom - listbox.clientHeight;
  });

  $effect(() =>
    onFormReset(
      () => input.form,
      () => {
        notice = "";
        search("");
        open = false;
        if (multiple) {
          const initial = initialValue as string[];
          setInputValue(initialInputValue);
          if (initial.length !== values.length || initial.some((entry) => !values.includes(entry)))
            changeValues(initial, "");
          return;
        }
        const changed = value !== initialValue;
        value = initialValue;
        syncedValue = initialValue;
        setInputValue(initialInputValue);
        input.value = initialInputValue;
        if (changed) report(value as string, selectedOption ?? { value: value as string, label: "" });
      },
    ),
  );

  function choose(option: ComboboxOption) {
    if (option.disabled) return;
    if (loadOptions || multiple) chosen = [...chosen.filter((entry) => entry.value !== option.value), option];
    if (multiple) {
      if (values.includes(option.value)) removeValue(option.value);
      else changeValues([...values, option.value], texts.added(option.label));
      setInputValue("");
      search("");
      // The list shows all options again.
      activeIndex = Math.max(
        0,
        enabledOptions.findIndex((entry) => entry.value === option.value),
      );
      return;
    }
    value = option.value as Value;
    syncedValue = value;
    setInputValue(option.label);
    report(option.value, option);
    open = false;
  }

  function openAtSelection(fallback: "first" | "last" = "first") {
    if (loadState === "error") search(inputValue);
    const selected = selectedOption?.value;
    const selectedIndex =
      selected === undefined ? -1 : enabledOptions.findIndex((option) => option.value === selected);
    activeIndex =
      selectedIndex >= 0 ? selectedIndex : fallback === "first" ? 0 : Math.max(0, enabledOptions.length - 1);
    open = true;
  }

  function move(offset: number) {
    if (enabledOptions.length === 0) return;
    open = true;
    activeIndex =
      (((activeIndex + offset) % enabledOptions.length) + enabledOptions.length) % enabledOptions.length;
  }

  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    inputProps.oninput?.(event);
    if (event.defaultPrevented) return;
    inputValue = event.currentTarget.value;
    notice = "";
    onInputValueChange?.(inputValue);
    search(inputValue);
    if (!multiple && inputValue === "" && value !== "" && !options.some((option) => option.value === "")) {
      value = "" as Value;
      syncedValue = "" as Value;
      report("", { value: "", label: "" });
    }
    activeIndex = 0;
    open = true;
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    inputProps.onkeydown?.(event);
    if (event.defaultPrevented) return;
    // Enter and arrows belong to the IME while it composes text.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (open) move(event.key === "ArrowDown" ? 1 : -1);
      else openAtSelection(event.key === "ArrowDown" ? "first" : "last");
    } else if (event.key === "Home" && expanded) {
      event.preventDefault();
      activeIndex = 0;
    } else if (event.key === "End" && expanded) {
      event.preventDefault();
      activeIndex = Math.max(0, enabledOptions.length - 1);
    } else if (event.key === "Enter" && expanded && activeOption) {
      event.preventDefault();
      choose(activeOption);
    } else if (event.key === "Enter" && expanded && loadState === "loading") {
      // The user waits for the options, not for the form.
      event.preventDefault();
    } else if (event.key === "Escape" && expanded) {
      event.preventDefault();
      open = false;
    } else if (event.key === "Tab") {
      open = false;
    } else if (event.key === "Backspace" && inputValue === "" && !locked && !event.repeat) {
      const last = values.at(-1);
      if (last !== undefined) removeValue(last);
    }
  }
</script>

{#snippet field()}
  <!-- With several values the input holds only the search text, so the chips satisfy `required`. -->
  <input
    {...inputProps}
    bind:this={input}
    id={inputId}
    class={cx(multiple ? "cf-chips__input" : "cf-input", "cf-combobox__input", inputProps.class)}
    role="combobox"
    autocomplete="off"
    aria-autocomplete="list"
    aria-controls={listboxId}
    aria-expanded={expanded}
    aria-activedescendant={expanded && activeOption ? optionId(activeOption) : undefined}
    aria-invalid={error ? "true" : inputProps["aria-invalid"]}
    aria-describedby={[inputProps["aria-describedby"], error ? errorId : hintId].filter(Boolean).join(" ") ||
      undefined}
    data-cf-field-name={name}
    {placeholder}
    value={inputValue}
    {disabled}
    required={required && values.length === 0}
    aria-required={(multiple && required) || undefined}
    onfocus={(event) => {
      inputProps.onfocus?.(event);
      if (!event.defaultPrevented && !disabled && !focusSilently) openAtSelection();
    }}
    onclick={(event) => {
      inputProps.onclick?.(event);
      if (!event.defaultPrevented && !open) openAtSelection();
    }}
    oninput={handleInput}
    onkeydown={handleKeydown}
  />
  {#if clearable && !locked && (inputValue !== "" || value.length > 0)}
    <button
      type="button"
      class="cf-combobox__clear"
      id={clearId}
      aria-label={texts.clear}
      aria-labelledby={`${clearId} ${labelId}`}
      onclick={clear}>×</button
    >
  {/if}
{/snippet}

{#snippet renderOption(option: ComboboxOption)}
  {@const enabledIndex = enabledOptions.indexOf(option)}
  <!-- svelte-ignore a11y_click_events_have_key_events (keyboard selection is handled by the input) -->
  <div
    class="cf-combobox__option"
    id={optionId(option)}
    role="option"
    tabindex="-1"
    aria-selected={multiple ? values.includes(option.value) : option.value === value}
    aria-disabled={option.disabled || undefined}
    data-active={enabledIndex >= 0 && option === activeOption ? true : undefined}
    onclick={() => choose(option)}
    onpointermove={() => {
      if (enabledIndex >= 0) activeIndex = enabledIndex;
    }}
  >
    <span>{option.label}</span>
    {#if option.description}<span class="cf-combobox__option-description">{option.description}</span>{/if}
  </div>
{/snippet}

<div
  class={cx("cf-combobox", className)}
  data-density={density}
  data-state={expanded ? "open" : "closed"}
  data-value={(!multiple && value) || undefined}
  onfocusout={(event) => {
    onfocusout?.(event);
    if (event.defaultPrevented || event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    open = false;
    if (
      multiple ? inputValue !== "" : value !== "" && selectedOption && inputValue !== selectedOption.label
    ) {
      setInputValue(selectedOption?.label ?? "");
      search("");
    }
  }}
  {...rest}
>
  <label class="cf-combobox__label" id={labelId} for={inputId}>{label}</label>
  {#if multiple}
    <ChipsControl
      class="cf-combobox__input-wrap cf-chips"
      items={values.map((entry) => ({ value: entry, label: labelOf(entry) }))}
      {labelId}
      removeLabel={texts.remove}
      disabled={locked}
      onRemove={(entry) => {
        open = false;
        removeValue(entry);
      }}
      {focusInput}
    >
      {@render field()}
    </ChipsControl>
  {:else}
    <div class="cf-combobox__input-wrap">{@render field()}</div>
  {/if}
  {#if name}
    {#each multiple ? values : [value as string] as entry, index (multiple ? entry : index)}
      <input type="hidden" {name} value={entry} {disabled} />
    {/each}
  {/if}
  {#if error}
    <div class="cf-field__error" id={errorId} role="alert">{error}</div>
  {:else if hint}
    <div class="cf-combobox__hint" id={hintId}>{hint}</div>
  {/if}
  <!-- Preventing mousedown keeps focus in the input while the listbox is clicked or its scrollbar is dragged. -->
  <div
    bind:this={listbox}
    class="cf-combobox__listbox"
    id={listboxId}
    role="listbox"
    tabindex="-1"
    aria-labelledby={labelId}
    aria-multiselectable={multiple || undefined}
    hidden={!expanded}
    onmousedown={(event) => event.preventDefault()}
  >
    {#if filteredOptions.length}
      {#each optionGroups as group, index (group.label)}
        {#if group.label === undefined}
          {#each group.options as option (option.value)}{@render renderOption(option)}{/each}
        {:else}
          <div class="cf-combobox__group" role="group" aria-labelledby={`${listboxId}-group-${index}`}>
            <div class="cf-combobox__group-label" id={`${listboxId}-group-${index}`}>{group.label}</div>
            {#each group.options as option (option.value)}{@render renderOption(option)}{/each}
          </div>
        {/if}
      {/each}
    {:else}
      <!-- A listbox must contain an option. -->
      <div class="cf-combobox__empty" role="option" tabindex="-1" aria-disabled="true" aria-selected="false">
        {message}
      </div>
    {/if}
  </div>
  <span class="cf-visually-hidden" aria-live="polite">{status}</span>
</div>
