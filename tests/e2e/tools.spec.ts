import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;

async function openPage(page: Page, slug: string, framework: (typeof frameworks)[number]) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
}

/** Shows an example, and waits until it works. */
async function showExample(page: Page, key: string) {
  const demo = page.locator(`[data-example="${key}"] .astro-demo`).filter({ visible: true });
  await demo.scrollIntoViewIfNeeded();
  const island = demo.locator("astro-island");
  if ((await island.count()) > 0)
    await expect(island.first()).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return demo;
}

for (const framework of frameworks) {
  test.describe(`${framework} tools`, () => {
    test("a log follows the end only while the reader is there", async ({ page }) => {
      await openPage(page, "log", framework);
      const demo = await showExample(page, "Log/new-lines");
      const log = demo.getByRole("log", { name: "Copied files" });
      const add = demo.getByRole("button", { name: "Copy a file" });
      const distance = () =>
        log.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop);
      await expect.poll(distance).toBeLessThanOrEqual(1);
      await add.click();
      await expect(log.getByRole("listitem")).toHaveCount(13);
      await expect.poll(distance).toBeLessThanOrEqual(1);

      await log.focus();
      await page.keyboard.press("Home");
      await expect.poll(() => log.evaluate((element) => element.scrollTop)).toBe(0);
      await add.click();
      await expect(log.getByRole("listitem")).toHaveCount(14);
      expect(await log.evaluate((element) => element.scrollTop)).toBe(0);

      await log.focus();
      await page.keyboard.press("End");
      await expect.poll(distance).toBeLessThanOrEqual(1);
      await add.click();
      await expect(log.getByRole("listitem")).toHaveCount(15);
      await expect.poll(distance).toBeLessThanOrEqual(1);
      const { violations } = await new AxeBuilder({ page }).include(".cf-log").analyze();
      expect(violations).toEqual([]);
    });

    test("a calendar works with the keyboard", async ({ page }) => {
      await openPage(page, "calendar", framework);
      const demo = await showExample(page, "Calendar/limits");
      const day = (name: string) => demo.getByRole("button", { name, exact: true });
      await expect(demo.getByRole("grid", { name: "July 2026" })).toBeVisible();
      await expect(demo.locator("[data-date][tabindex='0']")).toHaveCount(1);
      await demo.getByRole("button", { name: "Next month" }).focus();
      await page.keyboard.press("Tab");
      await expect(day("Monday, July 6, 2026")).toBeFocused();
      await expect(day("Monday, July 6, 2026")).toHaveAttribute("aria-current", "date");
      await page.keyboard.press("ArrowUp");
      await expect(day("Monday, July 6, 2026")).toBeFocused();
      await page.keyboard.press("End");
      await expect(day("Sunday, July 12, 2026")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(demo.locator("[aria-pressed=true]")).toHaveCount(0);
      await page.keyboard.press("PageDown");
      await expect(day("Wednesday, August 12, 2026")).toBeFocused();
      await expect(demo.getByRole("grid", { name: "August 2026" })).toBeVisible();
      await expect(demo.getByRole("button", { name: "Next month" })).toHaveAttribute("aria-disabled", "true");
      await page.keyboard.press("Space");
      await expect(day("Wednesday, August 12, 2026")).toHaveAttribute("aria-pressed", "true");
      await expect(day("Wednesday, August 12, 2026")).toBeFocused();
      const { violations } = await new AxeBuilder({ page }).include(".cf-calendar").analyze();
      expect(violations).toEqual([]);
    });

    test("tabs share the selection and keep it for the next page", async ({ page }) => {
      await openPage(page, "tabs", framework);
      const demo = await showExample(page, "Tabs/sync");
      const tab = (list: string, name: string) =>
        demo.getByRole("tablist", { name: list }).getByRole("tab", { name, exact: true });
      await tab("Build", "npm").focus();
      const top = () => tab("Build", "npm").evaluate((element) => element.getBoundingClientRect().top);
      const before = await top();
      await page.keyboard.press("ArrowRight");
      await expect(tab("Build", "pnpm")).toBeFocused();
      await expect(tab("Install", "pnpm")).toHaveAttribute("aria-selected", "true");
      expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);

      await page.reload();
      await showExample(page, "Tabs/sync");
      await expect(tab("Install", "pnpm")).toHaveAttribute("aria-selected", "true");
      await expect(tab("Build", "pnpm")).toHaveAttribute("aria-selected", "true");
    });
  });
}
