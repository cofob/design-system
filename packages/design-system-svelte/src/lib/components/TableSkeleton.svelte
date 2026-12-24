<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import Skeleton from "./Skeleton.svelte";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLTableSectionElement>, "children">, DensityProps {
    columns: number;
    rows?: number;
    /** Text for screen readers. */
    label?: string;
  }

  let { columns, rows = 3, label = "Loading", density, class: className, ...rest }: Props = $props();
</script>

<tbody class={cx("cf-table-skeleton", className)} data-density={density} aria-busy="true" {...rest}>
  {#each { length: rows }, row (row)}
    <tr aria-hidden={row > 0 || undefined}>
      {#each { length: columns }, column (column)}
        <td>
          {#if row === 0 && column === 0}<span class="cf-visually-hidden">{label}</span>{/if}
          <Skeleton variant="text" />
        </td>
      {/each}
    </tr>
  {/each}
</tbody>
