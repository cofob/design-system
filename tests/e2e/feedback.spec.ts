import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { adapters, openFixture } from "./feedback/harness";

const finishTask = (page: Page, count: number | null) =>
  page.evaluate(
    (value) => (window as unknown as { finishTask(v: number | null): void }).finishTask(value),
    count,
  );
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

for (const adapter of adapters) {
  test.describe(`${adapter} toasts`, () => {
    test("a task toast changes in place and then expires", async ({ page }) => {
      await page.clock.install();
      await openFixture(page, adapter);
      await button(page, "Notify").click();
      await button(page, "Save").click();
      const toast = page.locator(".cf-toast").nth(1);
      await expect(toast).toHaveText(/Saving/);
      await expect(toast).toHaveRole("status");
      await expect(toast.locator(".cf-spinner")).toBeVisible();
      await page.clock.runFor(20_000);
      await expect(toast).toHaveText(/Saving/);

      const node = await toast.elementHandle();
      await button(page, "Notify").focus();
      await finishTask(page, 3);
      await expect(toast).toHaveText(/3 files saved/);
      await expect(toast).toHaveAttribute("data-tone", "success");
      await expect(toast.locator(".cf-spinner")).toHaveCount(0);
      expect(await toast.evaluate((element, before) => element === before, node)).toBe(true);
      await expect(page.locator("body")).toHaveAttribute("data-result", "resolved 3");
      await page.clock.runFor(4_000);
      await expect(toast).toBeVisible();
      await page.clock.runFor(2_000);
      await expect(page.locator(".cf-toast")).toHaveCount(1);
    });

    test("a failed task is an alert, and the caller gets the error", async ({ page }) => {
      await openFixture(page, adapter);
      await button(page, "Save").click();
      await finishTask(page, null);
      await expect(page.getByRole("alert")).toContainText("Not saved");
      await expect(page.getByRole("alert")).toContainText("Disk full");
      await expect(page.locator("body")).toHaveAttribute("data-result", "rejected Disk full");
    });

    test("the result is shown after the user closes the task toast", async ({ page }) => {
      await openFixture(page, adapter);
      await button(page, "Save").click();
      await button(page, "Dismiss notification").click();
      await expect(page.locator(".cf-toast")).toHaveCount(0);
      await finishTask(page, 1);
      await expect(page.getByRole("status")).toContainText("1 files saved");
    });

    test("toasts work above modal dialogs, also with the keyboard", async ({ page }) => {
      await openFixture(page, adapter);
      const toasts = page.locator(".cf-toast");
      await button(page, "Notify").click();
      await button(page, "Open Settings").click();
      await expect(page.getByRole("dialog", { name: "Settings" }).locator(".cf-toast")).toHaveCount(1);
      // The click fails if anything covers the toast or makes it inert.
      await button(page, "Undo").click();
      await expect(page.locator("body")).toHaveAttribute("data-undo", "1");
      await expect(toasts).toHaveCount(0);

      await button(page, "Notify here").click();
      await expect(toasts).toHaveCount(1);
      await button(page, "Open Confirm").click();
      await expect(page.getByRole("dialog", { name: "Confirm" }).locator(".cf-toast")).toHaveCount(1);
      await button(page, "Close Confirm").focus();
      await page.keyboard.press("Tab");
      await expect(button(page, "Undo")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("body")).toHaveAttribute("data-undo", "2");
      await expect(toasts).toHaveCount(0);

      await button(page, "Close Confirm").click();
      await button(page, "Notify here").click();
      await page.keyboard.press("Escape");
      await expect(page.locator("dialog[open]")).toHaveCount(0);
      await expect(page.locator("dialog .cf-toast")).toHaveCount(0);
      await expect(toasts).toHaveCount(1);
      await button(page, "Undo").click();
      await expect(page.locator("body")).toHaveAttribute("data-undo", "3");
    });

    test("toasts work in a dialog outside the application, and survive its removal", async ({ page }) => {
      await openFixture(page, adapter);
      await button(page, "Notify").click();
      await button(page, "Notify").click();
      await button(page, "Open Foreign").click();
      await expect(page.locator("#foreign .cf-toast")).toHaveCount(2);
      await button(page, "Undo").first().click();
      await expect(page.locator("body")).toHaveAttribute("data-undo", "1");
      await expect(page.locator(".cf-toast")).toHaveCount(1);
      await page.locator("#foreign").evaluate((dialog) => dialog.remove());
      await expect(page.locator("#app .cf-toast")).toBeVisible();
      await button(page, "Undo").click();
      await expect(page.locator("body")).toHaveAttribute("data-undo", "2");
    });
  });
}

test("an alert banner fills the page and aligns its content with Container", async ({ page }) => {
  const styles = await readFile(
    new URL("../../packages/design-system-css/dist/index.css", import.meta.url),
    "utf8",
  );
  await page.setContent(`<!doctype html><style>${styles.replaceAll(/@font-face\s*{[^}]*}/g, "")}</style>
    <div class="cf-alert" data-variant="banner" role="status">
      <div class="cf-alert__content">Maintenance on Sunday</div>
      <button class="cf-alert__dismiss" type="button" aria-label="Dismiss">×</button>
    </div>
    <main class="cf-container">Content</main>`);
  for (const width of [320, 1000, 1600]) {
    await page.setViewportSize({ width, height: 600 });
    const bounds = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      return {
        banner: box(".cf-alert").width - document.body.clientWidth,
        start: box(".cf-alert__content").left - box("main").left,
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      };
    });
    expect(bounds).toEqual({ banner: 0, start: 0, overflow: 0 });
  }
});
