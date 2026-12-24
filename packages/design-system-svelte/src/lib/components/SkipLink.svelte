<script lang="ts">
  import { followSkipLink } from "@cofob/design-system-css";
  import type { HTMLAnchorAttributes } from "svelte/elements";
  import type { Snippet } from "svelte";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends HTMLAnchorAttributes, DensityProps {
    children?: Snippet;
  }

  let { href = "#main-content", children, density, class: className, onclick, ...rest }: Props = $props();
</script>

<a
  {href}
  class={cx("cf-skip-link", className)}
  data-density={density}
  {...rest}
  onclick={(event) => {
    onclick?.(event);
    followSkipLink(event);
  }}
>
  {#if children}{@render children()}{:else}Skip to content{/if}
</a>
