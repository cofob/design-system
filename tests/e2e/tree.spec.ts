import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const adapters = ["native", "react", "svelte"] as const;

async function openExample(page: Page, key: string, adapter: (typeof adapters)[number]): Promise<Locator> {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), adapter);
  await page.goto(`/components/${key.split("/")[0]!.toLowerCase()}/`);
  const example = page.locator(`[data-example="${key}"]:visible [data-example-preview]`);
  await expect(page.locator("astro-island[ssr]:visible")).toHaveCount(0);
  await example.scrollIntoViewIfNeeded();
  return example;
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).include("[data-example-preview]").analyze();
  expect(results.violations).toEqual([]);
}

const rowIn = (example: Locator) => (name: string) =>
  example.getByRole("treeitem", { name, exact: true }).filter({ visible: true });

for (const adapter of adapters) {
  test.describe(adapter, () => {
    test("Tree moves, opens, and selects with the keyboard", async ({ page }) => {
      const example = await openExample(page, "Tree/basic", adapter);
      const row = rowIn(example);
      await expect(example.getByRole("tree", { name: "Files" })).toBeVisible();
      await expect(example.locator('.cf-tree [tabindex="0"]')).toHaveCount(1);
      await expect(row("App.tsx")).toHaveAttribute("tabindex", "0");
      await expect(row("App.tsx")).toHaveAttribute("aria-level", "2");
      await expect(row("App.tsx")).toHaveAttribute("aria-posinset", "2");
      await expect(row("App.tsx")).toHaveAttribute("aria-setsize", "2");

      await row("App.tsx").focus();
      await page.keyboard.press("ArrowUp");
      await expect(row("components")).toBeFocused();
      await expect(row("components")).toHaveAttribute("aria-selected", "true");
      await expect(row("App.tsx")).toHaveAttribute("aria-selected", "false");
      await page.keyboard.press("ArrowRight");
      await expect(row("components")).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("ArrowRight");
      await expect(row("Button.tsx")).toBeFocused();
      await expect(row("Button.tsx")).toHaveAttribute("aria-level", "3");
      await page.keyboard.press("ArrowLeft");
      await expect(row("components")).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(row("Button.tsx")).toHaveCount(0);
      await page.keyboard.press("End");
      await expect(row("package.json")).toBeFocused();
      await page.keyboard.press("p");
      await expect(row("public")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(row("logo.svg")).toBeVisible();
      await page.keyboard.press("Home");
      await page.keyboard.press("*");
      await expect(row("src")).toHaveAttribute("aria-expanded", "true");
      await expect(example.locator('.cf-tree [tabindex="0"]')).toHaveCount(1);
      await expectAccessible(page);
    });

    test("Tree gives the focus to the parent that closes", async ({ page }) => {
      const example = await openExample(page, "Tree/basic", adapter);
      const row = rowIn(example);
      await row("App.tsx").click();
      await row("src").locator(".cf-tree__toggle").click();
      await expect(row("App.tsx")).toHaveCount(0);
      await expect(row("src")).toBeFocused();
      await expect(row("src")).toHaveAttribute("aria-selected", "false");
    });

    test("Tree selects several items", async ({ page }) => {
      const example = await openExample(page, "Tree/multiple", adapter);
      const row = rowIn(example);
      const selected = example.locator("p");
      await row("Invoices").click();
      await expect(selected).toHaveText("Selected: invoices");
      await row("Drafts").click({ modifiers: ["ControlOrMeta"] });
      await expect(selected).toHaveText("Selected: invoices, drafts");
      await row("Invoices").click({ modifiers: ["ControlOrMeta"] });
      await expect(selected).toHaveText("Selected: drafts");
      await row("Drafts").click();
      await row("Invoices").click({ modifiers: ["Shift"] });
      await expect(selected).toHaveText("Selected: travel, drafts, invoices");
      await page.keyboard.press("Shift+ArrowDown");
      await expect(selected).toHaveText("Selected: drafts, travel");
      await page.keyboard.press("Control+ArrowUp");
      await expect(row("Invoices")).toBeFocused();
      await page.keyboard.press("Space");
      await expect(selected).toHaveText("Selected: drafts, travel, invoices");
      await page.keyboard.press("ControlOrMeta+a");
      await expect(example.locator('[aria-selected="true"]')).toHaveCount(5);
    });

    test("Tree follows links", async ({ page }) => {
      const example = await openExample(page, "Tree/links", adapter);
      const row = rowIn(example);
      await expect(row("Installation")).toHaveAttribute("aria-current", "page");
      await row("Installation").focus();
      await page.keyboard.press("ArrowDown");
      await expect(row("Themes")).toBeFocused();
      await expect(row("Installation")).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#themes$/);
      await expect(row("Themes")).toHaveAttribute("aria-current", "page");
      await expect(row("Installation")).not.toHaveAttribute("aria-current", "page");
      // A group without a link opens and closes.
      await row("Guides").click();
      await expect(row("Themes")).toHaveCount(0);
      await row("Introduction").click();
      await expect(page).toHaveURL(/#introduction$/);
    });

    test("Tree changes names in place", async ({ page }) => {
      const example = await openExample(page, "Tree/rename", adapter);
      const row = rowIn(example);
      const input = example.getByRole("textbox", { name: "New title" });
      await row("Arrival").focus();
      await page.keyboard.press("F2");
      await expect(input).toBeFocused();
      await expectAccessible(page);
      await page.keyboard.type("Departure");
      await page.keyboard.press("Enter");
      await expect(row("Departure")).toBeFocused();
      await expect(input).toHaveCount(0);

      await row("The harbor").dblclick();
      await expect(input).toHaveValue("The harbor");
      await page.keyboard.type("No");
      await page.keyboard.press("Escape");
      await expect(row("The harbor")).toBeFocused();

      await example.getByRole("button", { name: "Rename" }).click();
      await expect(input).toBeFocused();
      await page.keyboard.type("Port");
      await row("Notes").click();
      await expect(row("Port")).toBeVisible();
      await expect(row("Notes")).toBeFocused();
    });

    test("Tree moves items with the keyboard", async ({ page }) => {
      const example = await openExample(page, "Tree/move", adapter);
      const row = rowIn(example);
      const names = example.locator(".cf-tree__label:visible");
      await row("colors.json").click();
      await page.keyboard.press("Alt+ArrowUp");
      await expect(names).toHaveText(["Design", "colors.json", "sketch.png", "Texts", "readme.md"]);
      await expect(row("colors.json")).toBeFocused();
      await page.keyboard.press("Alt+ArrowLeft");
      await expect(names).toHaveText(["Design", "sketch.png", "colors.json", "Texts", "readme.md"]);
      await expect(row("colors.json")).toBeFocused();
      await expect(row("colors.json")).toHaveAttribute("aria-level", "1");
      await page.keyboard.press("Alt+ArrowDown");
      await expect(names).toHaveText(["Design", "sketch.png", "Texts", "readme.md", "colors.json"]);
      await expect(row("colors.json")).toBeFocused();
      await page.keyboard.press("Alt+ArrowRight");
      await expect(row("colors.json")).toHaveAttribute("aria-level", "2");
      await expect(row("colors.json")).toBeFocused();
      // canMove does not allow an item in a file.
      await page.keyboard.press("Alt+ArrowRight");
      await expect(row("colors.json")).toHaveAttribute("aria-level", "2");
    });

    test("Tree moves items by dragging", async ({ page, isMobile }) => {
      test.skip(isMobile, "A touch does not drag here.");
      const example = await openExample(page, "Tree/move", adapter);
      const row = rowIn(example);
      const names = example.locator(".cf-tree__label:visible");
      await row("sketch.png").click();
      await row("colors.json").click({ modifiers: ["ControlOrMeta"] });
      await row("sketch.png").dragTo(row("Texts"));
      await expect(names).toHaveText(["Design", "Texts", "readme.md", "sketch.png", "colors.json"]);
      const height = (await row("Texts").boundingBox())!.height;
      await row("Texts").dragTo(row("Design"), { targetPosition: { x: 60, y: 3 } });
      await expect(names).toHaveText(["Texts", "readme.md", "sketch.png", "colors.json", "Design"]);
      // An item does not move into its own child.
      await row("Texts").dragTo(row("readme.md"), { targetPosition: { x: 60, y: height - 3 } });
      await expect(names).toHaveText(["Texts", "readme.md", "sketch.png", "colors.json", "Design"]);
      await expect(example.locator("[data-drop]")).toHaveCount(0);
    });

    test("Tree reaches the buttons of a row", async ({ page }) => {
      const example = await openExample(page, "Tree/actions", adapter);
      const row = rowIn(example);
      await expect(example.locator('.cf-tree [tabindex="0"]')).toHaveCount(1);
      await row("Car").focus();
      await page.keyboard.press("ArrowDown");
      await expect(row("Body")).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(example.getByRole("button", { name: "Hide Body" })).toBeFocused();
      await expect(example.getByRole("button", { name: "Hide Body" })).toHaveCSS("opacity", "1");
      await page.keyboard.press("Enter");
      await expect(example.getByRole("button", { name: "Show Body" })).toBeFocused();
      await expectAccessible(page);
      await page.keyboard.press("Tab");
      await expect(example.locator(":focus")).toHaveCount(0);
      await expect(example.locator('.cf-tree [tabindex="0"]')).toHaveCount(1);
      await example.getByRole("button", { name: "Show Wheels" }).click();
      await expect(row("Wheels")).toHaveAttribute("aria-selected", "false");
    });

    test("Tree reports open and right click", async ({ page }) => {
      const example = await openExample(page, "Tree/open", adapter);
      const row = rowIn(example);
      const text = example.locator("p");
      await row("Camera").click();
      await page.keyboard.press("l");
      await expect(row("Camera")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(text).toHaveText("Open camera");
      await row("Lamp").dblclick();
      await expect(text).toHaveText("Open lamp");
      await row("Camera").click({ button: "right" });
      await expect(text).toHaveText("Menu of camera");
      await expect(row("Camera")).toHaveAttribute("aria-selected", "true");
    });

    test("Listbox moves and selects with the keyboard", async ({ page }) => {
      const example = await openExample(page, "Listbox/multiple", adapter);
      const option = (name: string) => example.getByRole("option", { name });
      const selected = example.locator("p");
      await expect(example.locator('.cf-listbox [tabindex="0"]')).toHaveCount(1);
      await option("Mira").focus();
      await page.keyboard.press("ArrowDown");
      await expect(selected).toHaveText("Selected: noor");
      await page.keyboard.press("Shift+End");
      await expect(selected).toHaveText("Selected: noor, tariq");
      await page.keyboard.press("ArrowUp");
      await expect(option("Sam")).toBeFocused();
      await expect(selected).toHaveText("Selected: noor, tariq");
      await page.keyboard.press("Home");
      await expect(selected).toHaveText("Selected: mira");
      await page.keyboard.press("t");
      await expect(option("Tariq")).toBeFocused();
      await expect(selected).toHaveText("Selected: tariq");
      await page.keyboard.press("Space");
      await expect(selected).toHaveText("Selected: none");
      await expectAccessible(page);
    });

    test("Listbox opens an option", async ({ page }) => {
      const example = await openExample(page, "Listbox/open", adapter);
      const text = example.locator("p");
      await example.getByRole("option", { name: "January" }).click();
      await page.keyboard.press("Enter");
      await expect(text).toHaveText("Opened: january");
      await example.getByRole("option", { name: "February" }).dblclick();
      await expect(text).toHaveText("Opened: february");
    });
  });
}

test("Tree shows all items without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/components/tree/`);
  await expect(
    page.locator('[data-example="Tree/basic"] .cf-tree__label', { hasText: "logo.svg" }).first(),
  ).toBeVisible();
  await context.close();
});
