"use client";

import { forwardRef, useEffect, useId, useRef, useState } from "react";
import type { FieldsetHTMLAttributes, ForwardedRef, ReactElement, ReactNode, RefAttributes } from "react";
import { fieldListLabels, focusFieldList, keepRows } from "@cofob/design-system-css";
import type { FieldListChange, FieldListLabels } from "@cofob/design-system-css";
import { useControllableState, useFormReset, useMergedRef } from "./client-utils.js";
import { useFormError } from "./form-errors.js";
import type { DensityProps, FieldListItem, FieldListRow } from "./types.js";
import { cx } from "./utils.js";

export interface FieldListProps<Item extends FieldListItem>
  extends
    Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "children" | "defaultValue" | "onChange">,
    DensityProps {
  /** Visible label of the list. Without it, set `aria-label`. */
  label?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  /** The rows. Each one has an ID that stays the same. */
  value?: readonly Item[];
  defaultValue?: readonly Item[];
  onValueChange?: (value: Item[]) => void;
  /** Creates an empty row with a new ID. */
  createItem: () => Item;
  /** The fields of one row. */
  children: (item: Item, row: FieldListRow<Item>) => ReactNode;
  /** The add button is off if the list has this number of rows. */
  max?: number;
  /** Widths of the fields in a wide list, as `grid-template-columns`. */
  columns?: string;
  addLabel?: ReactNode;
  /** Name of a row for its group and its remove button. */
  itemLabel?: (item: Item, index: number) => string;
  labels?: Partial<FieldListLabels>;
  /** Shows an empty row to people without JavaScript. The server must ignore empty rows. */
  spareRow?: boolean;
}

const none: readonly never[] = [];

/** Two changes can come before the next render, and one can come from an old render after an await. */
function useRowChanges<Item>(value: readonly Item[], setValue: (value: readonly Item[]) => void) {
  const latest = useRef(value);
  const [, render] = useState({});
  // A controlled parent can refuse the change, so the rows follow the value after each render.
  useEffect(() => {
    latest.current = value;
  });
  return (change: (rows: readonly Item[]) => readonly Item[]) => {
    latest.current = change(latest.current);
    setValue(latest.current);
    render({});
  };
}

function FieldListInner<Item extends FieldListItem>(
  {
    label,
    description,
    error: ownError,
    value: controlledValue,
    defaultValue = none,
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
    className,
    style,
    "aria-describedby": ariaDescribedBy,
    ...props
  }: FieldListProps<Item>,
  forwardedRef: ForwardedRef<HTMLFieldSetElement>,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const [value, setValue] = useControllableState<readonly Item[]>({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange && ((next) => onValueChange([...next])),
  });
  const changeRows = useRowChanges(value, setValue);
  const [initialValue] = useState(value);
  const [notice, setNotice] = useState("");
  const change = useRef<FieldListChange>(null);
  const generatedId = useId();
  const error = useFormError(props.name, ownError);
  const texts = { ...fieldListLabels, ...labels };
  const describedBy = error ? `${generatedId}-error` : description ? `${generatedId}-description` : undefined;

  useFormReset(rootRef, () => {
    setNotice("");
    setValue(initialValue);
  });
  useEffect(() => {
    if (change.current && rootRef.current && focusFieldList(rootRef.current, change.current))
      change.current = null;
  });

  const labelOf = (item: Item, index: number) => itemLabel?.(item, index) || texts.item(index + 1);
  const renderRow = (item: Item, index: number) => {
    const name = labelOf(item, index);
    return (
      <div key={item.id} className="cf-field-list__row" role="group" aria-label={name}>
        <div className="cf-field-list__fields">
          {children(item, {
            index,
            update: (changes) =>
              changeRows((rows) => rows.map((row) => (row.id === item.id ? { ...row, ...changes } : row))),
          })}
        </div>
        <button
          type="button"
          className="cf-field-list__remove"
          aria-label={texts.remove(name)}
          onClick={() => {
            change.current = { type: "remove", index, count: value.length - 1 };
            setNotice(texts.removed(name));
            changeRows((rows) => rows.filter(({ id }) => id !== item.id));
          }}
        />
      </div>
    );
  };

  return (
    <fieldset
      {...props}
      ref={setRoot}
      className={cx("cf-fieldset", "cf-field-list", className)}
      style={{ ...(columns ? { "--cf-field-list-columns": columns } : {}), ...style }}
      data-density={density}
      data-invalid={Boolean(error) || undefined}
      data-cf-field-list-managed="true"
      aria-describedby={[ariaDescribedBy, describedBy].filter(Boolean).join(" ") || undefined}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        keepRows(event.nativeEvent);
      }}
    >
      {label ? <legend className="cf-fieldset__legend">{label}</legend> : null}
      {description ? (
        <div className="cf-fieldset__description" id={`${generatedId}-description`}>
          {description}
        </div>
      ) : null}
      {error ? (
        <div className="cf-fieldset__error" id={`${generatedId}-error`} role="alert">
          {error}
        </div>
      ) : null}
      <div className="cf-field-list__rows">
        {value.map(renderRow)}
        {spareRow && value.length < max ? <noscript>{renderRow(createItem(), value.length)}</noscript> : null}
      </div>
      <button
        type="button"
        className="cf-button cf-field-list__add"
        data-variant="secondary"
        data-size="sm"
        disabled={value.length >= max}
        onClick={() => {
          change.current = { type: "add", index: value.length, count: value.length + 1 };
          setNotice("");
          changeRows((rows) => [...rows, createItem()]);
        }}
      >
        {addLabel}
      </button>
      <span className="cf-visually-hidden" aria-live="polite">
        {notice}
      </span>
    </fieldset>
  );
}

/** Rows of fields that a person adds and removes. */
export const FieldList = forwardRef(FieldListInner) as <Item extends FieldListItem>(
  props: FieldListProps<Item> & RefAttributes<HTMLFieldSetElement>,
) => ReactElement;
