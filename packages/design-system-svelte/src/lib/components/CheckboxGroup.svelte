<script lang="ts">
  import { untrack } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import { clearFormErrors, getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import type { CheckboxOption, DensityProps } from "../types.js";

  interface Props extends Omit<HTMLFieldsetAttributes, "children">, DensityProps {
    name: string;
    label: string;
    options?: readonly CheckboxOption[];
    value?: readonly string[];
    defaultValue?: readonly string[];
    description?: string;
    error?: string;
    orientation?: "horizontal" | "vertical";
    /** Smallest width of a column. Vertical options then fill as many columns as there is space for. */
    minColumnWidth?: string;
    children?: Snippet;
    onValueChange?: (value: string[]) => void;
  }

  const generatedId = $props.id();

  let {
    name,
    label,
    options = [],
    defaultValue = [],
    value = $bindable(defaultValue),
    description,
    error: ownError,
    orientation = "vertical",
    minColumnWidth,
    children,
    onValueChange,
    onchange,
    density,
    class: className,
    style,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const groupStyle = $derived(
    minColumnWidth
      ? [`--cf-checkbox-group-min-column:${minColumnWidth}`, style].filter(Boolean).join(";")
      : (style ?? undefined),
  );
  const formError = getFormError();
  // The group shows the error of its name, not each checkbox.
  clearFormErrors();
  const error = $derived(ownError || formError(name));

  const descriptionId = `cf-checkbox-group-${generatedId}-description`;
  const errorId = `cf-checkbox-group-${generatedId}-error`;
  const initialValue = untrack(() => value);
  let fieldset: HTMLFieldSetElement;

  function groupInputs() {
    return Array.from(fieldset.querySelectorAll<HTMLInputElement>("input[type='checkbox']")).filter(
      (input) => input.name === name,
    );
  }

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLFieldSetElement }) {
    onchange?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLInputElement;
    if (target.type !== "checkbox" || target.name !== name) return;
    const inputs = groupInputs();
    const rendered = new Set(inputs.map((input) => input.value));
    // Selected values without a rendered option, such as filtered ones, stay selected.
    const next = [
      ...value.filter((entry) => !rendered.has(entry)),
      ...inputs.flatMap((input) => (input.checked ? [input.value] : [])),
    ];
    value = next;
    onValueChange?.(next);
  }

  $effect(() =>
    onFormReset(
      () => fieldset.form,
      () => {
        const changed =
          value.length !== initialValue.length || value.some((entry) => !initialValue.includes(entry));
        value = initialValue;
        for (const input of groupInputs()) input.checked = initialValue.includes(input.value);
        if (changed) onValueChange?.([...initialValue]);
      },
    ),
  );
</script>

<fieldset
  bind:this={fieldset}
  class={cx("cf-checkbox-group", className)}
  data-density={density}
  data-orientation={orientation}
  data-invalid={Boolean(error) || undefined}
  style={groupStyle}
  aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
    .filter(Boolean)
    .join(" ") || undefined}
  {...rest}
  onchange={handleChange}
>
  <legend class="cf-checkbox-group__legend">{label}</legend>
  {#if description}<div class="cf-checkbox-group__description" id={descriptionId}>{description}</div>{/if}
  <div class="cf-checkbox-group__options">
    {#each options as option (option.value)}
      <label class="cf-checkbox" data-size="md" data-disabled={option.disabled || undefined}>
        <input
          type="checkbox"
          {name}
          value={option.value}
          disabled={option.disabled}
          checked={value.includes(option.value)}
        />
        <span class="cf-checkbox__control" aria-hidden="true"></span>
        <span class="cf-checkbox__content">
          <span class="cf-checkbox__label">{option.label}</span>
          {#if option.description}<span class="cf-checkbox__description">{option.description}</span>{/if}
        </span>
      </label>
    {/each}
    {@render children?.()}
  </div>
  {#if error}<div class="cf-checkbox-group__error" id={errorId} role="alert">{error}</div>{/if}
</fieldset>
