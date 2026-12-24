<script lang="ts">
  import type { HTMLDataAttributes } from "svelte/elements";
  import { formatBytes } from "@cofob/design-system-css";
  import type { ByteUnits } from "@cofob/design-system-css";
  import { cx } from "../internal.js";

  interface Props extends Omit<HTMLDataAttributes, "value" | "children"> {
    value: number;
    /** Decimal units count by 1000 (kB, MB), binary units by 1024 (KiB, MiB). */
    units?: ByteUnits;
    locale?: string;
  }

  let { value, units = "decimal", locale = "en", class: className, ...rest }: Props = $props();
</script>

<data class={cx("cf-format-bytes", className)} value={Number.isFinite(value) ? value : undefined} {...rest}
  >{formatBytes(value, { units, locale })}</data
>
