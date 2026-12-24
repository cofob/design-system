<script lang="ts" generics="Item extends FieldListItem">
  import { untrack, type Snippet } from "svelte";
  import type { HTMLFieldsetAttributes } from "svelte/elements";
  import {
    fieldListLabels,
    focusFieldList,
    keepRows,
    type FieldListChange,
    type FieldListLabels,
  } from "@cofob/design-system-css";
  import { getFormError } from "../form-context.js";
  import { cx, onFormReset } from "../internal.js";
  import type { DensityProps, FieldListItem, FieldListRow } from "../types.js";

  interface Props extends Omit<HTMLFieldsetAttributes, "children">, DensityProps {
    /** Visible label of the list. Without it, set `aria-label`. */
    label?: string;
    description?: string;
    error?: string;
    /** The rows. Each one has an ID that stays the same. */
    value?: readonly Item[];
    defaultValue?: readonly Item[];
    onValueChange?: (value: Item[]) => void;
    /** Creates an empty row with a new ID. */
    createItem: () => Item;
    /** The fields of one row. */
    children: Snippet<[Item, FieldListRow<Item>]>;
    /** The add button is off if the list has this number of rows. */
    max?: number;
    /** Widths of the fields in a wide list, as `grid-template-columns`. */
    columns?: string;
    addLabel?: string;
    /** Name of a row for its group and its remove button. */
    itemLabel?: (item: Item, index: number) => string;
    labels?: Partial<FieldListLabels>;
    /** Shows an empty row to people without JavaScript. The server must ignore empty rows. */
    spareRow?: boolean;
  }

  const generatedId = $props.id();

  let {
    label,
    description,
    error: ownError,
    defaultValue = [],
    value = $bindable(defaultValue),
    onValueChange,
    createItem,
    children,
    max = Infinity,
    columns,
    addLabel = "Add",
    itemLabel,
    labels,
    spareRow = false,
    density,
    class: className,
    style,
    onkeydown,
    "aria-describedby": ariaDescribedby,
    ...rest
  }: Props = $props();

  const formError = getFormError();
  const error = $derived(ownError || formError(rest.name));
  const texts = $derived({ ...fieldListLabels, ...labels });
  const descriptionId = `cf-field-list-${generatedId}-description`;
  const errorId = `cf-field-list-${generatedId}-error`;
  // A copy, because a binding can write to the items.
  const initialValue = untrack(() => value.map((item) => ({ ...item })));
  let root: HTMLFieldSetElement;
  let notice = $state("");
  let change: FieldListChange | null = null;

  const labelOf = (item: Item, index: number) => itemLabel?.(item, index) || texts.item(index + 1);

  function setValue(next: Item[]) {
    value = next;
    onValueChange?.(next);
  }

  function add() {
    change = { type: "add", index: value.length, count: value.length + 1 };
    notice = "";
    setValue([...value, createItem()]);
  }

  function remove(item: Item, index: number) {
    change = { type: "remove", index, count: value.length - 1 };
    notice = texts.removed(labelOf(item, index));
    setValue(value.filter(({ id }) => id !== item.id));
  }

  $effect(() => {
    void value.length;
    if (change && focusFieldList(root, change)) change = null;
  });
  $effect(() =>
    onFormReset(
      () => root.form,
      () => {
        notice = "";
        setValue(initialValue.map((item) => ({ ...item })));
      },
    ),
  );
</script>

{#snippet row(item: Item, index: number)}
  <div class="cf-field-list__row" role="group" aria-label={labelOf(item, index)}>
    <div class="cf-field-list__fields">
      {@render children(item, {
        index,
        update: (changes) =>
          setValue(value.map((other) => (other.id === item.id ? { ...other, ...changes } : other))),
      })}
    </div>
    <button
      type="button"
      class="cf-field-list__remove"
      aria-label={texts.remove(labelOf(item, index))}
      onclick={() => remove(item, index)}
    ></button>
  </div>
{/snippet}

<fieldset
  {...rest}
  bind:this={root}
  class={cx("cf-fieldset", "cf-field-list", className)}
  style={[columns && `--cf-field-list-columns: ${columns}`, style].filter(Boolean).join("; ") || undefined}
  data-density={density}
  data-invalid={Boolean(error) || undefined}
  data-cf-field-list-managed="true"
  aria-describedby={[ariaDescribedby, error ? errorId : description ? descriptionId : undefined]
    .filter(Boolean)
    .join(" ") || undefined}
  onkeydown={(event) => {
    onkeydown?.(event);
    keepRows(event);
  }}
>
  {#if label}<legend class="cf-fieldset__legend">{label}</legend>{/if}
  {#if description}<div class="cf-fieldset__description" id={descriptionId}>{description}</div>{/if}
  {#if error}<div class="cf-fieldset__error" id={errorId} role="alert">{error}</div>{/if}
  <div class="cf-field-list__rows">
    {#each value as item, index (item.id)}{@render row(item, index)}{/each}
    {#if spareRow && value.length < max}<noscript>{@render row(createItem(), value.length)}</noscript>{/if}
  </div>
  <button
    type="button"
    class="cf-button cf-field-list__add"
    data-variant="secondary"
    data-size="sm"
    disabled={value.length >= max}
    onclick={add}>{addLabel}</button
  >
  <span class="cf-visually-hidden" aria-live="polite">{notice}</span>
</fieldset>
