"use client";

import { createContext, forwardRef, useContext, useEffect, useRef, useState } from "react";
import type { HTMLAttributes, InputHTMLAttributes } from "react";
import { useControllableState, useFormReset, useMergedRef } from "./client-utils.js";
import { MixedInput } from "./mixed-input.js";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

interface TableSelectionContextValue {
  rows: readonly string[];
  value: readonly string[];
  select: (ids: readonly string[], selected: boolean) => void;
}

const TableSelectionContext = createContext<TableSelectionContextValue | null>(null);

export interface TableSelectionProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">, DensityProps {
  /** IDs of the rows that the header checkbox selects. */
  rows: readonly string[];
  /** IDs of the selected rows. It can contain rows that are not on the page. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Text before the number that is announced after a change. */
  selectedLabel?: string;
}

export const TableSelection = forwardRef<HTMLDivElement, TableSelectionProps>(function TableSelection(
  {
    rows,
    value: controlledValue,
    defaultValue = [],
    onValueChange,
    selectedLabel = "Rows selected",
    density,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: (next) => onValueChange?.([...next]),
  });
  const [initialValue] = useState(value);
  // The first count is part of the page. Only changes are announced.
  const [changed, setChanged] = useState(false);
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const controlRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    controlRef.current =
      rootRef.current?.querySelector<HTMLInputElement>(".cf-table-checkbox > input") ?? null;
  });

  useFormReset(controlRef, () => {
    setChanged(true);
    if (value.length !== initialValue.length || value.some((id) => !initialValue.includes(id)))
      setValue(initialValue);
    // The browser restored its own defaults, which React does not observe.
    const current = controlledValue ?? initialValue;
    const selected = rows.filter((id) => current.includes(id)).length;
    const inputs = rootRef.current?.querySelectorAll<HTMLInputElement>(".cf-table-checkbox > input") ?? [];
    for (const input of inputs) {
      const row = input.getAttribute("value");
      input.checked = row === null ? selected > 0 && selected === rows.length : current.includes(row);
    }
  });

  const select = (ids: readonly string[], selected: boolean) => {
    setChanged(true);
    const others = value.filter((id) => !ids.includes(id));
    setValue(selected ? [...others, ...ids] : others);
  };

  return (
    <div {...props} ref={setRoot} className={cx("cf-table-selection", className)} data-density={density}>
      <TableSelectionContext.Provider value={{ rows, value, select }}>
        {children}
      </TableSelectionContext.Provider>
      <span className="cf-visually-hidden" role="status">
        {changed ? `${selectedLabel}: ${value.length}` : null}
      </span>
    </div>
  );
});

export interface TableCheckboxProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "defaultChecked" | "value" | "size">,
    DensityProps {
  label: string;
  /** ID of the row. Without it, the checkbox selects all rows. */
  value?: string;
}

export const TableCheckbox = forwardRef<HTMLInputElement, TableCheckboxProps>(function TableCheckbox(
  { label, value: row, density, className, disabled, onChange, ...props },
  ref,
) {
  const context = useContext(TableSelectionContext);
  if (!context) throw new Error("TableCheckbox needs a TableSelection around the table.");
  const ids = row === undefined ? context.rows : [row];
  const selected = ids.filter((id) => context.value.includes(id)).length;
  const checked = selected > 0 && selected === ids.length;
  const mixed = selected > 0 && !checked;
  const locked = disabled || ids.length === 0;
  return (
    <label
      className={cx("cf-checkbox", "cf-table-checkbox", className)}
      data-density={density}
      data-state={mixed ? "indeterminate" : undefined}
      data-disabled={locked || undefined}
    >
      <MixedInput
        aria-label={label}
        {...props}
        ref={ref}
        value={row}
        disabled={locked}
        checked={checked}
        indeterminate={mixed}
        onChange={(event) => {
          onChange?.(event);
          if (!event.defaultPrevented) context.select(ids, event.currentTarget.checked);
        }}
      />
      <span className="cf-checkbox__control" aria-hidden="true" />
    </label>
  );
});
