import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createTableSelectionController,
  createTableSortController,
  getPagination,
  initDesignSystem,
} from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

const get = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

describe("getPagination", () => {
  it.each([
    [{ page: 1, totalPages: 0 }, []],
    [{ page: 1, totalPages: 1 }, [1]],
    [{ page: 4, totalPages: 7 }, [1, 2, 3, 4, 5, 6, 7]],
    [{ page: 10, totalPages: 20 }, [1, 9, 10, 11, 20]],
    [{ page: 10, totalPages: 20, siblingCount: 2 }, [1, 8, 9, 10, 11, 12, 20]],
    [{ page: 12, totalPages: 9 }, [1, 9]],
  ])("calculates the pages for %j", (options, pages) => {
    expect(getPagination(options).items.map((item) => item.page)).toEqual(pages);
  });

  it("calculates Previous and Next with their URLs", () => {
    const getHref = (page: number) => `?page=${page}`;
    expect(getPagination({ page: 1, totalPages: 3, getHref })).toMatchObject({
      previous: { page: 1, disabled: true },
      next: { page: 2, disabled: false, href: "?page=2" },
    });
    expect(getPagination({ page: 12, totalPages: 9 })).toMatchObject({
      previous: { page: 9, disabled: false },
      next: { disabled: true },
    });
    const items = [
      { page: 1, href: "/2026/" },
      { page: 2, href: "/2025/" },
    ];
    expect(getPagination({ page: 2, items })).toMatchObject({
      items,
      previous: { page: 1, href: "/2026/" },
      next: { disabled: true },
    });
  });
});

describe("table sort controller", () => {
  function setup() {
    document.body.innerHTML = `
      <table data-cf-table-sort>
        <thead><tr>
          <th colspan="2" aria-sort="ascending"><button data-cf-table-sort-button>Name</button></th>
          <th><button data-cf-table-sort-button data-sort-type="number">Size</button></th>
          <th><button data-cf-table-sort-button data-sort-type="date">Changed</button></th>
        </tr></thead>
        <tbody>
          <tr id="a"><td></td><td>File 2</td><td data-sort-value="900">900 B</td><td>5 May 2026</td></tr>
          <tr id="b"><td></td><td>File 10</td><td data-sort-value="1200">1.2 KB</td><td data-sort-value="2026-01-09">Jan</td></tr>
          <tr id="c"><td></td><td>file 1</td><td>—</td><td></td></tr>
        </tbody>
      </table>`;
    const [name, size, changed] = Array.from(document.querySelectorAll("button"));
    return { table: get<HTMLTableElement>("table"), name: name!, size: size!, changed: changed! };
  }
  const order = () => Array.from(document.querySelectorAll("tbody tr"), (row) => row.id).join("");
  const sorts = () => Array.from(document.querySelectorAll("th"), (cell) => cell.getAttribute("aria-sort"));

  it("sorts numbers and dates, keeps cells without a value last, and restores the page", () => {
    const { table, size, changed } = setup();
    const controller = createTableSortController(table);
    size.click();
    expect(order()).toBe("abc");
    expect(sorts()).toEqual([null, "ascending", null]);
    size.click();
    expect(order()).toBe("bac");
    expect(sorts()).toEqual([null, "descending", null]);
    changed.click();
    expect(order()).toBe("bac");
    changed.click();
    expect(order()).toBe("abc");
    size.click();
    size.click();
    controller.destroy();
    expect(order()).toBe("abc");
    expect(sorts()).toEqual(["ascending", null, null]);
    size.click();
    expect(sorts()).toEqual(["ascending", null, null]);
  });

  it("sorts text by its numbers and continues from the authored order", () => {
    const { name } = setup();
    get("#a td").dataset.sortValue = "file 2";
    get("#b td").dataset.sortValue = "file 10";
    get("#c td").dataset.sortValue = "file 1";
    const controller = initDesignSystem();
    name.click();
    expect(sorts()[0]).toBe("descending");
    expect(order()).toBe("bac");
    controller.destroy();
  });

  it("keeps focus inside a moved row", () => {
    const { table, size } = setup();
    get("#a td").innerHTML = '<input id="field">';
    const controller = createTableSortController(table);
    get("#field").focus();
    size.click();
    size.click();
    expect(document.activeElement).toBe(get("#field"));
    controller.destroy();
  });

  it("keeps later rows after the first ones and accepts an invalid language", () => {
    document.body.innerHTML = `<div lang="en_US"><table>
      <thead><tr><th><button data-cf-table-sort-button>Name</button></th></tr></thead>
      <tbody><tr><td>b</td></tr><tr><td>c</td></tr></tbody></table></div>`;
    const table = get<HTMLTableElement>("table");
    const names = () => Array.from(table.tBodies[0]!.rows, (row) => row.textContent).join("");
    const controller = createTableSortController(table);
    table.tBodies[0]!.insertAdjacentHTML("beforeend", "<tr><td>a</td></tr>");
    get("button").click();
    expect(names()).toBe("abc");
    controller.destroy();
    expect(names()).toBe("bca");
  });
});

describe("table selection controller", () => {
  function setup() {
    document.body.innerHTML = `
      <form><div data-cf-table-selection>
        <table>
          <thead><tr><th><input type="checkbox" data-cf-table-select-all></th></tr></thead>
          <tbody>
            <tr><td><input type="checkbox" name="row" value="a" data-cf-table-select-row checked></td></tr>
            <tr><td><input type="checkbox" name="row" value="b" data-cf-table-select-row></td></tr>
            <tr><td><input type="checkbox" name="row" value="c" data-cf-table-select-row disabled></td></tr>
          </tbody>
        </table>
        <span data-cf-table-selection-status data-label="Files"></span>
      </div></form>`;
    return {
      root: get("[data-cf-table-selection]"),
      all: get<HTMLInputElement>("[data-cf-table-select-all]"),
      status: get("[data-cf-table-selection-status]"),
    };
  }
  const selected = () => new FormData(get<HTMLFormElement>("form")).getAll("row").join("");

  it("connects the header and the rows, and announces changes", () => {
    const { root, all, status } = setup();
    const controller = createTableSelectionController(root);
    expect(all.indeterminate).toBe(true);
    expect(status.textContent).toBe("");

    const seen: string[] = [];
    root.addEventListener("change", () => seen.push(selected()));
    all.click();
    expect(selected()).toBe("ab");
    expect(all).toMatchObject({ checked: true, indeterminate: false });
    expect(status.textContent).toBe("Files: 2");
    all.click();
    expect(selected()).toBe("");
    expect(status.textContent).toBe("Files: 0");
    get<HTMLInputElement>("[value='b']").click();
    expect(all).toMatchObject({ checked: false, indeterminate: true });
    expect(seen).toEqual(["ab", "", "b"]);

    controller.destroy();
    expect(all.indeterminate).toBe(false);
    expect(status.textContent).toBe("");
  });

  it("follows a form reset and removed rows", async () => {
    const { root, all, status } = setup();
    const controller = createTableSelectionController(root);
    all.click();
    vi.useFakeTimers();
    get<HTMLFormElement>("form").reset();
    vi.runAllTimers();
    expect(selected()).toBe("a");
    expect(all.indeterminate).toBe(true);
    expect(status.textContent).toBe("Files: 1");
    vi.useRealTimers();

    for (const row of document.querySelectorAll("tbody tr")) row.remove();
    await vi.waitFor(() => expect(all.disabled).toBe(true));
    expect(status.textContent).toBe("Files: 0");
    controller.destroy();
    expect(all.disabled).toBe(false);
  });
});
