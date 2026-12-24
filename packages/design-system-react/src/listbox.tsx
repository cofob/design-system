"use client";

import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import type { HTMLAttributes, ReactNode, SyntheticEvent } from "react";
import {
  createRowsMemory,
  getListboxRows,
  getRowTabStop,
  handleListboxEvent,
  updateRows,
} from "@cofob/design-system-css";
import type { RowsContext, RowsMemory } from "@cofob/design-system-css";
import { useControllableState, useMergedRef } from "./client-utils.js";
import type { DensityProps, ListboxItem } from "./types.js";
import { cx } from "./utils.js";

export interface ListboxProps
  extends Omit<HTMLAttributes<HTMLUListElement>, "children" | "defaultValue" | "onChange">, DensityProps {
  /** Accessible name of the listbox. */
  label: string;
  items: readonly ListboxItem[];
  /** IDs of the selected options. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: readonly string[]) => void;
  /** Lets the user select several options. */
  multiple?: boolean;
  /** Runs after Enter or a double click. */
  onOpen?: (id: string) => void;
  /** Set to false to keep the letter keys for shortcuts of the page. */
  typeahead?: boolean;
}

const none: readonly string[] = [];
const filled = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== "";

/** A visible list of options. One or several are selected. */
export const Listbox = forwardRef<HTMLUListElement, ListboxProps>(function Listbox(
  {
    label,
    items,
    value: controlledValue,
    defaultValue = none,
    onValueChange,
    multiple = false,
    onOpen,
    typeahead = true,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const memoryRef = useRef<RowsMemory>(null);
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const [focused, setFocused] = useState<string | null>(null);
  const rows = useMemo(() => getListboxRows(items), [items]);
  const tabStop = getRowTabStop(rows, focused, value)?.id;

  const run = (action: (context: RowsContext, memory: RowsMemory) => void) => {
    memoryRef.current ??= createRowsMemory();
    if (!rootRef.current) return;
    action(
      { root: rootRef.current, rows, value, multiple, typeahead, setValue, setFocused, onOpen },
      memoryRef.current,
    );
  };
  useEffect(() => run(updateRows));
  const handle = <Event extends SyntheticEvent>(own: ((event: Event) => void) | undefined) => {
    return (event: Event) => {
      own?.(event);
      if (!event.defaultPrevented)
        run((context, memory) => handleListboxEvent(context, memory, event.nativeEvent));
    };
  };

  return (
    <ul
      {...props}
      ref={setRoot}
      role="listbox"
      className={cx("cf-listbox", className)}
      data-density={density}
      data-cf-listbox-managed="true"
      aria-label={label}
      aria-multiselectable={multiple || undefined}
      onClick={handle(props.onClick)}
      onDoubleClick={handle(props.onDoubleClick)}
      onKeyDown={handle(props.onKeyDown)}
      onFocus={handle(props.onFocus)}
      onBlur={handle(props.onBlur)}
    >
      {items.map((item) => (
        <li
          key={item.id}
          role="option"
          className="cf-listbox__option"
          data-value={item.id}
          data-muted={item.muted || undefined}
          aria-selected={value.includes(item.id)}
          aria-disabled={item.disabled || undefined}
          tabIndex={item.id === tabStop ? 0 : -1}
        >
          {filled(item.leading) ? <span className="cf-listbox__leading">{item.leading}</span> : null}
          <span className="cf-listbox__content">
            <span className="cf-listbox__label">{item.label}</span>
            {filled(item.description) ? (
              <span className="cf-listbox__description"> {item.description}</span>
            ) : null}
          </span>
          {filled(item.meta) ? <span className="cf-listbox__meta"> {item.meta}</span> : null}
          {filled(item.trailing) ? <span className="cf-listbox__trailing"> {item.trailing}</span> : null}
        </li>
      ))}
    </ul>
  );
});
