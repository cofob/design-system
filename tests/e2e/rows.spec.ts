import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const adapters = ["native", "react", "svelte"] as const;
const slugs: Record<string, string> = {
  FieldList: "field-list",
  Board: "board",
  MessageComposer: "message-composer",
  Tree: "tree",
};

async function openExample(page: Page, key: string, adapter: (typeof adapters)[number]): Promise<Locator> {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), adapter);
  await page.goto(`/components/${slugs[key.split("/")[0]!]}/`);
  const example = page.locator(`[data-example="${key}"]:visible [data-example-preview]`);
  await expect(page.locator("astro-island[ssr]:visible")).toHaveCount(0);
  await example.scrollIntoViewIfNeeded();
  return example;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).include("[data-example-preview]").analyze();
  expect(results.violations).toEqual([]);
}

const button = (example: Locator, name: string) => example.getByRole("button", { name, exact: true });
const column = (example: Locator, name: string) => example.getByRole("list", { name, exact: true });
const cards = (example: Locator, name: string) =>
  column(example, name).locator(".cf-board__content").allInnerTexts();

for (const adapter of adapters) {
  test.describe(adapter, () => {
    test("FieldList adds and removes rows and moves the focus", async ({ page }) => {
      const example = await openExample(page, "FieldList/form", adapter);
      const add = button(example, "Add guest");
      await add.focus();
      await page.keyboard.press("Enter");
      const second = example.getByRole("group", { name: "Row 2" });
      await expect(second.getByLabel("Name")).toBeFocused();
      await page.keyboard.type("Noor");
      await add.click();
      await expect(example.getByRole("group", { name: "Row 3" }).getByLabel("Name")).toBeFocused();
      await expect(add).toBeDisabled();
      await button(example, "Remove Row 1").focus();
      await page.keyboard.press("Enter");
      await expect(button(example, "Remove Row 1")).toBeFocused();
      await expect(example.locator("[aria-live]")).toHaveText("Removed Row 1");
      await expect(add).toBeEnabled();
      await expect(example.locator(".cf-field-list__row")).toHaveCount(2);

      // The names follow the position.
      await button(example, "Remove Row 2").click();
      await button(example, "Send").click();
      await expect(example.getByText("Sent:")).toHaveText("Sent: guests.0.name=Noor, guests.0.email=");
      await button(example, "Remove Row 1").click();
      await expect(add).toBeFocused();
      await expectAccessible(page);
    });

    test("FieldList shows the labels once in a wide list", async ({ page, isMobile }) => {
      const example = await openExample(page, "FieldList/columns", adapter);
      const labels = example.locator(".cf-field__label", { hasText: "Value" });
      const widths = await labels.evaluateAll((all) => all.map((label) => label.clientWidth > 1));
      expect(widths).toEqual(isMobile ? [true, true] : [true, false]);
      await expect(example.getByRole("textbox", { name: "Value" })).toHaveCount(2);
      const boxes = await example
        .locator(".cf-field-list__row")
        .first()
        .locator("input:not([type=checkbox]), .cf-field-list__remove")
        .evaluateAll((all) => all.map((element) => element.getBoundingClientRect().toJSON()));
      const center = (box: { top: number; height: number }) => box.top + box.height / 2;
      // The remove button is at the height of the first input.
      expect(Math.abs(center(boxes[0]) - center(boxes.at(-1)))).toBeLessThan(2);
    });

    test("Board moves a card with the keyboard", async ({ page }) => {
      const example = await openExample(page, "Board/basic", adapter);
      const move = button(example, "Move Buy a tent");
      await move.focus();
      await page.keyboard.press("Alt+ArrowUp");
      expect(await cards(example, "Open")).toEqual(["Buy a tent", "Print the map"]);
      await page.keyboard.press("Alt+ArrowDown");
      expect(await cards(example, "Open")).toEqual(["Print the map", "Buy a tent"]);
      await expect(move).toBeFocused();
      await page.keyboard.press("Alt+ArrowRight");
      await expect.poll(() => cards(example, "In progress")).toEqual(["Buy a tent", "Book the train"]);
      await expect(move).toBeFocused();
      await expect(example.locator(".cf-visually-hidden[aria-live]")).toHaveText(
        "Buy a tent: In progress, 1 of 2",
      );
      await page.keyboard.press("Alt+ArrowRight");
      await expect.poll(() => cards(example, "Done")).toEqual(["Buy a tent"]);
      await expect(example.getByText("No tasks").filter({ visible: true })).toHaveCount(0);
      await page.keyboard.press("Alt+ArrowRight");
      expect(await cards(example, "Done")).toEqual(["Buy a tent"]);
      await expectAccessible(page);
    });

    test("Board keeps the focus on a link of a moved card", async ({ page }) => {
      const example = await openExample(page, "Board/details", adapter);
      await example.getByRole("link", { name: "Dark theme" }).focus();
      await page.keyboard.press("Alt+ArrowRight");
      await expect(column(example, "Released").getByRole("link", { name: "Dark theme" })).toBeFocused();
      // The link covers the card, but not its menu button.
      const card = example.locator(".cf-board__card", { hasText: "Faster search" });
      await button(example, "Move Faster search").click();
      await expect(example.getByRole("menu", { name: "Move Faster search" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page).not.toHaveURL(/#issue-57$/u);
      const { height } = (await card.boundingBox())!;
      await card.click({ position: { x: 5, y: height - 5 } });
      await expect(page).toHaveURL(/#issue-57$/u);
    });

    test("Board moves a card with its menu", async ({ page }) => {
      const example = await openExample(page, "Board/basic", adapter);
      const move = button(example, "Move Buy a tent");
      await move.click();
      const menu = example.getByRole("menu", { name: "Move Buy a tent" });
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitem")).toHaveText([/^Down/, "To In progress", "To Done"]);
      await expect(menu.getByRole("menuitem").first()).toBeFocused();
      await expectAccessible(page);
      await move.click();
      await expect(menu).toHaveCount(0);
      await move.click();
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
      await expect(move).toBeFocused();
      await page.keyboard.press("Enter");
      await menu.getByRole("menuitem", { name: "To Done" }).click();
      await expect.poll(() => cards(example, "Done")).toEqual(["Buy a tent"]);
      await expect(move).toBeFocused();
      await expect(menu).toHaveCount(0);
      // The same card opens the menu again at its new place.
      await page.keyboard.press("Enter");
      await expect(menu.getByRole("menuitem")).toHaveText(["To Open", "To In progress"]);
    });

    test("Board moves a card by dragging", async ({ page, isMobile }) => {
      test.skip(isMobile, "A touch uses the menu.");
      const example = await openExample(page, "Board/basic", adapter);
      const card = (name: string) => example.locator(".cf-board__card", { hasText: name });
      const point = async (target: Locator, share: number) => {
        const box = (await target.boundingBox())!;
        const [x, y] = [box.x + box.width / 2, box.y + box.height * share];
        await page.mouse.move(x, y, { steps: 4 });
        // The browser reports the last place of a drag with the next move.
        await page.mouse.move(x + 1, y);
      };
      await point(card("Print the map"), 0.5);
      await page.mouse.down();
      await point(card("Book the train"), 0.2);
      await expect(card("Book the train")).toHaveAttribute("data-drop", "top");
      await expect(card("Print the map")).toHaveAttribute("data-dragged", "true");
      await point(example.locator(".cf-board__column").nth(2), 0.5);
      await expect(example.locator(".cf-board__column").nth(2)).toHaveAttribute("data-drop", "true");
      await point(card("Book the train"), 0.8);
      await expect(card("Book the train")).toHaveAttribute("data-drop", "bottom");
      await page.mouse.up();
      await expect.poll(() => cards(example, "In progress")).toEqual(["Book the train", "Print the map"]);
      await expect(example.locator("[data-drop], [data-dragged]")).toHaveCount(0);

      // A drop outside the board changes nothing.
      await point(card("Buy a tent"), 0.5);
      await page.mouse.down();
      await point(card("Book the train"), 0.2);
      await page.mouse.move(2, 2, { steps: 4 });
      await page.mouse.up();
      expect(await cards(example, "Open")).toEqual(["Buy a tent"]);
      await expect(example.locator("[data-drop], [data-dragged]")).toHaveCount(0);
    });

    test("MessageComposer suggests people", async ({ page, isMobile }) => {
      const example = await openExample(page, "MessageComposer/suggestions", adapter);
      const input = example.getByRole("textbox", { name: "Message" });
      const list = example.getByRole("listbox", { name: "People" });
      await input.click();
      await page.keyboard.type("Hi mail@example @");
      await expect(list.getByRole("option")).toHaveCount(3);
      await expect(input).toBeFocused();
      await expect(example.locator(".cf-visually-hidden[aria-live]")).toHaveText("People: 3");
      await page.keyboard.press("ArrowUp");
      const active = list.locator('[aria-selected="true"]');
      await expect(active).toContainText("Mira Rao");
      expect(await input.getAttribute("aria-activedescendant")).toBe(await active.getAttribute("id"));
      await expectAccessible(page);
      await page.keyboard.press("Enter");
      await expect(input).toHaveValue("Hi mail@example @Mira ");
      await expect(list).toHaveCount(0);

      await page.keyboard.type("@b");
      await expect(list.getByRole("option")).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
      await page.keyboard.press("Shift");
      await expect(list).toBeHidden();
      await page.keyboard.type("o");
      await expect(list).toBeVisible();
      await list.getByRole("option").click();
      await expect(input).toHaveValue("Hi mail@example @Mira @Bo ");
      await expect(input).toBeFocused();

      await page.keyboard.type("x");
      await input.press("Control+Home");
      await button(example, "Name a person").click();
      await expect(input).toHaveValue("@Hi mail@example @Mira @Bo x");
      await page.keyboard.press("Backspace");
      await expect(input).toHaveValue("Hi mail@example @Mira @Bo x");
      // A finger writes a new line with Enter.
      if (isMobile) return;
      await input.press("End");
      await page.keyboard.type(" @zz");
      await expect(list).toBeHidden();
      await page.keyboard.press("Tab");
      await expect(input).not.toBeFocused();
    });

    test("Tree moves items with a menu", async ({ page }) => {
      const example = await openExample(page, "Tree/move-menu", adapter);
      const rows = example.getByRole("treeitem");
      const choose = async (name: string) => {
        await button(example, "Move").click();
        await example.getByRole("menuitem", { name, exact: true }).click();
      };
      await choose("Move up");
      await expect(rows).toHaveText(["Album", "Song", "Intro", "Bonus"]);
      await choose("Move out");
      await expect(rows).toHaveText(["Album", "Intro", "Song", "Bonus"]);
      await expect(rows.nth(2)).toHaveAttribute("aria-level", "1");
      await choose("Move into the item above");
      await expect(rows.nth(2)).toHaveAttribute("aria-level", "2");
      await expect(button(example, "Move")).toBeFocused();
    });
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("FieldList shows a spare row and no buttons", async ({ page }) => {
    await page.goto("/components/field-list/");
    // The page has only the HTML examples without JavaScript. The unit tests cover React and Svelte.
    await expect(page.locator('[name="guests.1.name"]')).toBeVisible();
    for (const button of await page.locator(".cf-field-list__add, .cf-field-list__remove").all())
      await expect(button).toHaveCSS("display", "none");
  });
});
