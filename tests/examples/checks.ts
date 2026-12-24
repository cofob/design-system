import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    // Chromium writes this for a WebGL canvas when it draws without a GPU. The page cannot prevent it.
    if (message.text().includes("GPU stall due to ReadPixels")) return;
    if (message.type() === "error" || message.type() === "warning") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join("\n")}`)).toEqual([]);
}

export async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/** On a wide screen, the visible content of the page must not hang at one side. */
export async function expectBalanced(page: Page) {
  const margins = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll("nav, aside, main, footer, main *")]
      .filter((element) => element.checkVisibility() && element.children.length === 0)
      .map((element) => element.getBoundingClientRect())
      .filter(({ width, height, top }) => width > 1 && height > 1 && top < innerHeight * 2);
    return {
      left: Math.min(...boxes.map(({ left }) => left)),
      right: document.documentElement.clientWidth - Math.max(...boxes.map(({ right }) => right)),
      width: innerWidth,
    };
  });
  expect(Math.abs(margins.left - margins.right), JSON.stringify(margins)).toBeLessThan(margins.width * 0.15);
}

const widths = [320, 768, 1024, 1920, 2560, 3440, 3840];

/**
 * Checks one route in both themes on a phone and a desktop: axe and console. The dark theme also checks the
 * layout from small phones to ultrawide screens.
 */
export function checkRoute(path: string, readyText: string) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} in the ${colorScheme} theme @a11y`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.emulateMedia({ colorScheme });
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(path, { waitUntil: "networkidle" });
        await expect(page.getByText(readyText, { exact: true }).first()).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
        await expectAccessible(page);
        await expectNoOverflow(page);
      }
      if (colorScheme === "dark")
        for (const width of widths) {
          await page.setViewportSize({ width, height: width > 1000 ? 1080 : 844 });
          await expectNoOverflow(page);
          if (width >= 1920) await expectBalanced(page);
        }
      expect(errors).toEqual([]);
    });
  }
}

/** The saved theme must come from the script in <head>, before any module runs. */
export function checkTheme(path = "/") {
  test("applies the saved theme before the first paint", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => localStorage.setItem("cf-theme", "dark"));
    await page.route(/\.js$/, (route) =>
      route.request().url().endsWith("/theme.js") ? route.continue() : route.abort(),
    );
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("keeps the selected theme after a reload", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(path, { waitUntil: "networkidle" });
    const toggle = page.getByRole("button", { name: /Switch to/ });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAccessibleName("Dark theme. Switch to System theme.");
  });
}
