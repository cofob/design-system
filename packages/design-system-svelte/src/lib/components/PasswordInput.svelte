<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { hidePasswordOnSubmit, setPasswordVisible } from "@cofob/design-system-css";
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
    /** Accessible name of the button. Its pressed state says if the text is visible. */
    toggleLabel?: string;
  }

  let {
    defaultValue,
    value = $bindable(defaultValue ?? ""),
    autocomplete = "current-password",
    size = "md",
    toggleLabel = "Show password",
    onValueChange,
    class: className,
    disabled = false,
    oninput,
    ...rest
  }: Props = $props();

  let visible = $state(false);
  let toggle = $state<HTMLButtonElement>();
  const getInput = () => toggle?.closest(".cf-input")?.querySelector("input");

  $effect(() => {
    const input = getInput();
    if (input) return hidePasswordOnSubmit(input, () => (visible = false));
  });
</script>

<TextField
  autocapitalize="none"
  spellcheck={false}
  {...rest}
  type={visible ? "text" : "password"}
  {autocomplete}
  class={cx("cf-password-input", className)}
  {disabled}
  {defaultValue}
  bind:value
  {size}
  oninput={(event) => {
    oninput?.(event);
    if (!event.defaultPrevented) onValueChange?.(event.currentTarget.value);
  }}
>
  {#snippet trailing()}
    <!-- A pressed pointer would move the focus from the input to the button. -->
    <button
      bind:this={toggle}
      type="button"
      class="cf-input__action"
      aria-label={toggleLabel}
      aria-pressed={visible}
      {disabled}
      onmousedown={(event) => event.preventDefault()}
      onclick={() => {
        const input = getInput();
        if (input) setPasswordVisible(input, !visible);
        visible = !visible;
      }}
    ></button>
  {/snippet}
</TextField>
