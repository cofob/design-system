<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import type { DensityProps, Size } from "../types.js";
  import TextField from "./TextField.svelte";

  interface Props
    extends Omit<HTMLInputAttributes, "children" | "type" | "size" | "value" | "defaultValue">, DensityProps {
    /** ISO date such as `2026-08-01`. An empty string is an empty field. */
    value?: string;
    defaultValue?: string;
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    min?: string;
    max?: string;
    onValueChange?: (value: string) => void;
  }

  let {
    defaultValue,
    value = $bindable(defaultValue ?? ""),
    size = "md",
    onValueChange,
    oninput,
    ...rest
  }: Props = $props();
</script>

<TextField
  {...rest}
  type="date"
  {defaultValue}
  bind:value
  {size}
  oninput={(event) => {
    oninput?.(event);
    if (!event.defaultPrevented) onValueChange?.(event.currentTarget.value);
  }}
/>
