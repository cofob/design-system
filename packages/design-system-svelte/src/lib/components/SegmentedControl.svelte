<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import type { DensityProps, SegmentedControlOption, Size } from "../types.js";

  interface Props extends Omit<HTMLFieldsetAttributes, "children">, DensityProps {
    label: string;
    /** Two to five short choices. Use Select or RadioGroup for more or longer ones. */
    options: readonly SegmentedControlOption[];
    /** Radio name submitted with the form. Generated when omitted. */
    name?: string;
    value?: string;
    defaultValue?: string;
    size?: Size;
    fullWidth?: boolean;
    /** Keeps the group name for assistive technology and hides it visually. */
    labelHidden?: boolean;
    onValueChange?: (value: string) => void;
  }

  const generatedId = $props.id();

  let {
    label,
    options,
    name,
    defaultValue = "",
    value = $bindable(defaultValue),
    size = "md",
    fullWidth = false,
    labelHidden = false,
    onValueChange,
    density,
    class: className,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const groupName = $derived(name ?? `cf-segmented-control-${generatedId}`);
  const formError = getFormError();
  const error = $derived(formError(name));
  const errorId = `cf-segmented-control-${generatedId}-error`;
  const initialValue = untrack(() => value);
  let fieldset: HTMLFieldSetElement;

  function choose(next: string) {
    if (value === next) return;
    value = next;
    onValueChange?.(next);
  }

  $effect(() =>
    onFormReset(
      () => fieldset.form,
      () => {
        choose(initialValue);
        for (const input of fieldset.querySelectorAll("input")) input.checked = input.value === initialValue;
      },
    ),
  );
</script>

<fieldset
  bind:this={fieldset}
  class={cx("cf-segmented-control", className)}
  data-density={density}
  data-size={size}
  data-full-width={fullWidth || undefined}
  data-invalid={Boolean(error) || undefined}
  aria-describedby={[ariaDescribedby, error ? errorId : undefined].filter(Boolean).join(" ") || undefined}
  {...rest}
>
  <legend class={cx("cf-segmented-control__legend", labelHidden && "cf-visually-hidden")}>{label}</legend>
  <div class="cf-segmented-control__options">
    {#each options as option (option.value)}
      <label class="cf-segmented-control__option">
        <input
          type="radio"
          name={groupName}
          value={option.value}
          disabled={option.disabled}
          checked={value === option.value}
          onchange={(event) => event.currentTarget.checked && choose(option.value)}
        />
        <span class="cf-segmented-control__label">{option.label}</span>
      </label>
    {/each}
  </div>
  {#if error}<div class="cf-field__error" id={errorId} role="alert">{error}</div>{/if}
</fieldset>
