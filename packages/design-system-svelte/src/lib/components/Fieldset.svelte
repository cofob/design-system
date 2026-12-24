<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import { getFormError } from "../form-context.js";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLFieldsetAttributes, "children">, DensityProps {
    label: string;
    description?: string;
    error?: string;
    children?: Snippet;
  }

  const generatedId = $props.id();

  let {
    label,
    description,
    error: ownError,
    children,
    density,
    class: className,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));
  const descriptionId = `cf-fieldset-${generatedId}-description`;
  const errorId = `cf-fieldset-${generatedId}-error`;
</script>

<fieldset
  class={cx("cf-fieldset", className)}
  data-density={density}
  data-invalid={Boolean(error) || undefined}
  aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
    .filter(Boolean)
    .join(" ") || undefined}
  {...rest}
>
  <legend class="cf-fieldset__legend">{label}</legend>
  {#if description}<div class="cf-fieldset__description" id={descriptionId}>{description}</div>{/if}
  {#if error}<div class="cf-fieldset__error" id={errorId} role="alert">{error}</div>{/if}
  <div class="cf-fieldset__content">{@render children?.()}</div>
</fieldset>
