<script lang="ts">
  import type { HTMLDataAttributes } from "svelte/elements";
  import { formatNumber } from "@cofob/design-system-css";
  import { cx } from "../internal.js";

  interface Props extends Omit<HTMLDataAttributes, "value" | "children"> {
    value: number;
    /** Options of `Intl.NumberFormat`. */
    format?: Intl.NumberFormatOptions;
    locale?: string;
  }

  let { value, format, locale = "en", class: className, ...rest }: Props = $props();
</script>

<data class={cx("cf-format-number", className)} value={Number.isFinite(value) ? value : undefined} {...rest}
  >{formatNumber(value, { ...format, locale })}</data
>
