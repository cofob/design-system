<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLTableSectionElement>, "children">, DensityProps {
    columns: number;
    children?: Snippet;
  }

  let { columns, children, density, class: className, ...rest }: Props = $props();
</script>

<tbody class={cx("cf-table-empty", className)} data-density={density} {...rest}>
  <tr>
    <td colspan={columns}>{@render children?.()}</td>
  </tr>
</tbody>
