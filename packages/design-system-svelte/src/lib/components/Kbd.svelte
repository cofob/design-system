<script lang="ts">
  import {
    getKeyboardLabel,
    getShortcutKeys,
    getShortcutSeparator,
    isApplePlatform,
  } from "@cofob/design-system-css";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAttributes<HTMLElement>, DensityProps {
    /** Keys pressed together, in order. Use `children` for a single plain key. */
    keys?: readonly string[];
    /** Keys in the form `mod+d`. `mod` is Command on Apple platforms and Control elsewhere. */
    shortcut?: string;
    /** Text between the keys. */
    separator?: string;
    /** Replaces the generated text that assistive technology reads. */
    label?: string;
    children?: Snippet;
  }

  let {
    keys: names,
    shortcut,
    separator: customSeparator,
    label,
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();

  // The server and the first client render have the keys of other platforms.
  let apple = $state(false);
  onMount(() => {
    apple = isApplePlatform();
  });
  const separator = $derived(customSeparator ?? getShortcutSeparator(shortcut ?? ""));
  const keys = $derived(shortcut === undefined ? names : getShortcutKeys(shortcut, apple));
</script>

{#if keys}
  <kbd class={cx("cf-kbd", className)} data-density={density} data-combination="true" {...rest}
    ><span class="cf-visually-hidden">{label ?? getKeyboardLabel(keys, separator)}</span><span
      class="cf-kbd__keys"
      aria-hidden="true"
      >{#each keys as key, index (index)}{#if index > 0}<span class="cf-kbd__separator">{separator}</span
          >{/if}<kbd class="cf-kbd__key">{key}</kbd>{/each}</span
    ></kbd
  >
{:else}
  <kbd class={cx("cf-kbd", className)} data-density={density} {...rest}
    >{#if label}<span class="cf-visually-hidden">{label}</span><span aria-hidden="true"
        >{@render children?.()}</span
      >{:else}{@render children?.()}{/if}</kbd
  >
{/if}
