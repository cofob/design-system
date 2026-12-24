<script lang="ts">
  import { getContext } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { cx } from "../internal.js";
  import type { DensityProps } from "../types.js";
  import { TABLE_SELECTION_CONTEXT } from "../table-context.js";
  import type { TableSelectionContext } from "../table-context.js";

  interface Props
    extends
      Omit<HTMLInputAttributes, "children" | "type" | "checked" | "defaultChecked" | "value" | "size">,
      DensityProps {
    label: string;
    /** ID of the row. Without it, the checkbox selects all rows. */
    value?: string;
  }

  let { label, value, disabled = false, onchange, density, class: className, ...rest }: Props = $props();

  const context = getContext<TableSelectionContext | undefined>(TABLE_SELECTION_CONTEXT);
  if (!context) throw new Error("TableCheckbox needs a TableSelection around the table.");
  const ids = $derived(value === undefined ? context.rows : [value]);
  const selected = $derived(ids.filter((id) => context.value.includes(id)).length);
  const checked = $derived(selected > 0 && selected === ids.length);
  const mixed = $derived(selected > 0 && !checked);
  const locked = $derived(disabled || ids.length === 0);

  function handleChange(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    onchange?.(event);
    if (!event.defaultPrevented) context?.select(ids, event.currentTarget.checked);
  }
</script>

<label
  class={cx("cf-checkbox", "cf-table-checkbox", className)}
  data-density={density}
  data-state={mixed ? "indeterminate" : undefined}
  data-disabled={locked || undefined}
>
  <input
    aria-label={label}
    {...rest}
    type="checkbox"
    {value}
    disabled={locked}
    {checked}
    indeterminate={mixed}
    onchange={handleChange}
  />
  <span class="cf-checkbox__control" aria-hidden="true"></span>
</label>
