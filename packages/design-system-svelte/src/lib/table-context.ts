import type { TableSort } from "./types.js";

export const TABLE_SORT_CONTEXT = Symbol("cf-table-sort");
export const TABLE_SELECTION_CONTEXT = Symbol("cf-table-selection");

export interface TableSortContext {
  readonly sort: TableSort | null;
  setSort(sort: TableSort): void;
}

export interface TableSelectionContext {
  readonly rows: readonly string[];
  readonly value: readonly string[];
  select(ids: readonly string[], selected: boolean): void;
}
