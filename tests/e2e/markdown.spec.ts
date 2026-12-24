import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const adapters = ["native", "react", "svelte"] as const;
type Adapter = (typeof adapters)[number];

async function openAdapter(page: Page, adapter: Adapter) {
  const preview = page.locator("[data-framework-preview]");
  const tab = preview.locator(`[data-framework-tab="${adapter}"]`);
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 500 });
  }).toPass();
  const panel = preview.locator(`[data-framework-panel="${adapter}"]`);
  await expect(panel.locator(".cf-markdown")).toBeVisible();
  if (adapter !== "native") await expect(panel.locator("[data-cf-copy-managed]")).toHaveCount(1);
  return panel;
}

for (const theme of ["light", "dark"] as const) {
  test(`Markdown has no axe violations and renders the same in every adapter: ${theme} @a11y`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
    await page.goto("/previews/markdown/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

    const results = [];
    for (const adapter of adapters) {
      const panel = await openAdapter(page, adapter);
      const axe = await new AxeBuilder({ page })
        .include(`[data-framework-panel="${adapter}"]`)
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(axe.violations, adapter).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, adapter).toBeLessThanOrEqual(0);
      const html = await panel.locator(".cf-markdown").evaluate((root) => {
        const describe = (element: Element): unknown => [
          element.localName,
          [...element.attributes]
            .filter(({ name }) => name !== "data-cf-copy-managed")
            .map(({ name, value }) => `${name}=${value.replace(/^(#?)(?:native|react|svelte)-/u, "$1")}`)
            .sort(),
          Math.round(element.getBoundingClientRect().height),
          element.children.length > 0 ? [...element.children].map(describe) : element.textContent,
        ];
        return describe(root);
      });
      results.push({ aria: await panel.locator(".cf-markdown").ariaSnapshot(), html });
    }
    const [native, react, svelte] = results;
    const plain = (value: unknown) => JSON.stringify(value).replaceAll(/#(?:native|react|svelte)-/gu, "#");
    expect(plain(react)).toBe(plain(native));
    expect(plain(svelte)).toBe(plain(native));
  });
}

for (const adapter of adapters) {
  test(`Markdown works with the keyboard: ${adapter}`, async ({ context, page }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/previews/markdown/");
    const panel = await openAdapter(page, adapter);

    // The heading link is hidden until it has focus.
    const headingLink = panel.getByRole("link", { name: "Link to Setup" });
    await headingLink.focus();
    await expect(headingLink).toHaveCSS("opacity", "1");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`#${adapter}-setup$`));

    await headingLink.focus();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("link", { name: "API" })).toBeFocused();
    await page.keyboard.press("Tab");
    const footnote = panel.getByRole("link", { name: "Footnote 1" });
    await expect(footnote).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("group", { name: "Table" })).toBeFocused();
    await page.keyboard.press("Tab");
    const copy = panel.getByRole("button", { name: "Copy js code" });
    await expect(copy).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panel.getByRole("button", { name: "Code copied to clipboard" })).toBeFocused();
    await expect(panel.locator("[data-cf-copy-status]")).toHaveText("Copied to clipboard.");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('applyTheme("system");');
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("group", { name: "js code" })).toBeFocused();

    // The footnote and the way back.
    await footnote.press("Enter");
    await expect(page).toHaveURL(new RegExp(`#${adapter}-fn-1$`));
    await panel.getByRole("link", { name: "Back to reference 1" }).press("Enter");
    await expect(page).toHaveURL(new RegExp(`#${adapter}-fnref-1$`));
  });

  test(`Markdown keeps elements while text streams: ${adapter}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), adapter);
    await page.goto("/components/markdown/");
    const example = page.locator('[data-example="Markdown/streaming"]:visible');
    await example.scrollIntoViewIfNeeded();
    const start = example.getByRole("button", { name: "Stream" });
    await expect(async () => {
      await start.click();
      await expect(example.locator(".cf-markdown pre")).toHaveCount(0, { timeout: 300 });
    }).toPass();
    const heading = example.getByRole("heading", { name: "Answer" });
    await heading.evaluate((element) => element.setAttribute("data-kept", ""));
    await expect(example.locator(".cf-markdown pre")).toContainText("npm run build:site");
    await expect(heading).toHaveAttribute("data-kept", "");
  });
}

test("Markdown fits a narrow screen and right-to-left text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/previews/markdown/");
  for (const direction of ["ltr", "rtl"]) {
    await page.evaluate((value) => (document.documentElement.dir = value), direction);
    for (const adapter of adapters) {
      const panel = await openAdapter(page, adapter);
      const outside = await panel.locator(".cf-markdown").evaluate((root) => {
        const bounds = root.getBoundingClientRect();
        return [...root.querySelectorAll(":scope > *, li, .cf-checkbox")]
          .filter((element) => {
            const { left, right } = element.getBoundingClientRect();
            return left < bounds.left - 1 || right > bounds.right + 1;
          })
          .map((element) => element.outerHTML.slice(0, 80));
      });
      expect(outside, `${adapter} ${direction}`).toEqual([]);
    }
  }
});
