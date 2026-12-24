import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;
const root = new URL("../../", import.meta.url);

/** Opens a component page and returns its interactive example. */
async function openExample(page: Page, framework: string, key: string): Promise<Locator> {
  const slug = key
    .split("/")[0]!
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  const example = page.locator(`[data-example="${key}"]:visible [data-example-preview]`);
  await example.scrollIntoViewIfNeeded();
  if (framework !== "native") await expect(example.locator("astro-island")).not.toHaveAttribute("ssr", "");
  return example;
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function expectAccessible(page: Page, selector: string) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  expect((await new AxeBuilder({ page }).include(selector).analyze()).violations).toEqual([]);
}

for (const framework of frameworks) {
  test(`${framework} Sidebar opens in a drawer on a narrow screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const example = await openExample(page, framework, "Sidebar/collapsible");
    // The role locator does not see the button behind the modal drawer.
    const trigger = example.locator(".cf-sidebar__toggle");
    const dialog = page.getByRole("dialog", { name: "Documentation" });
    await expect(example.getByRole("link", { name: "Themes" })).toBeHidden();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(dialog.getByRole("link", { name: "Themes" })).toHaveAttribute("aria-current", "page");
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await expectAccessible(page, "dialog[open]");

    await dialog.getByText("Reference").focus();
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("link", { name: "Tokens" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // The opened group stays open, and a wide screen shows the navigation in the page.
    await trigger.click();
    await expect(dialog.getByRole("link", { name: "Tokens" })).toBeVisible();
    await page.setViewportSize({ width: 1000, height: 700 });
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeHidden();
    await expect(example.getByRole("link", { name: "Tokens" })).toBeVisible();
  });

  test(`${framework} Sidebar groups open and close with the keyboard`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    const example = await openExample(page, framework, "Sidebar/collapsible");
    const label = example.getByText("Guides");
    await label.focus();
    await page.keyboard.press("Enter");
    await expect(example.getByRole("link", { name: "Themes" })).toBeHidden();
    await page.keyboard.press("Space");
    await expect(example.getByRole("link", { name: "Themes" })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(example.getByRole("link", { name: "Themes" })).toBeFocused();
  });

  test(`${framework} Sidebar follows a link from the drawer`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const example = await openExample(page, framework, "Sidebar/basic");
    await example.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Foundations" }).click();
    await expect(page).toHaveURL(/\/foundations\/$/);
  });

  test(`${framework} TabNav shows the current link and has one tab stop for each link`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const example = await openExample(page, framework, "TabNav/many");
    const nav = example.getByRole("navigation", { name: "Account" });
    const current = nav.getByRole("link", { name: "Exports" });
    await expect(current).toHaveAttribute("aria-current", "page");
    const inView = () =>
      current.evaluate((link) => {
        const box = link.getBoundingClientRect();
        const frame = link.closest("ul")!.getBoundingClientRect();
        return box.left >= frame.left && box.right <= frame.right;
      });
    await expect.poll(inView).toBe(true);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await current.focus();
    await page.keyboard.press("Tab");
    await expect(nav.getByRole("link", { name: "Audit log" })).toBeFocused();
    await expect(nav.getByRole("tab")).toHaveCount(0);
  });

  test(`${framework} CommandPalette opens nested pages`, async ({ page }) => {
    const example = await openExample(page, framework, "CommandPalette/pages");
    const trigger = example.getByRole("button", { name: "Preferences" });
    const dialog = page.getByRole("dialog");
    const input = dialog.getByRole("combobox");
    const active = dialog.locator("[role='option'][aria-selected='true']");
    const title = dialog.locator("[aria-live='polite']");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(active).toHaveText("Theme");
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("option")).toHaveText(["Light", "Dark"]);
    await expect(title).toHaveText("Theme");
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute("aria-activedescendant", (await active.getAttribute("id"))!);
    await expectAccessible(page, "dialog[open]");

    await page.keyboard.type("d");
    await expect(dialog.getByRole("option")).toHaveText(["Dark"]);
    await page.keyboard.press("Backspace");
    await expect(dialog.getByRole("option")).toHaveText(["Light", "Dark"]);
    await page.keyboard.press("Backspace");
    await expect(active).toHaveText("Theme");
    await expect(title).toHaveText("");

    await active.click();
    await dialog.getByRole("button", { name: "All commands" }).click();
    await expect(input).toBeFocused();
    await expect(dialog.getByRole("option")).toHaveCount(2);
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(example.locator("output")).toHaveText("dark");
    await expect(trigger).toBeFocused();
  });

  test(`${framework} CommandPalette shows results while the user types`, async ({ page }) => {
    const example = await openExample(page, framework, "CommandPalette/search");
    await example.getByRole("button", { name: "Find people" }).click();
    const dialog = page.getByRole("dialog");
    const status = dialog.getByRole("status");
    await expect(status).toHaveText("");
    await page.keyboard.type("m");
    await expect(status).toHaveText("Loading people");
    await expect(dialog.getByRole("option")).toHaveText(["Marta Costa", "Omar Haddad"]);
    await expect(status).toHaveText("");
    await expectAccessible(page, "dialog[open]");
    await page.keyboard.type("zz");
    await expect(status).toHaveText("No people found");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
}

test("AppShell puts a sidebar next to the content and its button in the bar on a narrow screen", async ({
  page,
}) => {
  const [example, styles] = await Promise.all([
    readFile(new URL("apps/showroom/src/examples/AppShell/sidebar.html", root), "utf8"),
    readFile(new URL("packages/design-system-css/dist/index.css", root), "utf8"),
  ]);
  await page.setContent(
    `<meta name="viewport" content="width=device-width"><style>${styles.replaceAll(/@font-face\s*{[^}]*}/g, "")}</style>${example}`,
  );
  const width = () => page.evaluate(() => document.documentElement.clientWidth);
  const box = async (selector: string) => (await page.locator(`.cf-app-shell > ${selector}`).boundingBox())!;
  await page.setViewportSize({ width: 1000, height: 700 });
  const [header, sidebar, main, footer] = [
    await box("header"),
    await box(".cf-sidebar"),
    await box("main"),
    await box("footer"),
  ];
  expect(header.width).toBe(await width());
  expect(sidebar.y).toBeCloseTo(header.height, 0);
  expect(sidebar.y + sidebar.height).toBeCloseTo(700, 0);
  expect(main.x).toBeCloseTo(sidebar.width, 0);
  expect(main.y).toBeCloseTo(sidebar.y, 0);
  // The footer has a margin of 1rem below it.
  expect(footer.y + footer.height).toBeCloseTo(684, 0);

  await page.locator(".cf-app-shell").evaluate((shell) => {
    shell.querySelector(":scope > header")!.before(shell.querySelector(":scope > .cf-sidebar")!);
  });
  expect((await box(".cf-sidebar")).height).toBeCloseTo(700, 0);
  expect((await box("header")).x).toBeCloseTo(sidebar.width, 0);

  await page.setViewportSize({ width: 320, height: 700 });
  const [bar, menu] = [await box("header"), await box(".cf-sidebar")];
  expect([menu.x, menu.y, bar.y]).toEqual([0, 0, 0]);
  expect(bar.x).toBeCloseTo(menu.width, 0);
  expect(bar.x + bar.width).toBeCloseTo(await width(), 0);
  expect(bar.height).toBeCloseTo(menu.height, 0);
  expect((await box("main")).x).toBe(0);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });

  test("Sidebar shows its links on a narrow screen", async ({ page }) => {
    await page.goto("/components/sidebar/");
    const example = page.locator("[data-example='Sidebar/basic']:visible").first();
    await expect(example.getByRole("link", { name: "Foundations" })).toBeVisible();
    await expect(example.getByRole("button", { name: "Menu" })).toBeHidden();
  });
});
