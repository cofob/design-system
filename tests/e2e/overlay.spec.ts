import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;

async function openPage(page: Page, slug: string, framework: (typeof frameworks)[number]) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  // Examples hydrate when they come near the screen.
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).filter({ visible: true }).first();
  return async (name: string) => {
    const element = button(name);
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
  test.describe(`${framework} overlay group`, () => {
    test("a danger confirmation starts at the safe button and works with the keyboard", async ({ page }) => {
      const button = await openPage(page, "confirm-dialog", framework);
      const trigger = await button("Delete project");
      const dialog = page.getByRole("alertdialog", { name: "Delete this project?" });
      const cancel = dialog.getByRole("button", { name: "Keep project" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(cancel).toBeFocused();
      await expect(dialog).toHaveAccessibleDescription("You cannot undo this action.");
      await expectAccessible(page, "dialog[open]");
      await page.keyboard.press("Tab");
      await expect(dialog.getByRole("button", { name: "Delete project" })).toBeFocused();
      await page.mouse.click(4, 4);
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(cancel).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(dialog).toBeHidden();
    });

    test("a pending confirmation stays open until the action ends", async ({ page }) => {
      const button = await openPage(page, "confirm-dialog", framework);
      const trigger = await button("Restart server");
      await trigger.click();
      const dialog = page.getByRole("alertdialog", { name: "Restart the server?" });
      const accept = dialog.getByRole("button", { name: "Restart" });
      await expect(accept).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(accept).toHaveAttribute("aria-busy", "true");
      await expect(accept).toBeFocused();
      // The browser can force the dialog closed on the second press.
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await dialog.getByRole("button", { name: "Cancel" }).click({ force: true });
      await expect(dialog).toBeVisible();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("a failed confirmation shows the error", async ({ page }) => {
      const button = await openPage(page, "confirm-dialog", framework);
      await (await button("Transfer project")).click();
      const dialog = page.getByRole("alertdialog", { name: "Transfer this project?" });
      await dialog.getByRole("button", { name: "Transfer" }).click();
      await expect(dialog.getByRole("alert")).toHaveText("The new owner has no account.");
      await expectAccessible(page, "dialog[open]");
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).toBeHidden();
    });

    test("a confirmation from code reports the answer and returns focus", async ({ page }) => {
      const button = await openPage(page, "confirm-dialog", framework);
      const trigger = await button("Discard draft");
      const dialog = page.getByRole("alertdialog", { name: "Discard the draft?" });
      const status = (text: string) => page.getByText(text, { exact: true }).filter({ visible: true });
      await trigger.click();
      await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
      await expectAccessible(page, "dialog[open]");
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(status("Draft saved")).toBeVisible();
      await trigger.click();
      await dialog.getByRole("button", { name: "Discard" }).click();
      await expect(status("Draft discarded")).toBeVisible();
      await expect(trigger).toBeFocused();
    });

    for (const { slug, name } of [
      { slug: "dialog", name: "About this site" },
      { slug: "drawer", name: "Open filters" },
      { slug: "command-palette", name: "" },
    ])
      test(`the page behind an open ${slug} does not scroll or move`, async ({ page, isMobile }) => {
        test.skip(isMobile, "Mobile browsers have no mouse wheel.");
        const button = await openPage(page, slug, framework);
        const trigger = name
          ? await button(name)
          : page.locator("button[aria-haspopup='dialog']").filter({ visible: true }).first();
        await trigger.scrollIntoViewIfNeeded();
        await expect(page.locator("astro-island[ssr]").filter({ has: trigger })).toHaveCount(0);
        const before = await trigger.boundingBox();
        const scroll = () => page.evaluate(() => scrollY);
        const top = await scroll();
        await trigger.click();
        await expect(page.locator("dialog:modal")).toBeVisible();
        expect(await trigger.boundingBox()).toEqual(before);
        await page.mouse.move(8, 8);
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(200);
        expect(await scroll()).toBe(top);
        await page.keyboard.press("Escape");
        await expect(page.locator("dialog:modal")).toHaveCount(0);
        await page.mouse.wheel(0, 600);
        await expect.poll(scroll).toBeGreaterThan(top);
      });

    test("long dialog content scrolls between the header and the footer", async ({ page, isMobile }) => {
      const button = await openPage(page, "dialog", framework);
      await (await button("Releases")).click();
      const dialog = page.getByRole("dialog", { name: "Releases" });
      const body = dialog.locator(".cf-dialog__body");
      await expect(body).toHaveAttribute("tabindex", "0");
      await expectAccessible(page, "dialog[open]");
      await body.focus();
      await page.keyboard.press("End");
      await expect(dialog.getByText("Version 2.1", { exact: true })).toBeInViewport();
      await expect(dialog.getByRole("heading")).toBeInViewport();
      await expect(dialog.getByRole("button", { name: "Done" })).toBeInViewport();
      const box = (await dialog.boundingBox())!;
      const viewport = page.viewportSize()!;
      if (isMobile) expect(Math.round(box.height)).toBe(viewport.height);
      else expect(box.height).toBeLessThan(viewport.height);
    });

    test("menu keys work across groups", async ({ page }) => {
      const button = await openPage(page, "dropdown-menu", framework);
      const trigger = await button("File");
      await trigger.focus();
      await page.keyboard.press("ArrowDown");
      const menu = page.getByRole("menu").filter({ has: page.getByRole("menuitem", { name: /Rename/ }) });
      const item = (name: RegExp) => menu.getByRole("menuitem", { name });
      await expect(item(/Rename/)).toBeFocused();
      await expect(menu.getByRole("group", { name: "Edit" })).toBeVisible();
      await expect(menu.getByRole("separator")).toHaveCount(2);
      await expectAccessible(page, "[role=menu][data-state=open]");
      for (const [key, name] of [
        ["ArrowDown", /Copy/],
        ["ArrowDown", /Download/],
        ["ArrowDown", /Delete/],
        ["ArrowDown", /Rename/],
        ["ArrowUp", /Delete/],
        ["Home", /Rename/],
        ["End", /Delete/],
        ["d", /Download/],
      ] as const) {
        await page.keyboard.press(key);
        await expect(item(name)).toBeFocused();
      }
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("checkbox items keep the menu open, and a radio item closes it", async ({ page }) => {
      const button = await openPage(page, "dropdown-menu", framework);
      const columns = await button("Columns");
      await columns.focus();
      await page.keyboard.press("Enter");
      const box = (name: string) => page.getByRole("menuitemcheckbox", { name });
      await expect(box("Size")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Space");
      await expect(box("Owner")).toBeChecked();
      await expect(box("Owner")).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");
      await expect(box("Size")).not.toBeChecked();
      await expect(page.getByText("Visible columns: owner").filter({ visible: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(columns).toBeFocused();

      const view = await button("View");
      await view.focus();
      await page.keyboard.press("Enter");
      const comfortable = page.getByRole("menuitemradio", { name: "Comfortable" });
      await page.keyboard.press("End");
      await expect(comfortable).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(comfortable).toBeHidden();
      await expect(page.getByText("Density: comfortable").filter({ visible: true })).toBeVisible();
      await expect(view).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(comfortable).toBeChecked();
      await expect(page.getByRole("menuitemradio", { name: "Compact" })).not.toBeChecked();
    });
  });
}
