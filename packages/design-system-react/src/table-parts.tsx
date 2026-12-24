import type { HTMLAttributes, ReactNode } from "react";
import { Skeleton } from "./static.js";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface TableSkeletonProps
  extends Omit<HTMLAttributes<HTMLTableSectionElement>, "children">, DensityProps {
  columns: number;
  rows?: number;
  /** Text for screen readers. */
  label?: string;
}

/** Table body with placeholder rows. It replaces the real body while the data loads. */
export function TableSkeleton({
  columns,
  rows = 3,
  label = "Loading",
  density,
  className,
  ...props
}: TableSkeletonProps) {
  return (
    <tbody className={cx("cf-table-skeleton", className)} data-density={density} aria-busy="true" {...props}>
      {Array.from({ length: rows }, (_row, row) => (
        <tr key={row} aria-hidden={row > 0 || undefined}>
          {Array.from({ length: columns }, (_cell, column) => (
            <td key={column}>
              {row === 0 && column === 0 ? <span className="cf-visually-hidden">{label}</span> : null}
              <Skeleton variant="text" />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

export interface TableEmptyProps extends HTMLAttributes<HTMLTableSectionElement>, DensityProps {
  columns: number;
  children?: ReactNode;
}

/** Table body with one cell across all columns, for a table without rows. */
export function TableEmpty({ columns, density, className, children, ...props }: TableEmptyProps) {
  return (
    <tbody className={cx("cf-table-empty", className)} data-density={density} {...props}>
      <tr>
        <td colSpan={columns}>{children}</td>
      </tr>
    </tbody>
  );
}
