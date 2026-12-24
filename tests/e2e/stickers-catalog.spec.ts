import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { renderPage } from "../../packages/design-system-stickers/scripts/build-site.mjs";
import { componentIndexes } from "../../packages/design-system-stickers/scripts/lib/component-indexes.mjs";
import { searchIndexes } from "../../packages/design-system-stickers/scripts/lib/search-indexes.mjs";

// The page of the sticker bucket, with two packs and without the public host.
const base = "https://sticks.example";
const pixel = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const items = Array.from({ length: 600 }, (_, index) => {
  const id = `foxes/${String(index + 1).padStart(3, "0")}`;
  return {
    id,
    emoji: "🦊",
    componentName: `Foxes${String(index + 1).padStart(3, "0")}`,
    kind: "animated",
    assetPath: `${id}.0123456789ab.webm`,
    files: {
      original: `${id}.original.0123456789ab.tgs`,
      webm: `${id}.0123456789ab.webm`,
      animatedWebp: `${id}.animated.0123456789ab.webp`,
      webp: `${id}.first-frame.0123456789ab.webp`,
      jpg: `${id}.0123456789ab.jpg`,
    },
    width: 192,
    height: 192,
    alt: {
      short: {
        en: index === 0 ? 'Fox "number" {1}' : `Fox number ${index + 1}`,
        ru: `Рыжая лиса ${index + 1}`,
        pl: `Lis ${index + 1}`,
      },
      long: { en: "A red fox.", ru: "Рыжая лиса.", pl: "Rudy lis." },
    },
    nsfw: index === 1,
    meta: index === 2,
  };
});
const catalogs = [
  {
    pack: {
      slug: "foxes",
      title: "<b>Foxes</b>",
      type: "sticker",
      sourceUrl: "https://t.me/addstickers/Foxes",
    },
    stickers: items,
  },
  {
    pack: { slug: "hearts", title: "Hearts", type: "emoji", sourceUrl: "https://t.me/addemoji/Hearts" },
    stickers: [
      {
        ...items[0],
        id: "hearts/001",
        emoji: "❤",
        type: "emoji",
        componentName: "Hearts001",
        kind: "static",
        needsRepainting: true,
        alt: undefined,
      },
    ],
  },
  {
    pack: { slug: "adult", title: "Adult", type: "sticker", sourceUrl: "https://t.me/addstickers/Adult" },
    stickers: [{ ...items[1], id: "adult/001", emoji: "🍑" }],
  },
];

async function open(page: Page, hash = "") {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const indexes = new Map([...componentIndexes(catalogs, base), ...searchIndexes(catalogs)]);
  const { packs } = indexes.get("design-system/index.json") as { packs: object[] };
  const html = await renderPage(packs);
  await page.route(`${base}/**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (path === "index.html") return route.fulfill({ contentType: "text/html", body: html });
    if (path === "catalogs/foxes.json") return route.fulfill({ json: catalogs[0] });
    if (path === "catalogs/hearts.json") return route.fulfill({ json: catalogs[1] });
    if (indexes.has(path)) return route.fulfill({ json: indexes.get(path) });
    if (path.endsWith(".webm")) return route.fulfill({ status: 404 });
    return route.fulfill({ contentType: "image/gif", body: pixel });
  });
  await page.goto(`${base}/index.html${hash}`);
  return errors;
}

test("the catalog filters the packs", async ({ page }) => {
  const errors = await open(page);
  const packs = page.locator("#packs-list > li:not([hidden])");
  await expect(packs).toHaveCount(2);
  await expect(packs.first()).toContainText("<b>Foxes</b>");
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("heart");
  await expect(packs).toHaveCount(1);
  await expect(page.locator("#count")).toHaveText("1 pack");
  await page.getByRole("button", { name: "Clear search", exact: true }).click();
  await page.getByRole("radio", { name: "Stickers" }).check();
  await expect(packs).toHaveText(/Foxes/u);
  expect(errors).toEqual([]);
});

test("a pack has no video until an item needs it", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: /Foxes/u }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("<b>Foxes</b>");
  const buttons = page.locator("#pack-list button");
  await expect(page.locator("#pack-count")).toHaveText("598 of 600 stickers");
  // Only the rows near the viewport are in the document.
  expect(await buttons.count()).toBeLessThan(120);
  // The pointer is still where the link was.
  await page.mouse.move(0, 0);
  await expect(page.locator("video")).toHaveCount(0);

  await buttons.nth(0).hover();
  await expect(page.locator("video")).toHaveCount(1);
  await buttons.nth(1).hover();
  await expect(page.locator("video")).toHaveCount(1);
  await expect(buttons.nth(1).locator("video")).toHaveCount(1);

  await buttons.nth(1).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("list").getByRole("link")).toHaveText([
    "Original",
    "WebM",
    "Animated WebP",
    "WebP",
    "JPEG",
  ]);
  await expect(page.locator("video")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(buttons.nth(1)).toBeFocused();

  await page.goBack();
  await expect(page.locator("#packs-list")).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
});

test("the keyboard starts and stops an animation", async ({ page }) => {
  await open(page, "#foxes");
  await expect(page.locator("#pack-count")).toHaveText("598 of 600 stickers");
  await page.getByRole("checkbox", { name: "Show credits and ads" }).focus();
  await page.keyboard.press("Tab");
  const buttons = page.locator("#pack-list button");
  await expect(buttons.nth(0)).toBeFocused();
  await expect(buttons.nth(0).locator("video")).toHaveCount(1);
  await page.keyboard.press("Shift+Tab");
  await expect(page.locator("video")).toHaveCount(0);
});

test("the list of all items has a filter by emoji", async ({ page }) => {
  const errors = await open(page);
  await page.getByRole("radio", { name: "All items" }).check();
  const count = page.locator("#count");
  await expect(count).toHaveText("599 items");
  await page.getByRole("button", { name: "Choose emoji" }).click();
  const query = page.getByRole("searchbox", { name: "Search emoji" });
  await expect(query).toBeFocused();
  await query.fill("сердце");
  await expect(page.locator("#emoji-list button:visible")).toHaveCount(1);
  await query.press("ArrowDown");
  await expect(page.getByRole("button", { name: "red heart, 1" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(count).toHaveText("1 item");
  await expect(page.locator("#items-list button")).toHaveAccessibleName("❤️ hearts/001");

  await page.reload();
  await expect(count).toHaveText("1 item");
  await page.getByRole("button", { name: "Remove the emoji filter" }).click();
  await expect(count).toHaveText("599 items");
  await page.getByRole("checkbox", { name: "Only animated" }).check();
  await expect(count).toHaveText("598 items");
  await page.getByRole("searchbox", { name: "Search", exact: true }).fill("heart");
  await expect(count).toHaveText("0 items");
  expect(errors).toEqual([]);
});

test("a long list keeps few items in the document and its place", async ({ page }) => {
  await open(page, "#/?view=items");
  const buttons = page.locator("#items-list button");
  await expect(buttons.first()).toHaveAccessibleName('🦊 Fox "number" {1}');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.getByRole("button", { name: "❤️ hearts/001" })).toBeVisible();
  expect(await buttons.count()).toBeLessThan(120);
  const place = await page.evaluate(() => scrollY);
  await page.getByRole("button", { name: "❤️ hearts/001" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Hearts" }).click();
  await expect(page.locator("#pack-count")).toHaveText("1 emoji");
  await page.goBack();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(place - 50);
});

test("the NSFW and meta items need an option", async ({ page }) => {
  const errors = await open(page);
  const packs = page.locator("#packs-list > li:not([hidden])");
  const nsfw = page.getByRole("checkbox", { name: "Show NSFW" });
  const meta = page.getByRole("checkbox", { name: "Show credits and ads" });
  await expect(packs).toHaveCount(2);
  await expect(packs.first()).toContainText("598 stickers");
  await page.getByRole("button", { name: "Choose emoji" }).click();
  await expect(page.getByRole("button", { name: "fox, 598" })).toBeVisible();
  await expect(page.getByRole("button", { name: /peach/u })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await nsfw.check();
  await expect(packs).toHaveCount(3);
  await expect(packs.first()).toContainText("599 stickers");
  await page.getByRole("button", { name: "Choose emoji" }).click();
  await expect(page.getByRole("button", { name: "peach, 1" })).toHaveCount(1);
  await page.keyboard.press("Escape");

  // The pack has the same options, and the address does not have them.
  await packs.first().getByRole("link").click();
  await expect(nsfw).toBeChecked();
  await expect(page.locator("#pack-count")).toHaveText("599 of 600 stickers");
  await meta.check();
  await expect(page.locator("#pack-count")).toHaveText("600 stickers");
  await page.reload();
  await expect(nsfw).not.toBeChecked();
  await expect(page.locator("#pack-count")).toHaveText("598 of 600 stickers");
  expect(errors).toEqual([]);
});

test("the search finds descriptions in three languages", async ({ page }) => {
  await open(page, "#/?view=items");
  const query = page.getByRole("searchbox", { name: "Search", exact: true });
  const count = page.locator("#count");
  for (const text of ["number 600", "рыжая 600", "lis 600"]) {
    await query.fill(text);
    await expect(count).toHaveText("1 item");
  }
  await page.getByRole("button", { name: "Fox number 600" }).click();
  await expect(page.locator("#item-description p")).toHaveText(["A red fox.", "Рыжая лиса.", "Rudy lis."]);
});

test("an item has buttons that copy its code", async ({ page }) => {
  const errors = await open(page, "#foxes");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => void (document.body.dataset.copied = text) },
    });
  });
  const dialog = page.getByRole("dialog");
  const copied = page.locator("body");
  const alt = "Fox &#34;number&#34; &#123;1&#125;";
  await page.locator("#pack-list button").first().click();

  await dialog.getByRole("button", { name: "Copy HTML" }).focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("button", { name: "HTML copied" })).toBeFocused();
  await expect(copied).toHaveAttribute(
    "data-copied",
    `<picture><source srcset="${base}/foxes/001.first-frame.0123456789ab.webp" media="(prefers-reduced-motion: reduce)"><img src="${base}/foxes/001.animated.0123456789ab.webp" alt="${alt}" width="192" height="192"></picture>`,
  );
  await dialog.getByRole("button", { name: "Copy React" }).click();
  await expect(copied).toHaveAttribute(
    "data-copied",
    `import { Foxes001 } from "@cofob2/design-system-stickers/react/foxes";\n\n<Foxes001 alt="${alt}" />`,
  );
  await dialog.getByRole("button", { name: "Copy Svelte" }).click();
  await expect(copied).toHaveAttribute(
    "data-copied",
    `<script>\n  import { Foxes001 } from "@cofob2/design-system-stickers/svelte/foxes";\n</script>\n\n<Foxes001 alt="${alt}" />`,
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await page.keyboard.press("Escape");
  await page.evaluate(() => (location.hash = "#hearts"));
  await page.getByRole("button", { name: "❤ hearts/001" }).click();
  await dialog.getByRole("button", { name: "Copy React" }).click();
  await expect(copied).toHaveAttribute("data-copied", /\n\n<Hearts001 \/>$/u);
  await dialog.getByRole("button", { name: "Copy HTML" }).click();
  await expect(copied).toHaveAttribute("data-copied", /^<span .*alt="❤".*drop-shadow.*<\/span>$/u);
  expect(errors).toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  for (const hash of ["", "#foxes", "#/?view=items&emoji=🦊", "#picker"]) {
    test(`the catalog is accessible, ${theme} ${hash || "list"} @a11y`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await open(page, hash);
      if (hash === "#picker") {
        await page.getByRole("button", { name: "Choose emoji" }).click();
        await expect(page.locator("#emoji-list button").first()).toBeVisible();
      }
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.locator("main li:visible").first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
    });
  }
}
