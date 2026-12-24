import { expect, test } from "@playwright/test";
import { adapters, openFixture } from "./overlays/harness";

for (const adapter of adapters) {
  test.describe(`${adapter} overlays`, () => {
    test("CommandPalette ignores a drag to the backdrop and returns focus to a closed popover", async ({
      page,
    }) => {
      await openFixture(page, adapter);
      const trigger = page.getByRole("button", { name: "Palette popover" });
      const palette = page.getByRole("dialog", { name: "Command palette" });
      const input = page.getByRole("combobox", { name: "Search commands" });
      await trigger.click();
      await page.getByRole("button", { name: "Open palette" }).click();
      await expect(palette).toBeVisible();

      const box = (await input.boundingBox())!;
      await input.fill("draft");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(4, 4, { steps: 4 });
      await page.mouse.up();
      await expect(palette).toBeVisible();
      await expect(input).toHaveValue("draft");

      await page.mouse.click(4, 4);
      await expect(palette).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("Escape closes only the topmost surface inside a dialog", async ({ page }) => {
      await openFixture(page, adapter);
      const outer = page.getByRole("dialog", { name: "Outer", exact: true });
      await page.getByRole("button", { name: "Open outer" }).click();
      await expect(outer).toBeVisible();

      const menuTrigger = page.getByRole("button", { name: "Dialog menu" });
      await menuTrigger.click();
      await expect(page.getByRole("menuitem", { name: "One" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menuitem", { name: "One" })).toBeHidden();
      await expect(outer).toBeVisible();
      await expect(menuTrigger).toBeFocused();

      const popoverTrigger = page.getByRole("button", { name: "Dialog popover" });
      const inside = page.getByRole("button", { name: "Inside dialog popover" });
      await popoverTrigger.click();
      await inside.focus();
      await page.keyboard.press("Escape");
      await expect(inside).toBeHidden();
      await expect(outer).toBeVisible();
      await expect(popoverTrigger).toBeFocused();

      const innerTrigger = page.getByRole("button", { name: "Open inner" });
      const inner = page.getByRole("dialog", { name: "Inner", exact: true });
      for (const close of ["Escape", "button"]) {
        await innerTrigger.click();
        await expect(inner).toBeVisible();
        if (close === "Escape") await page.keyboard.press("Escape");
        else await page.getByRole("button", { name: "Close Inner" }).click();
        await expect(inner).toBeHidden();
        await expect(outer).toBeVisible();
        await expect(innerTrigger).toBeFocused();
      }

      await page.keyboard.press("Escape");
      await expect(outer).toBeHidden();
      await expect(page.getByRole("button", { name: "Open outer" })).toBeFocused();
    });

    test("a dialog that opens again before its close event arrives stays open", async ({ page }) => {
      await openFixture(page, adapter);
      const outer = page.getByRole("dialog", { name: "Outer", exact: true });
      const trigger = page.getByRole("button", { name: "Open outer" });
      await trigger.click();
      await page.evaluate(async () => {
        const button = (name: string) =>
          [...document.querySelectorAll("button")].find(
            (element) => (element.getAttribute("aria-label") ?? element.textContent?.trim()) === name,
          )!;
        button("Close Outer").click();
        // The adapters update the page in microtasks. The close event is a task, so it comes later.
        for (let index = 0; index < 20; index += 1) await Promise.resolve();
        button("Open outer").click();
      });
      await page.waitForTimeout(150);
      await expect(outer).toBeVisible();
      await expect(outer).toHaveAttribute("data-state", "open");
      await page.keyboard.press("Escape");
      await expect(outer).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test("a late close event does not take focus from another element", async ({ page }) => {
      await openFixture(page, adapter);
      await page.getByRole("button", { name: "Open outer" }).click();
      const focused = await page.evaluate(async () => {
        const input = document.createElement("input");
        document.body.append(input);
        document.querySelector<HTMLElement>("[aria-label='Close Outer']")!.click();
        for (let index = 0; index < 20; index += 1) await Promise.resolve();
        input.focus();
        await new Promise((resolve) => setTimeout(resolve, 100));
        return document.activeElement === input;
      });
      expect(focused).toBe(true);
    });

    test("a dialog ignores bubbled cancel events and drags that end on the backdrop", async ({ page }) => {
      await openFixture(page, adapter);
      const outer = page.getByRole("dialog", { name: "Outer", exact: true });
      await page.getByRole("button", { name: "Open outer" }).click();
      await page
        .locator("#file")
        .evaluate((input) => input.dispatchEvent(new Event("cancel", { bubbles: true })));
      await page.waitForTimeout(100);
      await expect(outer).toBeVisible();

      const name = await page.locator("#name").boundingBox();
      await page.mouse.move(name!.x + 10, name!.y + name!.height / 2);
      await page.mouse.down();
      await page.mouse.move(4, 4, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(100);
      await expect(outer).toBeVisible();

      await page.mouse.click(4, 4);
      await expect(outer).toBeHidden();
    });

    test("a dialog returns focus to whatever opened it last", async ({ page }) => {
      await openFixture(page, adapter);
      const outer = page.getByRole("dialog", { name: "Outer", exact: true });
      for (const name of ["Open outer", "Open remotely"]) {
        const opener = page.getByRole("button", { name });
        await opener.click();
        await expect(outer).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(outer).toBeHidden();
        await expect(opener).toBeFocused();
      }
    });

    test("a dialog opened from a menu item returns focus to the menu trigger", async ({ page }) => {
      await openFixture(page, adapter);
      const trigger = page.getByRole("button", { name: "Page menu" });
      const item = page.getByRole("menuitem", { name: "Rename" });
      const rename = page.getByRole("dialog", { name: "Rename", exact: true });
      for (const input of ["mouse", "keyboard"]) {
        if (input === "mouse") {
          await trigger.click();
          await item.click();
        } else {
          await trigger.press("Enter");
          await page.keyboard.press("r");
          await expect(item).toBeFocused();
          await page.keyboard.press("Enter");
        }
        await expect(rename).toBeVisible();
        await expect(item).toBeHidden();
        await page.keyboard.press("Escape");
        await expect(rename).toBeHidden();
        await expect(trigger).toBeFocused();
      }
    });

    test("a dialog starts at its autofocus field, or else at the close button", async ({ page }) => {
      await openFixture(page, adapter);
      await page.getByRole("button", { name: "Open outer" }).click();
      await expect(page.getByRole("button", { name: "Close Outer" })).toBeFocused();
      await page.keyboard.press("Escape");
      for (let round = 0; round < 2; round += 1) {
        await page.getByRole("button", { name: "Page menu" }).click();
        await page.getByRole("menuitem", { name: "Rename" }).click();
        await expect(page.getByRole("textbox", { name: "New name" })).toBeFocused();
        await page.keyboard.press("Escape");
      }
    });

    test("popover returns focus, and its trigger toggles it", async ({ page }) => {
      await openFixture(page, adapter);
      const trigger = page.getByRole("button", { name: "Page popover" });
      const inside = page.getByRole("button", { name: "Inside popover" });
      await trigger.click();
      await expect(inside).toBeVisible();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(trigger).toHaveAttribute("aria-controls", /.+/);
      await trigger.click();
      await expect(inside).toBeHidden();
      await page.waitForTimeout(100);
      await expect(inside).toBeHidden();

      await trigger.click();
      await inside.focus();
      await page.keyboard.press("Escape");
      await expect(inside).toBeHidden();
      await expect(trigger).toBeFocused();

      await trigger.click();
      await inside.focus();
      const outside = page.getByRole("button", { name: "Outside" });
      await outside.click();
      await expect(inside).toBeHidden();
      await expect(outside).toBeFocused();
    });

    if (adapter !== "native")
      test("a popover stays open while its owner refuses to close it", async ({ page }) => {
        await openFixture(page, adapter, "?pinned");
        const content = page.getByText("Pinned content");
        await expect(content).toBeVisible();
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
        await expect(content).toBeVisible();
        await expect(content).toHaveAttribute("data-state", "open");
        await page.mouse.click(2, 2);
        await page.waitForTimeout(150);
        await expect(content).toBeVisible();
      });

    test("menu typeahead cycles, refines, and leaves browser shortcuts alone", async ({ page }) => {
      await openFixture(page, adapter);
      await page.getByRole("button", { name: "Page menu" }).click();
      const item = (name: string) => page.getByRole("menuitem", { name });
      await expect(item("Alpha")).toBeFocused();
      await page.keyboard.press("d");
      await expect(item("Delete")).toBeFocused();
      await page.keyboard.press("d");
      await expect(item("Deploy")).toBeFocused();
      await page.keyboard.press("d");
      await expect(item("Duplicate")).toBeFocused();
      await page.waitForTimeout(600);
      await page.keyboard.type("de");
      await expect(item("Delete")).toBeFocused();
      await page.waitForTimeout(600);

      const shortcutPrevented = await page.evaluate(() => {
        const event = new KeyboardEvent("keydown", {
          key: "r",
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        });
        document.activeElement!.dispatchEvent(event);
        return event.defaultPrevented;
      });
      expect(shortcutPrevented).toBe(false);
      await expect(item("Delete")).toBeFocused();
    });

    test("Tab leaves and closes a menu", async ({ page }) => {
      await openFixture(page, adapter);
      await page.getByRole("button", { name: "Page menu" }).click();
      const alpha = page.getByRole("menuitem", { name: "Alpha" });
      await expect(alpha).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(alpha).toBeHidden();
      await expect(page.getByRole("button", { name: "After menu" })).toBeFocused();
    });

    test("tooltip can be hovered and dismissed without moving focus", async ({ page }) => {
      await openFixture(page, adapter);
      const hint = page.getByRole("button", { name: "Hint", exact: true });
      const tooltip = page.getByRole("tooltip");
      await hint.hover();
      await expect(tooltip).toBeVisible({ timeout: 2_000 });
      const box = (await tooltip.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
      await page.waitForTimeout(400);
      await expect(tooltip).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(tooltip).toBeHidden();

      await page.mouse.move(2, 2);
      await hint.hover();
      await expect(tooltip).toBeVisible({ timeout: 2_000 });
      await page.mouse.move(2, 2);
      await expect(tooltip).toBeHidden();
    });

    test("tabs stay reachable when the initial tab is disabled and mirror arrows in RTL", async ({
      page,
    }) => {
      await openFixture(page, adapter, "?rtl");
      const tabs = page.locator("#manual-tabs").getByRole("tab");
      await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
      await expect(tabs.nth(1)).toHaveAttribute("tabindex", "0");
      await expect(page.getByText("Apple panel")).toBeVisible();
      await tabs.nth(1).focus();
      await page.keyboard.press("ArrowLeft");
      await expect(tabs.nth(2)).toBeFocused();
      await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("ArrowRight");
      await expect(tabs.nth(1)).toBeFocused();
    });

    test("accordion keyboard flow ignores nested accordions and disabled items", async ({ page }) => {
      await openFixture(page, adapter);
      const summary = (name: string) => page.locator("summary", { hasText: name });
      await summary("First").click();
      await summary("Nested one").click();
      await expect(page.getByText("Nested content").first()).toBeVisible();
      await expect(summary("First").locator("..")).toHaveAttribute("open", "");
      await summary("First").focus();
      await page.keyboard.press("ArrowDown");
      await expect(summary("Third")).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(summary("First")).toBeFocused();
      await summary("Nested two").focus();
      await page.keyboard.press("ArrowDown");
      await expect(summary("Nested one")).toBeFocused();
      await summary("Locked").click({ force: true });
      await expect(summary("Locked").locator("..")).not.toHaveAttribute("open", "");
    });

    test("theme toggles agree with each other and with other tabs", async ({ page, context }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await openFixture(page, adapter);
      const other = await context.newPage();
      await other.emulateMedia({ colorScheme: "light" });
      await openFixture(other, adapter);
      const one = page.getByTestId("toggle-one");
      const two = page.getByTestId("toggle-two");
      await one.click();
      await expect(two).toHaveAttribute("data-preference", "light");
      await two.click();
      await expect(one).toHaveAttribute("data-preference", "dark");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(other.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(other.getByTestId("toggle-one")).toHaveAttribute("data-preference", "dark");
      await expect(other.getByTestId("toggle-one")).toHaveAccessibleName(/^Dark theme/);
    });

    if (adapter !== "native")
      test("a saved theme applies without a report, and a change is reported", async ({ page }) => {
        await page.addInitScript(() => {
          if (!localStorage.getItem("cf-theme")) localStorage.setItem("cf-theme", "dark");
        });
        await openFixture(page, adapter);
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        await expect(page.getByTestId("toggle-one")).toHaveAttribute("data-preference", "dark");
        await expect(page.locator("body")).not.toHaveAttribute("data-reported");
        if (adapter === "svelte") await expect(page.getByTestId("bound")).toHaveText("dark");
        await page.getByTestId("toggle-one").click();
        await expect(page.locator("body")).toHaveAttribute("data-reported", "system");
      });

    test("the showroom dialog and drawer close from their footer", async ({ page }) => {
      const label = { native: "Native", react: "React", svelte: "Svelte" }[adapter];
      for (const [path, open, actions] of [
        ["dialog", "Open dialog", ["Cancel", "Confirm"]],
        ["drawer", "Open filters", ["Apply filters"]],
      ] as const) {
        await page.goto(`/previews/${path}/`);
        await page.locator(".astro-framework-tabs").getByRole("tab", { name: label, exact: true }).click();
        const panel = page.locator(`[data-framework-panel="${adapter}"]`);
        await expect(panel).toBeVisible();
        const island = panel.locator("astro-island");
        if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "");
        const trigger = panel.getByRole("button", { name: open });
        for (const action of actions) {
          await trigger.click();
          const dialog = page.getByRole("dialog");
          await dialog.getByRole("button", { name: action }).click();
          await expect(dialog).toBeHidden();
          await expect(trigger).toBeFocused();
        }
      }
    });

    if (adapter === "svelte")
      test("a theme toggle without a provider keeps its own preference", async ({ page }) => {
        await openFixture(page, adapter);
        const toggle = page.getByTestId("standalone");
        await toggle.click();
        await expect(toggle).toHaveAttribute("data-preference", "light");
        await toggle.click();
        await expect(toggle).toHaveAttribute("data-preference", "dark");
      });

    test("a toast waits while it is hovered or focused", async ({ page }) => {
      await openFixture(page, adapter);
      await page.getByRole("button", { name: "Notify" }).click();
      const note = page.getByRole("status");
      await note.hover();
      await page.waitForTimeout(1_300);
      await expect(note).toBeVisible();
      await page.getByRole("button", { name: "Dismiss notification" }).focus();
      await page.mouse.move(2, 2);
      await page.waitForTimeout(1_300);
      await expect(note).toBeVisible();
      await page.getByRole("button", { name: "Notify" }).focus();
      await expect(note).toBeHidden({ timeout: 2_000 });
    });
  });
}
