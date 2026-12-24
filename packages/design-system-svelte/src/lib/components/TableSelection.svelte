<script lang="ts">
  import { setContext, untrack } from "svelte";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import { cx, onFormReset } from "../internal.js";
  import { TABLE_SELECTION_CONTEXT } from "../table-context.js";
  import type { TableSelectionContext } from "../table-context.js";
  import type { DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
    /** IDs of the rows that the header checkbox selects. */
    rows: readonly string[];
    /** IDs of the selected rows. It can contain rows that are not on the page. */
    value?: readonly string[];
    defaultValue?: readonly string[];
    onValueChange?: (value: string[]) => void;
    /** Text before the number that is announced after a change. */
    selectedLabel?: string;
    children?: Snippet;
  }

  let {
    rows,
    defaultValue = [],
    value = $bindable(defaultValue),
    onValueChange,
    selectedLabel = "Rows selected",
    children,
    density,
    class: className,
    ...rest
  }: Props = $props();

  const initialValue = untrack(() => value);
  // The first count is part of the page. Only changes are announced.
  let changed = $state(false);
  let root: HTMLDivElement;

  function setValue(next: readonly string[]) {
    changed = true;
    value = next;
    onValueChange?.([...next]);
  }

  setContext<TableSelectionContext>(TABLE_SELECTION_CONTEXT, {
    get rows() {
      return rows;
    },
    get value() {
      return value;
    },
    select(ids, selected) {
      const others = value.filter((id) => !ids.includes(id));
      setValue(selected ? [...others, ...ids] : others);
    },
  });

  $effect(() =>
    onFormReset(
      () => root.querySelector<HTMLInputElement>(".cf-table-checkbox > input")?.form ?? null,
      () => {
        if (value.length !== initialValue.length || value.some((id) => !initialValue.includes(id)))
          setValue(initialValue);
        // The browser restored its own defaults, which Svelte does not observe.
        const selected = rows.filter((id) => initialValue.includes(id)).length;
        for (const input of root.querySelectorAll<HTMLInputElement>(".cf-table-checkbox > input")) {
          const row = input.getAttribute("value");
          input.checked =
            row === null ? selected > 0 && selected === rows.length : initialValue.includes(row);
        }
      },
    ),
  );
</script>

<div bind:this={root} {...rest} class={cx("cf-table-selection", className)} data-density={density}>
  {@render children?.()}
  <span class="cf-visually-hidden" role="status">{changed ? `${selectedLabel}: ${value.length}` : ""}</span>
</div>
