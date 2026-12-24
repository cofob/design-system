import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const frameworks = ["Native", "React", "Svelte"] as const;
type Framework = (typeof frameworks)[number];

async function openPreview(page: Page, slug: string, framework: Framework) {
  await page.goto(`/previews/${slug}/`);
  const panel = page.locator(`[data-framework-panel="${framework.toLowerCase()}"]`);
  const tab = page.locator(".astro-framework-tabs").getByRole("tab", { name: framework, exact: true });
  await expect(async () => {
    await tab.click();
    await expect(panel).toBeVisible({ timeout: 500 });
  }).toPass();
  const island = panel.locator("astro-island");
  if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return panel;
}

for (const framework of frameworks) {
  test(`${framework} Disclosure opens with the keyboard and for a link into its content`, async ({
    page,
  }) => {
    const panel = await openPreview(page, "disclosure", framework);
    const details = panel.locator("details.cf-disclosure");
    const content = panel.getByText("Node.js 24 and 2 GB of memory.");
    await expect(content).toBeHidden();
    await details.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(content).toBeVisible();
    await page.keyboard.press("Space");
    await expect(content).toBeHidden();

    // The browser reveals a fragment target in the same way as a search result.
    await panel.locator(".cf-disclosure__content").evaluate((element) => {
      element.id = "requirements";
      location.hash = "requirements";
    });
    await expect(content).toBeVisible();
    await details.locator("summary").click();
    await expect(details).not.toHaveAttribute("open");
  });

  test(`${framework} Lightbox changes images with keys and buttons and returns focus`, async ({ page }) => {
    const panel = await openPreview(page, "lightbox", framework);
    const thumbnail = panel.getByRole("link", { name: "Fir trees in a row" });
    await thumbnail.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Image viewer" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    await expect(dialog).toHaveAccessibleDescription("Fir trees in a row 2 / 3");
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByRole("img", { name: "A dark ridge under an orange sky" })).toBeVisible();
    await dialog.getByRole("button", { name: "Next image" }).click();
    await expect(dialog.getByText("1 / 3")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByText("3 / 3")).toBeVisible();
    await dialog.evaluate((element) =>
      Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished)),
    );
    const results = await new AxeBuilder({ page }).include(".cf-lightbox__dialog[open]").analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(thumbnail).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog.getByText("2 / 3")).toBeVisible();
  });

  test(`${framework} Lightbox follows a swipe and closes beside the image`, async ({ page }) => {
    const panel = await openPreview(page, "lightbox", framework);
    await panel.getByRole("link", { name: "Green hills under a blue sky" }).click();
    const dialog = page.getByRole("dialog", { name: "Image viewer" });
    const stage = dialog.locator(".cf-lightbox__stage");
    const swipe = async (from: number, to: number, y = 300) => {
      const pointer = { pointerId: 7, pointerType: "touch", isPrimary: true, bubbles: true };
      await stage.dispatchEvent("pointerdown", { ...pointer, clientX: from, clientY: 300 });
      await stage.dispatchEvent("pointerup", { ...pointer, clientX: to, clientY: y });
    };
    await swipe(250, 100);
    await expect(dialog.getByText("2 / 3")).toBeVisible();
    await swipe(100, 250);
    await expect(dialog.getByText("1 / 3")).toBeVisible();
    await swipe(100, 160, 600);
    await expect(dialog.getByText("1 / 3")).toBeVisible();
    const box = (await stage.boundingBox())!;
    await page.mouse.click(box.x + 2, box.y + 2);
    await expect(dialog).toBeHidden();
  });
}

test("Lightbox loads the neighbouring images early", async ({ page }) => {
  await openPreview(page, "lightbox", "Native");
  const requested: string[] = [];
  await page.route("**/early-*.svg", (route) => {
    requested.push(new URL(route.request().url()).pathname);
    return route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
    });
  });
  const links = page.locator('[data-framework-panel="native"] .cf-lightbox a');
  await links.evaluateAll((elements) =>
    elements.forEach((element, index) => element.setAttribute("href", `/early-${index}.svg`)),
  );
  await links.first().click();
  await expect.poll(() => [...requested].sort()).toEqual(["/early-0.svg", "/early-1.svg", "/early-2.svg"]);
});

test("Lightbox links open the full image without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
  const page = await context.newPage();
  await page.goto("/previews/lightbox/");
  await expect(page.locator(".cf-lightbox a").first()).toHaveAttribute("href", /^data:image/u);
  await expect(page.locator(".cf-lightbox__dialog")).toHaveCount(0);
  await context.close();
});

test("List links cover the row and leave its buttons usable", async ({ page }) => {
  await page.goto("/components/list/");
  const row = page.locator("#team .cf-list__item").first();
  const target = (selector: string) =>
    row.evaluate((element, inner) => {
      element.scrollIntoView({ block: "center", behavior: "instant" });
      const box = element.querySelector(inner)!.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return hit?.closest("a, button")?.tagName;
    }, selector);
  await page.locator(".astro-framework-tabs").getByRole("tab", { name: "HTML" }).first().click();
  await expect(row).toBeVisible();
  expect(await target(".cf-list__description")).toBe("A");
  expect(await target(".cf-list__leading")).toBe("A");
  expect(await target("button")).toBe("BUTTON");
});

for (const framework of ["native", "react", "svelte"] as const) {
  test(`${framework} Disclosure animates its height only if animate allows it`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
    await page.goto("/components/disclosure/");
    await expect(page.locator("astro-island[ssr]:visible")).toHaveCount(0);
    const heights = (example: string) =>
      page
        .locator(`[data-example="Disclosure/${example}"]:visible .cf-disclosure`)
        .first()
        .evaluate(async (details) => {
          const values = new Set<number>();
          details.querySelector("summary")!.click();
          const end = performance.now() + 700;
          while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            values.add(details.getBoundingClientRect().height);
          }
          return values.size;
        });
    expect(await heights("basic")).toBeGreaterThan(3);
    // One height, or two if React or Svelte opens the element one frame later.
    expect(await heights("no-animation")).toBeLessThanOrEqual(2);
  });
}

for (const slug of ["list", "disclosure", "lightbox"]) {
  test(`${slug} page fits a 320px viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(`/components/${slug}/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
