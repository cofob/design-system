import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;

async function openPage(page: Page, slug: string, framework: (typeof frameworks)[number]) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  // Examples hydrate when they come near the screen.
  return async (role: "button" | "group" | "link" | "menubar" | "toolbar", name: string) => {
    const element = page.getByRole(role, { name, exact: true }).filter({ visible: true }).first();
    await element.scrollIntoViewIfNeeded();
    const island = page.locator("astro-island").filter({ has: element });
    if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
    return element;
  };
}

async function expectAccessible(page: Page, selector: string) {
  const { violations } = await new AxeBuilder({ page }).include(selector).analyze();
  expect(violations).toEqual([]);
}

for (const framework of frameworks) {
  test.describe(`${framework} menus`, () => {
    test("a context menu opens at the pointer and with the keyboard, and returns the focus", async ({
      page,
    }) => {
      const find = await openPage(page, "context-menu", framework);
      const area = await find("button", "report.pdf");
      const menu = page.getByRole("menu", { name: "File actions" });
      await area.focus();
      await area.click({ button: "right", position: { x: 20, y: 10 } });
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitem", { name: "Rename" })).toBeFocused();
      const areaBox = (await area.boundingBox())!;
      const menuBox = (await menu.boundingBox())!;
      expect(Math.abs(menuBox.x - areaBox.x - 20)).toBeLessThanOrEqual(3);
      expect(Math.abs(menuBox.y - areaBox.y - 10)).toBeLessThanOrEqual(3);
      await expectAccessible(page, "[role=menu][data-state=open]");
      await page.keyboard.press("ArrowDown");
      await expect(menu.getByRole("menuitem", { name: "Delete" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(area).toBeFocused();

      await page.keyboard.press("Shift+F10");
      await expect(menu.getByRole("menuitem", { name: "Rename" })).toBeFocused();
      expect(Math.abs((await menu.boundingBox())!.x - areaBox.x)).toBeLessThanOrEqual(3);
      await page.keyboard.press("Enter");
      await expect(menu).toBeHidden();
      await expect(area).toBeFocused();
    });

    test("a context menu closes after a press outside, a scroll, and a resize", async ({ page }) => {
      const find = await openPage(page, "context-menu", framework);
      const area = await find("button", "report.pdf");
      const menu = page.getByRole("menu", { name: "File actions" });
      await area.click({ button: "right" });
      await expect(menu).toBeVisible();
      await page.mouse.click(2, 300);
      await expect(menu).toBeHidden();
      await area.click({ button: "right" });
      await expect(menu).toBeVisible();
      await page.evaluate(() => window.scrollBy(0, 40));
      await expect(menu).toBeHidden();
      await area.click({ button: "right" });
      await expect(menu).toBeVisible();
      const { width, height } = page.viewportSize()!;
      await page.setViewportSize({ width: width - 20, height });
      await expect(menu).toBeHidden();
    });

    test("a context menu has the items of the clicked row and stays in the window", async ({ page }) => {
      const find = await openPage(page, "context-menu", framework);
      const locked = await find("link", "budget.csv");
      await locked.click({ button: "right" });
      const menu = page.getByRole("menu", { name: "Actions for budget.csv" });
      await expect(menu.getByRole("menuitem", { name: "Download budget.csv" })).toBeFocused();
      await expect(menu.getByRole("menuitem", { name: "Delete" })).toBeDisabled();
      const free = await find("link", "report.pdf");
      await page.keyboard.press("Escape");
      await free.click({ button: "right" });
      const next = page.getByRole("menu", { name: "Actions for report.pdf" });
      await next.getByRole("menuitem", { name: "Delete" }).click();
      await expect(page.getByText("delete: report.pdf").filter({ visible: true })).toBeVisible();

      const { width, height } = page.viewportSize()!;
      const map = await find("group", "Map");
      const mapBox = (await map.boundingBox())!;
      const corner = { x: mapBox.x + mapBox.width - 24, y: mapBox.y + mapBox.height - 24 };
      await page.mouse.click(corner.x, corner.y, { button: "right" });
      const actions = page.getByRole("menu", { name: "Map actions" });
      await expect(actions).toBeVisible();
      const actionsBox = (await actions.boundingBox())!;
      expect(actionsBox.x + actionsBox.width).toBeLessThanOrEqual(width);
      expect(actionsBox.y + actionsBox.height).toBeLessThanOrEqual(height);
      await page.keyboard.press("Tab");
      await expect(actions).toBeHidden();
    });

    test("a menu bar is one tab stop with arrow keys and typeahead", async ({ page }) => {
      const find = await openPage(page, "menu-bar", framework);
      const bar = await find("menubar", "Editor");
      const item = (name: string) => bar.getByRole("menuitem", { name, exact: true });
      await item("File").focus();
      await page.keyboard.press("ArrowRight");
      await expect(item("Edit")).toBeFocused();
      await expect(item("Edit")).toHaveAttribute("tabindex", "0");
      await expect(item("File")).toHaveAttribute("tabindex", "-1");
      await page.keyboard.press("ArrowRight");
      await expect(item("File")).toBeFocused();
      await page.keyboard.press("e");
      await expect(item("Edit")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(item("Undo")).toBeFocused();
      await expect(item("Edit")).toHaveAttribute("aria-expanded", "true");
      await expectAccessible(page, "[role=menubar]");
      await page.keyboard.press("ArrowLeft");
      await expect(item("New")).toBeFocused();
      await expect(item("Undo")).toBeHidden();
      await page.keyboard.press("End");
      await expect(item("Open")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(item("File")).toBeFocused();
      await expect(item("New")).toBeHidden();
      await page.keyboard.press("ArrowUp");
      await expect(item("Open")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(item("Open")).toBeHidden();
      await expect(item("File")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Tab");
      await expect(item("New")).toBeHidden();
      await expect(bar.locator(":focus")).toHaveCount(0);
    });

    test("the pointer opens the other menus of a bar while one is open", async ({ page, isMobile }) => {
      test.skip(isMobile, "The device has no pointer that hovers.");
      const find = await openPage(page, "menu-bar", framework);
      const bar = await find("menubar", "Editor");
      const item = (name: string) => bar.getByRole("menuitem", { name, exact: true });
      await item("Edit").hover();
      await expect(item("Undo")).toBeHidden();
      await item("File").click();
      await expect(item("New")).toBeVisible();
      await item("Edit").hover();
      await expect(item("Undo")).toBeVisible();
      await expect(item("New")).toBeHidden();
      // The click that follows keeps the menu open.
      await item("Edit").click();
      await expect(item("Undo")).toBeVisible();
      await item("Edit").click();
      await expect(item("Undo")).toBeHidden();
    });

    test("a submenu works with the arrow keys", async ({ page }) => {
      const find = await openPage(page, "dropdown-menu", framework);
      const trigger = await find("button", "Share");
      await trigger.focus();
      await page.keyboard.press("Enter");
      const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
      await expect(item("Copy link")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowRight");
      await expect(item("PDF")).toBeFocused();
      await expect(item("Export")).toHaveAttribute("aria-expanded", "true");
      await expectAccessible(page, "[role=menu][data-state=open]");
      await page.keyboard.press("ArrowLeft");
      await expect(item("Export")).toBeFocused();
      await expect(item("PDF")).toBeHidden();
      await page.keyboard.press("Enter");
      await expect(item("PDF")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(item("Export")).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowDown");
      await expect(item("CSV")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(item("Copy link")).toBeHidden();
      await expect(item("CSV")).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("a submenu opens under the pointer and stays open on the way to it", async ({ page, isMobile }) => {
      const find = await openPage(page, "dropdown-menu", framework);
      const trigger = await find("button", "Share");
      await trigger.click();
      const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
      if (isMobile) {
        await item("Export").tap();
        await expect(item("CSV")).toBeVisible();
        const box = (await item("CSV").boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
        await item("CSV").tap();
        await expect(item("CSV")).toBeHidden();
        return;
      }
      await item("Export").hover();
      await expect(item("CSV")).toBeVisible();
      const from = (await item("Export").boundingBox())!;
      const to = (await item("CSV").boundingBox())!;
      // The straight line to CSV crosses Print.
      await page.mouse.move(from.x + from.width - 30, from.y + from.height - 4);
      await page.mouse.move(to.x + 12, to.y + to.height / 2, { steps: 8 });
      await expect(item("CSV")).toBeVisible();
      await page.waitForTimeout(400);
      await expect(item("CSV")).toBeVisible();
      await item("Copy link").hover();
      await expect(item("CSV")).toBeHidden();
    });

    test("the arrow keys follow the text direction", async ({ page }) => {
      const find = await openPage(page, "menu-bar", framework);
      const bar = await find("menubar", "Drawing");
      await page.evaluate(() => (document.documentElement.dir = "rtl"));
      const item = (name: string) => bar.getByRole("menuitem", { name, exact: true });
      await item("File").focus();
      await page.keyboard.press("ArrowLeft");
      await expect(item("View")).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect(item("Export")).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(item("PNG")).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(item("Export")).toBeFocused();
    });

    test("an icon button shows its name and shortcut", async ({ page }) => {
      const find = await openPage(page, "icon-button", framework);
      const button = await find("button", "Duplicate");
      const tooltip = page.locator(".cf-button-tooltip");
      await expect(button).toHaveAttribute("aria-keyshortcuts", "Control+D Meta+D");
      await expect(button).not.toHaveAttribute("title");
      await button.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      await expect(tooltip).toHaveText("DuplicateCtrl+D");
      await expect(button).toHaveAccessibleName("Duplicate");
      await expect(button).toHaveAccessibleDescription("");
      await expectAccessible(page, ".cf-button-tooltip");
      await page.keyboard.press("Escape");
      await expect(tooltip).toHaveCount(0);
      await page.keyboard.press("Tab");
      await expect(tooltip).toHaveText("DeleteDelete");
      await page.keyboard.press("Tab");
      await expect(tooltip).toHaveCount(0);
    });

    test("toggle buttons show their names and keep the arrow keys", async ({ page }) => {
      const find = await openPage(page, "toggle-group", framework);
      const group = await find("toolbar", "Tool");
      const tooltip = page.locator(".cf-button-tooltip");
      await group.getByRole("button", { name: "Move" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(group.getByRole("button", { name: "Rotate" })).toBeFocused();
      await expect(tooltip).toHaveText("RotateE");
      await page.keyboard.press("Space");
      await expect(tooltip).toHaveCount(0);
      await expect(group.getByRole("button", { name: "Rotate" })).toHaveAttribute("aria-pressed", "true");
    });

    test("the smallest buttons have a target of 24px", async ({ page }) => {
      const find = await openPage(page, "icon-button", framework);
      const button = await find("button", "Extra small");
      for (const density of ["comfortable", "compact", "dense"]) {
        await page.evaluate((value) => (document.documentElement.dataset.density = value), density);
        const box = (await button.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(24);
        expect(box.height).toBeGreaterThanOrEqual(24);
      }
    });

    test("shortcuts have the keys of an Apple keyboard on Apple platforms", async ({ page }) => {
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "platform", { get: () => "MacIntel", configurable: true }),
      );
      await page.addInitScript(() =>
        Object.defineProperty(navigator, "userAgentData", { get: () => undefined, configurable: true }),
      );
      const find = await openPage(page, "menu-bar", framework);
      const bar = await find("menubar", "Drawing");
      await bar.getByRole("menuitem", { name: "File", exact: true }).click();
      await expect(bar.locator(".cf-menu__shortcut")).toHaveText("⌘S");
    });
  });
}
