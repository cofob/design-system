import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { adapters, openFixture } from "./feedback/harness";

const dist = new URL("../../packages/design-system-css/dist/", import.meta.url);

/** Opens a page with the built CSS and controllers, without the showroom styles. */
async function openPage(page: Page, body: string) {
  await page.route("https://defects.test/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html lang="en"><meta charset="utf-8" /><title>Defects</title><link rel="icon" href="data:," />
          <meta name="viewport" content="width=device-width" /><link rel="stylesheet" href="/index.css" /><body>${body}
          <script type="module">import { initDesignSystem } from "/index.js"; window.system = initDesignSystem();
          document.body.dataset.ready = "true";</script></body></html>`,
      });
    const file = await readFile(new URL(pathname.slice(1), dist)).catch(() => undefined);
    if (!file) return route.fulfill({ status: 404 });
    const type = { js: "text/javascript", css: "text/css" }[pathname.split(".").pop()!] ?? "font/woff2";
    return route.fulfill({ contentType: type, body: file });
  });
  await page.goto("https://defects.test/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
}
const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;

test("a field keeps its height beside a field with a hint", async ({ page }) => {
  const field = (id: string, hint = "") =>
    `<div class="cf-field"><label class="cf-field__label" for="${id}">${id}</label><input class="cf-input" id="${id}" />${hint}</div>`;
  await openPage(
    page,
    `<div style="display: grid; grid-template-columns: 1fr 1fr">${field("a")}${field("b", '<div class="cf-field__hint">Hint</div>')}</div>`,
  );
  expect((await box(page, "#a")).height).toBe((await box(page, "#b")).height);
});

test("a layout gap is the only space after a heading", async ({ page }) => {
  await openPage(
    page,
    ["stack", "inline", "grid"]
      .map((layout) => `<div class="cf-${layout}"><h2 class="cf-heading" data-level="2">Title</h2></div>`)
      .join(""),
  );
  for (const heading of await page.locator("h2").all())
    await expect(heading).toHaveCSS("margin-bottom", "0px");
});

test("overlay triggers align with plain buttons", async ({ page }) => {
  const image = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'/>`;
  const triggers = {
    text: `<button class="cf-button">Text</button>`,
    icon: `<button class="cf-icon-button" aria-label="Icon"><svg class="cf-icon"></svg></button>`,
    avatar: `<button class="cf-icon-button" aria-label="Avatar"><span class="cf-icon"><span class="cf-avatar"><img class="cf-avatar__image" alt="" src="${image}" /></span></span></button>`,
  };
  await openPage(
    page,
    ["", "dense"]
      .flatMap((density) =>
        Object.values(triggers).map(
          (trigger) =>
            `<div class="cf-inline row" data-density="${density}">${trigger}<div class="cf-popover-root">${trigger}</div><div class="cf-dropdown-menu-root"><div class="cf-dropdown-menu__anchor">${trigger}</div></div></div>`,
        ),
      )
      .join(""),
  );
  for (const row of await page.locator(".row").all()) {
    const tops = await row
      .locator("button")
      .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().top));
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(0.1);
  }
});

test("small parts have a readable size", async ({ page }) => {
  await openPage(
    page,
    `<button class="cf-button"><svg class="cf-icon" viewBox="0 0 24 24"></svg>Save</button>
    <article class="cf-prose" data-density="dense"><table><tr><td><kbd class="cf-kbd">K</kbd><kbd>K</kbd></td></tr></table></article>
    <span class="cf-video-player__fullscreen-icon" style="position: relative; display: block; inline-size: 1rem; block-size: 1rem"></span>`,
  );
  expect((await box(page, "svg")).width).toBe(24);
  for (const key of await page.locator("kbd").all()) await expect(key).toHaveCSS("font-size", "11px");
  const corners = await page
    .locator(".cf-video-player__fullscreen-icon")
    .evaluate((icon) => getComputedStyle(icon, "::before").backgroundSize);
  expect(corners).toContain("4px 2px");
});

test("details and backdrops do not fade with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openPage(
    page,
    `<details class="cf-disclosure"><summary>More</summary><div>Text</div></details><dialog class="cf-dialog">Text</dialog>`,
  );
  const durations = await page.evaluate(() => {
    const dialog = document.querySelector("dialog")!;
    dialog.showModal();
    const details = getComputedStyle(document.querySelector("details")!, "::details-content");
    const values = [details.transitionDuration, getComputedStyle(dialog, "::backdrop").animationDuration];
    return values.flatMap((value) => value.split(",").map(parseFloat));
  });
  expect(Math.max(...durations)).toBeLessThan(0.001);
});

for (const width of [1000, 360])
  test(`a toast does not cover the footer of a drawer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openPage(
      page,
      `<button data-cf-dialog-trigger="edit">Edit</button><div data-cf-toast-viewport></div>
      <dialog class="cf-drawer" id="edit" data-side="right" aria-label="Edit"><div class="cf-drawer__surface">
      <div class="cf-drawer__body"></div><footer class="cf-drawer__footer"><button class="cf-button" data-cf-dialog-close>Save</button></footer></div></dialog>`,
    );
    const notify = () =>
      page.evaluate(() =>
        (
          window as unknown as {
            system: { getToastController(): { toast(input: object): void } };
          }
        ).system
          .getToastController()
          .toast({ id: "saved", title: "Saved", duration: 0 }),
      );
    await notify();
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
    const corner = await box(page, ".cf-toast");
    await page.getByRole("button", { name: "Edit" }).click();
    const footer = await box(page, ".cf-drawer__footer");
    await expect
      .poll(async () => {
        const toast = await box(page, ".cf-toast");
        return toast.y + toast.height;
      })
      .toBeLessThanOrEqual(footer.y);
    await page.getByRole("button", { name: "Save" }).click();
    await expect.poll(async () => (await box(page, ".cf-toast")).y).toBeCloseTo(corner.y, 0);
    await expect(page.locator("[data-cf-toast-viewport]")).not.toHaveAttribute("style");
  });

test("a navbar next to a sidebar starts at the edge", async ({ page }) => {
  const navbar = `<nav class="cf-navbar" data-sticky="true" aria-label="Site" data-cf-navbar data-collapse-at="never"><a class="cf-navbar__brand" href="/">Docs</a></nav>`;
  const sidebar = `<div class="cf-sidebar"><nav class="cf-sidebar__nav" aria-label="Pages"><a href="/a">A</a></nav><button class="cf-button cf-sidebar__toggle">Menu</button></div>`;
  const main = `<main style="block-size: 3000px">Text</main>`;
  await page.setViewportSize({ width: 2200, height: 700 });
  await openPage(page, `<div class="cf-app-shell">${navbar}${sidebar}${main}</div>`);
  const brand = () => box(page, ".cf-navbar__brand");
  expect((await brand()).x).toBe(16);
  expect((await box(page, ".cf-sidebar")).y).toBeCloseTo((await box(page, ".cf-navbar")).height, 0);
  await openPage(page, `<div class="cf-app-shell">${navbar}${sidebar}${main}</div>`);
  await page.locator(".cf-app-shell").evaluate((shell) => shell.prepend(shell.children[1]!));
  expect((await brand()).x).toBe((await box(page, ".cf-sidebar")).width + 16);

  await page.setViewportSize({ width: 360, height: 700 });
  await page.evaluate(() => scrollTo(0, 1000));
  const [bar, menu] = [await box(page, ".cf-navbar"), await box(page, ".cf-sidebar")];
  expect([bar.y, menu.y]).toEqual([0, 0]);
  expect(bar.x).toBeCloseTo(menu.width, 0);
});

test("a skip link keeps the URL, and a loading button keeps the focus and blocks Enter in a field", async ({
  page,
}) => {
  await openPage(
    page,
    `<a class="cf-skip-link" href="#content">Skip to content</a><main id="content"><form>
    <input class="cf-input" aria-label="Name" /><button class="cf-button" type="submit" data-loading="true" aria-disabled="true">Send</button></form></main>`,
  );
  await page.locator(".cf-skip-link").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  expect(new URL(page.url()).hash).toBe("");

  await page.locator("form").evaluate((form) =>
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.dataset.sent = "true";
    }),
  );
  const send = page.locator("button");
  await send.focus();
  await page.keyboard.press("Enter");
  await expect(send).toBeFocused();
  await page.getByLabel("Name").press("Enter");
  await expect(page.locator("form")).not.toHaveAttribute("data-sent");
  await send.evaluate((button) => button.removeAttribute("data-loading"));
  await page.getByLabel("Name").press("Enter");
  await expect(page.locator("form")).toHaveAttribute("data-sent", "true");
});

for (const adapter of adapters)
  test(`${adapter} toasts are accessible`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openFixture(page, adapter);
    await page.getByRole("button", { name: "Notify", exact: true }).click();
    await expect(page.getByRole("region", { name: "Notifications" }).getByRole("status")).toBeVisible();
    expect((await new AxeBuilder({ page }).include(".cf-toast-viewport").analyze()).violations).toEqual([]);
  });

for (const framework of ["native", "react", "svelte"])
  test(`${framework} Sidebar keeps the focus when the screen becomes wide`, async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 700 });
    await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
    await page.goto("/components/sidebar/");
    const example = page.locator(`[data-example="Sidebar/basic"]:visible [data-example-preview]`);
    await example.scrollIntoViewIfNeeded();
    if (framework !== "native") await expect(example.locator("astro-island")).not.toHaveAttribute("ssr", "");
    const link = example.locator(".cf-sidebar__link").nth(1);
    for (const focused of ["link", "close"]) {
      await example.locator(".cf-sidebar__toggle").click();
      if (focused === "link") await link.focus();
      else await example.locator(".cf-drawer__close").focus();
      await page.setViewportSize({ width: 1000, height: 700 });
      await expect(focused === "link" ? link : example.locator(".cf-sidebar__link").first()).toBeFocused();
      await page.setViewportSize({ width: 400, height: 700 });
    }
  });

test("a section without spacing has no space of its own in a layout with a gap", async ({ page }) => {
  const section = `<section class="cf-section">Text</section>`;
  await openPage(
    page,
    `<div class="cf-stack">${section}</div><div class="cf-grid">${section}</div>
      <main><section class="cf-section" id="alone">Text</section></main>
      <div class="cf-stack"><section class="cf-section" data-spacing="sm" id="small">Text</section></div>`,
  );
  for (const element of await page.locator(".cf-section:not([id])").all())
    await expect(element).toHaveCSS("margin-block", "0px");
  await expect(page.locator("#alone")).toHaveCSS("margin-block", "40px");
  await expect(page.locator("#small")).toHaveCSS("margin-block", "24px");
});

test("a short value stays next to the title of a narrow list, and buttons go below", async ({ page }) => {
  const list = (id: string, trailing: string) =>
    `<ul class="cf-list" id="${id}" style="inline-size: 12.5rem"><li class="cf-list__item">
      <span class="cf-list__leading" style="inline-size: 1.75rem">M</span>
      <div class="cf-list__content"><div class="cf-list__title">Jonas Adler</div></div>
      <div class="cf-list__trailing">${trailing}</div></li></ul>`;
  await openPage(
    page,
    list("value", "Offline") + list("buttons", `<button class="cf-button">Remove</button>`),
  );
  const isBelow = async (id: string) =>
    (await box(page, `#${id} .cf-list__trailing`)).y >=
    (await box(page, `#${id} .cf-list__content`)).y + (await box(page, `#${id} .cf-list__content`)).height;
  expect(await isBelow("value")).toBe(false);
  expect(await isBelow("buttons")).toBe(true);
});

test("a text field takes the free space beside a button", async ({ page }) => {
  const inline = (id: string, wrap: string) =>
    `<div class="cf-inline" id="${id}" data-wrap="${wrap}" style="inline-size: 40rem"><div class="cf-field">
      <label class="cf-field__label" for="${id}-name">Name</label>
      <span class="cf-input"><input id="${id}-name" /></span></div><button class="cf-button">Add</button></div>`;
  await openPage(page, inline("row", "false") + inline("wrap", "true"));
  const free = async (id: string) => {
    const [row, button] = [await box(page, `#${id}`), await box(page, `#${id} button`)];
    return row.x + row.width - button.x - button.width;
  };
  expect(await free("row")).toBeLessThan(1);
  expect(await free("wrap")).toBeGreaterThan(50);
});

test("a full-height thread and its composer fill a panel", async ({ page }) => {
  await openPage(
    page,
    `<div style="inline-size: 60rem; block-size: 20rem"><section class="cf-panel" data-padding="none" data-scrollable="false" aria-label="Chat">
      <div class="cf-panel__body"><ol class="cf-chat-thread" data-scrollable="true" data-full-height="true" tabindex="0">
      ${'<li class="cf-chat__row"><div class="cf-chat__message"><div class="cf-chat__bubble">Text</div></div></li>'.repeat(20)}</ol></div>
      <div class="cf-panel__footer"><form class="cf-message-composer"><div class="cf-message-composer__control">
      <textarea class="cf-message-composer__input" aria-label="Message"></textarea></div></form></div></section></div>`,
  );
  const [body, thread] = [await box(page, ".cf-panel__body"), await box(page, ".cf-chat-thread")];
  expect(thread).toEqual(body);
  expect((await box(page, ".cf-message-composer")).width).toBeGreaterThan(900);
  expect(await page.locator(".cf-chat-thread").evaluate((e) => e.scrollHeight > e.clientHeight)).toBe(true);
});
