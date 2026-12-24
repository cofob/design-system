<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { clearSearchField, handleSearchFieldKey } from "@cofob/design-system-css";
  import { cx } from "../internal.js";
  import type { DensityProps, Size } from "../types.js";
  import TextField from "./TextField.svelte";

  interface Props
    extends Omit<HTMLInputAttributes, "children" | "type" | "size" | "value" | "defaultValue">, DensityProps {
    value?: string;
    defaultValue?: string;
    label?: string;
    description?: string;
    error?: string;
    size?: Size;
    onValueChange?: (value: string) => void;
    /** Receives the text when the user presses Enter. A form around the field is still submitted. */
    onSearch?: (value: string) => void;
    /** Accessible name of the clear button. */
    clearLabel?: string;
  }

  let {
    defaultValue,
    value = $bindable(defaultValue ?? ""),
    size = "md",
    clearLabel = "Clear search",
    onValueChange,
    onSearch,
    placeholder,
    class: className,
    oninput,
    onkeydown,
    ...rest
  }: Props = $props();
</script>

<!-- CSS hides the clear button of an empty field with :placeholder-shown, which needs a placeholder. -->
<TextField
  enterkeyhint="search"
  {...rest}
  type="search"
  placeholder={placeholder || " "}
  class={cx("cf-search-field", className)}
  {defaultValue}
  bind:value
  {size}
  oninput={(event) => {
    oninput?.(event);
    if (!event.defaultPrevented) onValueChange?.(event.currentTarget.value);
  }}
  onkeydown={(event) => {
    onkeydown?.(event);
    if (!event.defaultPrevented) handleSearchFieldKey(event, onSearch);
  }}
>
  {#snippet leading()}<span class="cf-search-field__icon" aria-hidden="true"></span>{/snippet}
  {#snippet trailing()}
    <button
      type="button"
      class="cf-input__action"
      aria-label={clearLabel}
      onclick={(event) => {
        const input = event.currentTarget.closest(".cf-input")?.querySelector("input");
        if (!input) return;
        clearSearchField(input);
        input.focus();
      }}
    ></button>
  {/snippet}
</TextField>
