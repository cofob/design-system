import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TableSort } from "@cofob/design-system-css";
import { TableCheckbox, TableSelection, TableSortHeader } from "./client.js";
import { Pagination, Table, TableEmpty, TableSkeleton } from "./static.js";

const consoleError = vi.spyOn(console, "error");
beforeEach(() => consoleError.mockClear());
afterEach(() => {
  expect(consoleError).not.toHaveBeenCalled();
  vi.useRealTimers();
});

describe("Table sorting", () => {
  const head = (
    <thead>
      <tr>
        <TableSortHeader column="name">Name</TableSortHeader>
        <TableSortHeader column="size" data-numeric>
          Size
        </TableSortHeader>
      </tr>
    </thead>
  );
  const sorts = () => screen.getAllByRole("columnheader").map((cell) => cell.getAttribute("aria-sort"));

  it("keeps one sorted column in its own state", () => {
    const onSortChange = vi.fn();
    render(
      <Table
        label="Files"
        defaultSort={{ column: "name", direction: "ascending" }}
        onSortChange={onSortChange}
      >
        {head}
      </Table>,
    );
    expect(sorts()).toEqual(["ascending", null]);
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(sorts()).toEqual(["descending", null]);
    fireEvent.click(screen.getByRole("button", { name: "Size" }));
    expect(sorts()).toEqual([null, "ascending"]);
    expect(onSortChange).toHaveBeenLastCalledWith({ column: "size", direction: "ascending" });
    expect(screen.getAllByRole("columnheader")[1]).toHaveAttribute("data-numeric", "true");
  });

  it("shows only the controlled column", () => {
    const onSortChange = vi.fn();
    const sort: TableSort = { column: "size", direction: "descending" };
    const { rerender } = render(
      <Table label="Files" sort={sort} onSortChange={onSortChange}>
        {head}
      </Table>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({ column: "name", direction: "ascending" });
    expect(sorts()).toEqual([null, "descending"]);
    rerender(
      <Table label="Files" sort={null}>
        {head}
      </Table>,
    );
    expect(sorts()).toEqual([null, null]);
  });
});

describe("TableSelection", () => {
  function Files({ controlled = false }: { controlled?: boolean }) {
    const [value, setValue] = useState<string[]>(["b"]);
    return (
      <form>
        <TableSelection
          rows={["a", "b"]}
          {...(controlled ? { value, onValueChange: setValue } : { defaultValue: ["b"] })}
        >
          <Table label="Files">
            <tbody>
              <tr>
                <th>
                  <TableCheckbox label="Select all" />
                </th>
              </tr>
              {["a", "b"].map((id) => (
                <tr key={id}>
                  <td>
                    <TableCheckbox name="file" value={id} label={`Select ${id}`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableSelection>
      </form>
    );
  }
  const box = (name: string) => screen.getByRole<HTMLInputElement>("checkbox", { name });
  const form = () => document.querySelector("form")!;
  const submitted = () => new FormData(form()).getAll("file").join("");

  it.each([false, true])("selects, announces, and resets rows (controlled: %s)", (controlled) => {
    vi.useFakeTimers();
    render(<Files controlled={controlled} />);
    expect(box("Select all")).toBePartiallyChecked();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.click(box("Select all"));
    expect(submitted()).toBe("ab");
    expect(box("Select all")).toBeChecked();
    expect(box("Select all")).not.toBePartiallyChecked();
    expect(screen.getByRole("status")).toHaveTextContent("Rows selected: 2");
    fireEvent.click(box("Select all"));
    expect(submitted()).toBe("");
    fireEvent.click(box("Select a"));
    expect(submitted()).toBe("a");
    act(() => {
      form().reset();
      vi.runAllTimers();
    });
    expect(submitted()).toBe("b");
    expect(box("Select all")).toBePartiallyChecked();
    expect(screen.getByRole("status")).toHaveTextContent("Rows selected: 1");
  });

  it("keeps selected rows of other pages and disables an empty header", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <TableSelection rows={["a"]} value={["z"]} onValueChange={onValueChange}>
        <TableCheckbox label="Select all" />
      </TableSelection>,
    );
    fireEvent.click(box("Select all"));
    expect(onValueChange).toHaveBeenCalledWith(["z", "a"]);
    rerender(
      <TableSelection rows={[]}>
        <TableCheckbox label="Select all" />
      </TableSelection>,
    );
    expect(box("Select all")).toBeDisabled();
  });
});

describe("Table states", () => {
  it("renders the loading and empty bodies on the server", () => {
    const loading = renderToString(
      <Table label="Files" maxHeight="20rem">
        <TableSkeleton rows={2} columns={3} label="Loading files" />
      </Table>,
    );
    expect(loading).toContain("--cf-table-max-height:20rem");
    expect(loading).toContain('<tbody class="cf-table-skeleton" aria-busy="true">');
    expect(loading.match(/cf-skeleton"/g)).toHaveLength(6);
    expect(loading.match(/Loading files/g)).toHaveLength(1);
    render(
      <Table label="Files">
        <TableEmpty columns={3}>No files</TableEmpty>
      </Table>,
    );
    expect(screen.getByRole("cell", { name: "No files" })).toHaveAttribute("colspan", "3");
  });
});

describe("Pagination with a page count", () => {
  it("calculates the pages and translates its text", () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={10}
        totalPages={20}
        siblingCount={2}
        getHref={(page) => `#${page}`}
        onPageChange={onPageChange}
        previousLabel="Zurück"
        nextLabel="Weiter"
        pageLabel="Seite"
      />,
    );
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(
      ["Zurück", 1, 8, 9, 10, 11, 12, 20, "Weiter"].map(String),
    );
    expect(links[0]).toHaveAttribute("href", "#9");
    expect(screen.getByRole("link", { name: "Seite 10" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(links.at(-1)!);
    expect(onPageChange).toHaveBeenCalledWith(11);
  });
});
