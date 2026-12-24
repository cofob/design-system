import type { PaginationItemModel } from "./types.js";

export interface PaginationOptions {
  page: number;
  totalPages?: number | undefined;
  /** Page links that replace the calculated ones. */
  items?: readonly PaginationItemModel[] | undefined;
  /** Number of links on each side of the current page. */
  siblingCount?: number | undefined;
  getHref?: ((page: number) => string) | undefined;
}

export interface PaginationStep {
  page: number;
  disabled: boolean;
  href?: string;
}

export interface PaginationState {
  items: readonly PaginationItemModel[];
  previous: PaginationStep;
  next: PaginationStep;
}

/** The first page, the last page, and the pages around the current one. */
function visiblePages(page: number, totalPages: number, siblingCount: number): number[] {
  const visible = new Set([1, totalPages].filter((value) => value >= 1 && value <= totalPages));
  const last = Math.min(page + siblingCount, totalPages);
  for (let value = Math.max(1, page - siblingCount); value <= last; value += 1) visible.add(value);
  // An ellipsis standing in for a single page takes the same room as the page itself.
  for (const value of [...visible]) {
    if (visible.has(value + 2)) visible.add(value + 1);
  }
  return [...visible].sort((a, b) => a - b);
}

/** Calculates the page links and the Previous and Next targets. A gap between two items is an ellipsis. */
export function getPagination({
  page,
  totalPages = 1,
  items: customItems,
  siblingCount = 1,
  getHref,
}: PaginationOptions): PaginationState {
  const lastPage = customItems?.length
    ? Math.max(totalPages, ...customItems.map((item) => item.page))
    : totalPages;
  const items =
    customItems ??
    visiblePages(page, totalPages, siblingCount).map((value): PaginationItemModel => {
      const href = getHref?.(value);
      return href ? { page: value, href } : { page: value };
    });
  const step = (target: number, disabled: boolean): PaginationStep => {
    const href = disabled
      ? undefined
      : (getHref?.(target) ?? customItems?.find((item) => item.page === target)?.href);
    return href ? { page: target, disabled, href } : { page: target, disabled };
  };
  return {
    items,
    // A stale page beyond the last known one must step back into range.
    previous: step(Math.max(1, Math.min(page - 1, lastPage)), page <= 1),
    next: step(Math.max(1, page + 1), page >= lastPage),
  };
}
