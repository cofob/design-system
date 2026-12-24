<script lang="ts">
  import { tick, untrack, type Snippet } from "svelte";
  import type { HTMLSelectAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx, keepServerState, onFormReset } from "../internal.js";
  import type { DensityProps, SelectOption, Size } from "../types.js";

  interface Props extends Omit<HTMLSelectAttributes, "children" | "size" | "value">, DensityProps {
    value?: string;
    defaultValue?: string;
    label?: string;
    description?: string;
    error?: string;
    placeholder?: string;
    options?: SelectOption[];
    size?: Size;
    children?: Snippet;
  }

  const generatedId = $props.id();

  let {
    placeholder,
    defaultValue,
    // An empty string would leave a select without a matching option blank instead of on its first option.
    value = $bindable(defaultValue ?? (placeholder ? "" : undefined)),
    label,
    description,
    error: ownError,
    options = [],
    size = "md",
    density,
    children,
    class: className,
    id,
    required = false,
    disabled = false,
    "aria-describedby": consumerDescribedBy,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));

  const selectId = $derived(id ?? `cf-select-${generatedId}`);
  const descriptionId = $derived(`${selectId}-description`);
  const errorId = $derived(`${selectId}-error`);
  const describedBy = $derived(
    [consumerDescribedBy, error ? errorId : description ? descriptionId : undefined]
      .filter(Boolean)
      .join(" ") || undefined,
  );
  const initialValue = untrack(() => value);
  let select: HTMLSelectElement;

  keepServerState(
    untrack(() => selectId),
    () => select,
    (element) => {
      const initial = element.querySelector<HTMLOptionElement>("option[selected]");
      return initial && !initial.selected ? element.value : undefined;
    },
    (selected) => {
      if (selected !== undefined) value = selected;
    },
  );

  $effect(() =>
    onFormReset(
      () => select.form,
      async () => {
        if (initialValue === undefined) return;
        value = initialValue;
        await tick();
        // The browser selected its own default, which Svelte does not observe.
        select.value = initialValue;
      },
    ),
  );
</script>

<div class="cf-field" data-density={density} data-invalid={Boolean(error) || undefined}>
  {#if label}<label class="cf-field__label" for={selectId}
      >{label}{#if required}<span class="cf-field__required" aria-hidden="true">*</span>{/if}</label
    >{/if}
  <span
    class={cx("cf-select", className)}
    data-size={size}
    data-invalid={Boolean(error) || undefined}
    data-disabled={disabled || undefined}
  >
    <select
      bind:this={select}
      bind:value
      id={selectId}
      {required}
      {disabled}
      aria-invalid={error ? "true" : undefined}
      aria-describedby={describedBy}
      {...rest}
    >
      {#if placeholder}<option value="" disabled>{placeholder}</option>{/if}
      {#each options as option (option.value)}
        <option value={option.value} disabled={option.disabled}>{option.label}</option>
      {/each}
      {@render children?.()}
    </select>
  </span>
  {#if error}<span id={errorId} class="cf-field__error" role="alert">{error}</span>{:else if description}<span
      id={descriptionId}
      class="cf-field__description">{description}</span
    >{/if}
</div>
