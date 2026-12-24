import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;
type Framework = (typeof frameworks)[number];

async function openExample(page: Page, key: string, framework: Framework, slug: string): Promise<Locator> {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  const example = page.locator(`[data-example="${key}"]:visible`);
  await expect(example).toHaveCount(1);
  await example.scrollIntoViewIfNeeded();
  const island = example.locator("astro-island");
  if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return example.locator("[data-example-preview]");
}

for (const framework of frameworks) {
  test(`${framework} sorts a table with the keyboard`, async ({ page }) => {
    const demo = await openExample(page, "Table/sort", framework, "table");
    const name = demo.getByRole("columnheader", { name: "Name" });
    const size = demo.getByRole("columnheader", { name: "Size" });
    await expect(name).toHaveAttribute("aria-sort", "ascending");
    await demo.getByRole("button", { name: "Name" }).focus();
    await page.keyboard.press("Tab");
    await expect(size.getByRole("button")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(size).toHaveAttribute("aria-sort", "ascending");
    await expect(name).not.toHaveAttribute("aria-sort");
    await expect(demo.getByRole("rowheader")).toHaveText(["notes.md", "report.pdf", "photo.jpg"]);
    await page.keyboard.press("Space");
    await expect(size).toHaveAttribute("aria-sort", "descending");
    await expect(demo.getByRole("rowheader")).toHaveText(["photo.jpg", "report.pdf", "notes.md"]);
    await expect(size.getByRole("button")).toBeFocused();
  });

  test(`${framework} selects rows with the keyboard`, async ({ page }) => {
    const demo = await openExample(page, "TableSelection/basic", framework, "table-selection");
    const all = demo.getByRole("checkbox", { name: "Select all files" });
    const notes = demo.getByRole("checkbox", { name: "Select notes.md" });
    const status = demo.getByRole("status");
    await expect(all).toBeChecked({ indeterminate: true });
    await expect(status).toHaveText("");
    await all.focus();
    await page.keyboard.press("Space");
    await expect(all).toBeChecked();
    await expect(notes).toBeChecked();
    await expect(status).toHaveText("Rows selected: 3");
    await page.keyboard.press("Tab");
    await expect(notes).toBeFocused();
    await page.keyboard.press("Space");
    await expect(all).toBeChecked({ indeterminate: true });
    await expect(status).toHaveText("Rows selected: 2");
    const target = await notes.boundingBox();
    expect(Math.min(target!.width, target!.height)).toBeGreaterThanOrEqual(24);
  });

  test(`${framework} scrolls the rows below a sticky header`, async ({ page }) => {
    const demo = await openExample(page, "Table/height", framework, "table");
    // A narrow container scrolls in both directions.
    await demo.evaluate((element) => (element.style.inlineSize = "15rem"));
    const region = demo.getByRole("group", { name: "Ports" });
    const header = demo.getByRole("columnheader", { name: "Service" });
    await region.focus();
    await page.keyboard.press("End");
    await expect(demo.getByRole("rowheader", { name: "Prometheus" })).toBeInViewport({ ratio: 0.8 });
    await expect(demo.getByRole("rowheader", { name: "SSH" })).not.toBeInViewport();
    // One measurement for both boxes, because the page itself can still scroll. The container border is 1px.
    const offset = () =>
      region.evaluate((element) => {
        const head = element.querySelector("thead")!;
        return head.getBoundingClientRect().top - element.getBoundingClientRect().top;
      });
    await expect.poll(offset).toBeCloseTo(1, 0);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    const cell = demo.getByRole("rowheader", { name: "Prometheus" });
    await expect
      .poll(async () => Math.abs((await cell.boundingBox())!.x - (await header.boundingBox())!.x))
      .toBeLessThan(1);
  });

  test(`${framework} keeps the table size when the data arrives`, async ({ page }) => {
    const demo = await openExample(page, "TableSkeleton/load", framework, "table-skeleton");
    const table = demo.getByRole("table");
    await expect(table.locator("[aria-busy=true]")).toBeVisible();
    const before = (await table.boundingBox())!;
    await demo.getByRole("button", { name: "Show data" }).click();
    await expect(demo.getByRole("rowheader", { name: "July" })).toBeVisible();
    const after = (await table.boundingBox())!;
    expect(Math.abs(after.height - before.height)).toBeLessThan(1);
    expect(Math.abs(after.width - before.width)).toBeLessThan(1);
  });
}

for (const slug of [
  "table",
  "table-sort-header",
  "table-selection",
  "table-checkbox",
  "table-skeleton",
  "table-empty",
  "pagination",
]) {
  for (const theme of ["light", "dark"] as const) {
    test(`@a11y ${slug} examples have no axe violations in ${theme}`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
      await page.goto(`/components/${slug}/`);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const results = await new AxeBuilder({ page }).include("[data-example-preview]").analyze();
      expect(results.violations).toEqual([]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}
