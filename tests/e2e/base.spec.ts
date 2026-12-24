import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const dist = new URL("../../packages/design-system-css/dist/", import.meta.url);
const origin = "https://base.test";

/** Opens a page with the built CSS and controllers, without the showroom styles. */
async function openPage(page: Page, body: string) {
  await page.route("**/*", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") {
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html lang="en"><head><title>Base</title><link rel="icon" href="data:," />
          <meta name="viewport" content="width=device-width" /><link rel="stylesheet" href="/index.css" />
          </head><body class="cf-app-shell">${body}<script type="module">
          import { initDesignSystem } from "/index.js"; initDesignSystem(); document.body.dataset.ready = "true";
          </script></body></html>`,
      });
    }
    const file = await readFile(new URL(pathname.slice(1), dist)).catch(() => undefined);
    if (!file) return route.fulfill({ status: 404 });
    const type = pathname.endsWith(".js")
      ? "text/javascript"
      : pathname.endsWith(".css")
        ? "text/css"
        : "font/woff2";
    return route.fulfill({ contentType: type, body: file });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(origin);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

const navbar = `<nav class="cf-navbar" aria-label="Site" data-cf-navbar data-sticky="true" data-surface="translucent">
  <a class="cf-navbar__brand" href="/">Docs</a>
  <details class="cf-navbar__mobile" data-cf-navbar-disclosure>
    <summary class="cf-navbar__menu-trigger" data-cf-navbar-trigger><span class="cf-visually-hidden">Menu</span></summary>
  </details>
  <div class="cf-navbar__navigation" data-cf-navbar-panel>
    <ul class="cf-navbar__links"><li><a class="cf-navbar__link" href="/a/">A</a></li></ul>
  </div>
</nav>`;
const sections = Array.from({ length: 40 }, (_, index) => index + 1);
const article = `<div class="cf-container"><div class="cf-split" data-sticky="true">
  <div class="cf-split__side">
    <nav class="cf-table-of-contents" aria-label="Contents" data-cf-table-of-contents><ol class="cf-table-of-contents__list">
      ${sections.map((id) => `<li><a class="cf-table-of-contents__link" href="#s${id}">Section ${id}</a></li>`).join("")}
    </ol></nav>
  </div>
  <main class="cf-split__content">
    ${sections.map((id) => `<h2 id="s${id}">Section ${id}</h2><p style="block-size: 20rem">Text</p>`).join("")}
  </main>
</div></div>`;

test("each Container size gives its width", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 800 });
  await openPage(
    page,
    ["narrow", "default", "wide", "full"]
      .map((size) => `<div class="cf-container" id="${size}" data-size="${size}">Text</div>`)
      .join(""),
  );
  const pageWidth = await page.evaluate(() => document.body.clientWidth);
  expect((await box(page, "#narrow")).width).toBe(42 * 16);
  expect((await box(page, "#default")).width).toBe(64 * 16);
  expect((await box(page, "#wide")).width).toBe(80 * 16);
  expect((await box(page, "#full")).width).toBe(pageWidth);
  await page.setViewportSize({ width: 360, height: 800 });
  expect((await box(page, "#wide")).width).toBeLessThanOrEqual(360 - 32);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("a nested Stack or Inline without a gap has its default gap", async ({ page }) => {
  const nested = `<div class="cf-stack"><i></i></div><div class="cf-inline"><i></i></div>`;
  await openPage(
    page,
    `<div class="cf-stack" data-gap="none"><div class="cf-inline" data-gap="xl">${nested}</div></div>`,
  );
  await expect(page.locator(".cf-inline .cf-stack")).toHaveCSS("row-gap", "16px");
  await expect(page.locator(".cf-inline .cf-inline")).toHaveCSS("row-gap", "12px");
  await expect(page.locator("body > .cf-stack")).toHaveCSS("row-gap", "0px");
});

test("with reduced motion, only elements with a transition have one", async ({ page }) => {
  await openPage(page, `<div id="plain">Text</div><button class="cf-button" type="button">Save</button>`);
  expect(
    await page.locator("#plain").evaluate((element) => {
      element.style.inlineSize = "10rem";
      const before = element.getBoundingClientRect().width;
      element.style.inlineSize = "20rem";
      return [before, element.getBoundingClientRect().width];
    }),
  ).toEqual([160, 320]);
  await expect(page.locator(".cf-button")).not.toHaveCSS("transition-property", "none");
});

test("Split shows one column in a narrow container and two in a wide one", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await openPage(
    page,
    `<div id="frame"><div class="cf-split" style="--cf-split-side-width: 10rem">
      <div class="cf-split__side">Side</div><div class="cf-split__content">Content</div></div></div>`,
  );
  const side = await box(page, ".cf-split__side");
  const content = await box(page, ".cf-split__content");
  expect(side.width).toBe(160);
  expect(content.x).toBe(side.x + side.width + 32);
  expect(content.y).toBe(side.y);
  await page.locator("#frame").evaluate((frame) => (frame.style.inlineSize = "40rem"));
  const stacked = await box(page, ".cf-split__side");
  expect(stacked.width).toBe(640);
  expect((await box(page, ".cf-split__content")).y).toBeCloseTo(stacked.y + stacked.height + 32, 1);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.locator("#frame").evaluate((frame) => (frame.style.inlineSize = ""));
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("a sticky Navbar and Split stay on the screen, and anchors agree with them", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 700 });
  await openPage(page, navbar + article);
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  await page.getByRole("link", { name: "Section 5", exact: true }).click();
  const bar = await box(page, ".cf-navbar");
  expect(bar.y).toBe(0);
  expect(bar.x + bar.width).toBe(await page.evaluate(() => document.body.clientWidth));
  await expect.poll(async () => (await box(page, "#s5")).y - bar.height).toBeLessThanOrEqual(24);
  expect((await box(page, "#s5")).y - bar.height).toBeGreaterThanOrEqual(8);
  await expect(page.locator("[aria-current='location']")).toHaveText("Section 5");

  const side = await box(page, ".cf-split__side");
  expect(side.y).toBeGreaterThanOrEqual(bar.height);
  expect(side.y + side.height).toBeLessThanOrEqual(700);
  // The side column follows the current link.
  await page.evaluate(() => document.querySelector("#s40")!.scrollIntoView());
  await expect(page.getByRole("link", { name: "Section 40", exact: true })).toBeInViewport({ ratio: 1 });

  await page.setViewportSize({ width: 360, height: 700 });
  await expect(page.locator(".cf-split__side")).toHaveCSS("position", "static");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("the table of contents marks the followed section when the scroll offset is large", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 400 });
  await openPage(page, `<style>:root { --cf-scroll-offset: 12rem; }</style>${navbar}${article}`);
  await page.getByRole("link", { name: "Section 3", exact: true }).click();
  await expect.poll(async () => Math.round((await box(page, "#s3")).y)).toBe(192);
  await expect(page.locator("[aria-current='location']")).toHaveText("Section 3");
});

test("the menu of a sticky Navbar opens over the page and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await openPage(page, navbar + article);
  await page.evaluate(() => scrollTo(0, 2000));
  const link = page.getByRole("link", { name: "A", exact: true });
  await page.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(link).toBeInViewport({ ratio: 1 });
  await link.click({ trial: true });
  await page.keyboard.press("Escape");
  await expect(link).toBeHidden();
  await expect(page.locator("summary")).toBeFocused();
});

test("lines cut Text and Heading, and base styles reach plain markup", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const text = "A long text that needs many lines. ".repeat(10);
  await openPage(
    page,
    [1, 2, 3]
      .map(
        (lines) =>
          `<p class="cf-text" data-lines="${lines}">${text}</p><h4 class="cf-heading" data-level="4" data-lines="${lines}">${text}</h4>`,
      )
      .join("") +
      `<iframe title="Map" width="900"></iframe><hr /><input type="checkbox" aria-label="Plain" />`,
  );
  for (const selector of [".cf-text", ".cf-heading"]) {
    const lines = await page
      .locator(selector)
      .evaluateAll((items) =>
        items.map(
          (item) =>
            item.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(item).lineHeight),
        ),
      );
    expect(lines.map((count) => Math.round(count * 10) / 10)).toEqual([1, 2, 3]);
  }
  expect((await box(page, "hr")).height).toBe(1);
  expect((await box(page, "hr")).width).toBe((await box(page, "body")).width);
  await expect(page.locator("input")).not.toHaveCSS("accent-color", "auto");
  await expect(page.locator("h4").first()).toHaveCSS("text-wrap-style", "balance");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("a card lifts only under a mouse", async ({ page, isMobile }) => {
  await openPage(page, `<a class="cf-card" data-variant="interactive" href="/a/">Card</a>`);
  await page.locator(".cf-card").hover();
  await expect(page.locator(".cf-card")).toHaveCSS("translate", isMobile ? "none" : "0px -2px");
});

for (const framework of ["native", "react", "svelte"] as const) {
  test(`the sticky examples work with the keyboard in ${framework}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
    await page.goto("/components/navbar/");
    const messages = page.getByRole("region", { name: "Messages" }).filter({ visible: true });
    const bar = messages.locator(".cf-navbar");
    await messages.focus();
    await page.keyboard.press("End");
    await expect.poll(() => messages.evaluate((region) => region.scrollTop)).toBeGreaterThan(50);
    const top = async () => (await bar.boundingBox())!.y - (await messages.boundingBox())!.y;
    await expect.poll(async () => Math.round(await top())).toBe(0);

    await page.goto("/components/split/");
    const backups = page.getByRole("region", { name: "Backups" }).filter({ visible: true });
    const link = backups.getByRole("link", { name: "Restore" });
    await expect(async () => {
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(link).toHaveAttribute("aria-current", "location", { timeout: 1000 });
      await expect(backups.getByRole("heading", { name: "Restore" })).toBeInViewport({ timeout: 1000 });
    }).toPass();
  });
}
