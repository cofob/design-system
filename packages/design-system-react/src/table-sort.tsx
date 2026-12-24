"use client";

import { createContext, forwardRef, useContext, useMemo } from "react";
import type { ReactNode, ThHTMLAttributes } from "react";
import type { TableSort } from "@cofob/design-system-css";
import { useControllableState } from "./client-utils.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

interface TableSortContextValue {
  sort: TableSort | null;
  setSort: (sort: TableSort) => void;
}

const TableSortContext = createContext<TableSortContextValue | null>(null);

export interface TableSortProviderProps {
  sort?: TableSort | null | undefined;
  defaultSort?: TableSort | null | undefined;
  onSortChange?: ((sort: TableSort) => void) | undefined;
  children?: ReactNode;
}

/** Holds the sorted column for the headers of one table. */
export function TableSortProvider({ sort, defaultSort, onSortChange, children }: TableSortProviderProps) {
  const [current, setCurrent] = useControllableState<TableSort | null>({
    value: sort,
    defaultValue: defaultSort ?? null,
    onChange: (next) => {
      if (next) onSortChange?.(next);
    },
  });
  const context = useMemo(() => ({ sort: current, setSort: setCurrent }), [current, setCurrent]);
  return <TableSortContext.Provider value={context}>{children}</TableSortContext.Provider>;
}

export interface TableSortHeaderProps extends ThHTMLAttributes<HTMLTableCellElement>, DensityProps {
  /** ID of the column in the sort value of the table. */
  column: string;
}

export const TableSortHeader = forwardRef<HTMLTableCellElement, TableSortHeaderProps>(
  function TableSortHeader({ column, density, className, children, ...props }, ref) {
    const context = useContext(TableSortContext);
    if (!context) throw new Error("TableSortHeader needs a Table with sort, defaultSort, or onSortChange.");
    const { sort, setSort } = context;
    const direction = sort?.column === column ? sort.direction : undefined;
    return (
      <th
        scope="col"
        {...props}
        ref={ref}
        className={cx("cf-table-sort-header", className)}
        data-density={density}
        aria-sort={direction}
      >
        <button
          type="button"
          className="cf-table-sort-header__button"
          onClick={() =>
            setSort({ column, direction: direction === "ascending" ? "descending" : "ascending" })
          }
        >
          {children}
        </button>
      </th>
    );
  },
);
