import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Pagination from "../src/lib/components/Pagination.svelte";
import Table from "../src/lib/components/Table.svelte";
import TableEmpty from "../src/lib/components/TableEmpty.svelte";
import TableHarness from "./client/TableHarness.svelte";
import TableSkeleton from "../src/lib/components/TableSkeleton.svelte";

describe("table parts on the server", () => {
  it("renders the loading and empty bodies", () => {
    const loading = render(TableSkeleton, { props: { rows: 2, columns: 3, label: "Loading files" } }).body;
    expect(loading).toContain('aria-busy="true"');
    expect(loading.match(/cf-skeleton"/g)).toHaveLength(6);
    expect(loading.match(/Loading files/g)).toHaveLength(1);
    const children = createRawSnippet(() => ({ render: () => "<p>No files</p>" }));
    expect(render(TableEmpty, { props: { columns: 3, children } }).body).toContain('colspan="3"');
    expect(render(Table, { props: { label: "Files", maxHeight: "20rem" } }).body).toContain(
      "--cf-table-min-width:36rem;--cf-table-max-height:20rem",
    );
  });

  it("renders the sorted column and the mixed header", () => {
    const { body } = render(TableHarness);
    expect(body.match(/aria-sort="ascending"/g)).toHaveLength(1);
    expect(body.match(/data-state="indeterminate"/g)).toHaveLength(1);
  });

  it("translates the pagination text", () => {
    const props = { totalPages: 2, previousLabel: "Zurück", nextLabel: "Weiter", pageLabel: "Seite" };
    const { body } = render(Pagination, { props });
    for (const text of ["Zurück", "Weiter", 'aria-label="Seite 2"']) expect(body).toContain(text);
  });
});
