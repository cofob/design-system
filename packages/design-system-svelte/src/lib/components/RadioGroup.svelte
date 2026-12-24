<script lang="ts">
  import { tick, untrack, type Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import Radio from "./Radio.svelte";
  import type { DensityProps } from "../types.js";

  interface RadioOption {
    value: string;
    label: string;
    description?: string | undefined;
    disabled?: boolean | undefined;
  }

  interface Props extends Omit<HTMLFieldsetAttributes, "children" | "onchange">, DensityProps {
    name: string;
    label: string;
    options?: readonly RadioOption[];
    value?: string;
    defaultValue?: string;
    description?: string;
    error?: string;
    orientation?: "horizontal" | "vertical";
    children?: Snippet;
    onValueChange?: (value: string) => void;
  }

  let {
    name,
    label,
    options = [],
    defaultValue = "",
    value = $bindable(defaultValue),
    description,
    error: ownError,
    orientation = "vertical",
    children,
    onValueChange,
    density,
    class: className,
    disabled = false,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(name));

  const generatedId = $props.id();
  const descriptionId = `${generatedId}-description`;
  const errorId = `${generatedId}-error`;
  const initialValue = untrack(() => value);
  let fieldset: HTMLFieldSetElement;

  function groupRadios() {
    return Array.from(fieldset.querySelectorAll<HTMLInputElement>("input[type='radio']")).filter(
      (radio) => radio.name === name,
    );
  }

  $effect(() =>
    onFormReset(
      () => fieldset.form,
      async () => {
        // A Radio in `children` has its own default, which the browser has restored.
        const own = groupRadios().find(
          (radio) => radio.checked && !options.some((option) => option.value === radio.value),
        );
        choose(own?.value ?? initialValue);
        await tick();
        // The browser restored its own defaults, which Svelte does not observe.
        for (const radio of groupRadios()) radio.checked = radio.value === value;
      },
    ),
  );

  function choose(next: string) {
    if (value === next) return;
    value = next;
    onValueChange?.(next);
  }

  // Also covers a Radio in `children`.
  function handleChange(event: Event) {
    if (event.defaultPrevented) return;
    const target = event.target as HTMLInputElement;
    if (target.type === "radio" && target.name === name && target.checked) choose(target.value);
  }
</script>

<!-- `aria-invalid` is the same as in React. -->
<!-- svelte-ignore a11y_role_supports_aria_props_implicit -->
<fieldset
  bind:this={fieldset}
  class={cx("cf-radio-group", className)}
  data-density={density}
  data-orientation={orientation}
  data-invalid={error ? true : undefined}
  aria-invalid={error ? "true" : undefined}
  aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
    .filter(Boolean)
    .join(" ") || undefined}
  {disabled}
  {...rest}
  onchange={handleChange}
>
  <legend class="cf-radio-group__legend">{label}</legend>
  {#if description}<div class="cf-radio-group__description" id={descriptionId}>{description}</div>{/if}
  <div class="cf-radio-group__options">
    {#each options as option (option.value)}
      <Radio
        {name}
        value={option.value}
        label={option.label}
        description={option.description}
        disabled={option.disabled}
        checked={value === option.value}
      />
    {/each}
    {@render children?.()}
  </div>
  {#if error}<div class="cf-radio-group__error" id={errorId} role="alert">{error}</div>{/if}
</fieldset>
