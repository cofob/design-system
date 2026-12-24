import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const css = new URL("../../packages/design-system-css/dist/index.css", import.meta.url);

async function openPage(page: Page, width: number, body: string) {
  await page.setViewportSize({ width, height: 700 });
  await page.setContent(
    `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width" /></head><body>${body}</body></html>`,
  );
  await page.addStyleTag({ content: await readFile(css, "utf8") });
}
const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

test("a full-width SegmentedControl does not break inside a word", async ({ page }) => {
  const names = ["Description", "Specifications", "Compatibility", "Questions"];
  const options = names.map(
    (name) =>
      `<label class="cf-segmented-control__option"><input type="radio" name="tab" /><span>${name}</span></label>`,
  );
  await openPage(
    page,
    360,
    `<fieldset class="cf-segmented-control" data-full-width="true"><legend>Details</legend>
      <div class="cf-segmented-control__options">${options.join("")}</div></fieldset>`,
  );
  const lines = await page.locator(".cf-segmented-control__option span").evaluateAll((spans) =>
    spans.map((span) => {
      const range = document.createRange();
      range.selectNodeContents(span);
      return new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top))).size;
    }),
  );
  expect(lines).toEqual([1, 1, 1, 1]);
});

for (const sticky of [true, false]) {
  test(`the content of a ${sticky ? "sticky" : "normal"} Navbar starts with the Container`, async ({
    page,
  }) => {
    await openPage(
      page,
      1300,
      `<nav class="cf-navbar" aria-label="Site" ${sticky ? 'data-sticky="true"' : ""}>
        <a class="cf-navbar__brand" href="/">Docs</a></nav>
        <div class="cf-container"><p id="text">Text</p></div>`,
    );
    const [brand, text] = [await box(page, ".cf-navbar__brand"), await box(page, "#text")];
    expect(Math.abs(brand.x - text.x)).toBeLessThan(1);
  });
}

test("a vertical Separator is in the middle of its row", async ({ page }) => {
  await openPage(
    page,
    600,
    `<div id="row" style="display: flex; block-size: 80px; align-items: center">
      <span>One</span><span class="cf-separator" role="separator" data-orientation="vertical"></span></div>`,
  );
  const [row, line] = [await box(page, "#row"), await box(page, ".cf-separator")];
  expect(Math.abs(row.y + row.height / 2 - (line.y + line.height / 2))).toBeLessThan(1);
});

test("a dense DescriptionList stays side by side in a narrower panel", async ({ page }) => {
  const list = `<dl class="cf-description-list" data-layout="side-by-side"><div><dt>Size</dt><dd>12</dd></div></dl>`;
  await openPage(page, 900, `<div data-density="dense" style="inline-size: 420px">${list}</div>`);
  const [term, description] = [await box(page, "dt"), await box(page, "dd")];
  expect(Math.abs(term.y - description.y)).toBeLessThan(4);
});

test("scrollable Tabs scroll their content in a fixed height", async ({ page }) => {
  for (const orientation of ["horizontal", "vertical"]) {
    await openPage(
      page,
      600,
      `<div id="frame" style="block-size: 200px">
        <div class="cf-tabs" data-orientation="${orientation}" data-scrollable="true">
          <div class="cf-tabs__list" role="tablist"><button class="cf-tabs__tab" role="tab">A</button></div>
          <div class="cf-tabs__panel" role="tabpanel" tabindex="0"><p style="block-size: 900px">Text</p></div>
        </div></div>`,
    );
    expect((await box(page, ".cf-tabs")).height).toBeLessThanOrEqual(200.5);
    const panel = page.getByRole("tabpanel");
    expect(await panel.evaluate((element) => element.scrollHeight > element.clientHeight + 100)).toBe(true);
  }
});

test("an inline Slider has its label, track, and value in one line", async ({ page }) => {
  await openPage(
    page,
    360,
    `<div class="cf-slider" data-layout="inline"><div class="cf-slider__header">
      <label class="cf-slider__label" for="opacity">Opacity</label>
      <output class="cf-slider__value" for="opacity">80</output></div>
      <input class="cf-slider__control" id="opacity" type="range" /></div>`,
  );
  const [label, track, value] = [
    await box(page, ".cf-slider__label"),
    await box(page, ".cf-slider__control"),
    await box(page, ".cf-slider__value"),
  ];
  expect(label.x + label.width).toBeLessThan(track.x);
  expect(track.x + track.width).toBeLessThan(value.x);
  expect(Math.abs(label.y + label.height / 2 - (track.y + track.height / 2))).toBeLessThan(2);
});

test("the root can give up the space for the scrollbar", async ({ page }) => {
  await openPage(page, 600, "<p>Text</p>");
  const gutter = () => page.evaluate(() => getComputedStyle(document.documentElement).scrollbarGutter);
  expect(await gutter()).toBe("stable");
  await page.evaluate(() => document.documentElement.style.setProperty("--cf-scrollbar-gutter", "auto"));
  expect(await gutter()).toBe("auto");
});

const options = Array.from(
  { length: 4 },
  (_, index) => `<label class="cf-checkbox"><input type="checkbox" /><span>Option ${index}</span></label>`,
).join("");
const items = "<div><dt>Term</dt><dd>Text</dd></div>".repeat(4);

for (const [name, selector, body] of [
  [
    "CheckboxGroup",
    ".cf-checkbox",
    `<fieldset class="cf-checkbox-group" style="--cf-checkbox-group-min-column: 10rem">
      <div class="cf-checkbox-group__options">${options}</div></fieldset>`,
  ],
  [
    "DescriptionList",
    "dt",
    `<dl class="cf-description-list" style="--cf-description-list-min-column: 10rem">${items}</dl>`,
  ],
] as const) {
  test(`${name} has columns only with a column width`, async ({ page }) => {
    const columns = async () => {
      const lefts = await page
        .locator(selector)
        .evaluateAll((elements) =>
          elements.map((element) => Math.round(element.getBoundingClientRect().left)),
        );
      return new Set(lefts).size;
    };
    await openPage(page, 800, body);
    expect(await columns()).toBe(4);
    await page.setViewportSize({ width: 240, height: 700 });
    expect(await columns()).toBe(1);
    await openPage(page, 800, body.replace(/ style="[^"]*"/u, ""));
    expect(await columns()).toBe(1);
  });
}

test("the current row of a Table differs from the other rows", async ({ page }) => {
  const row = (current: string) => `<tr aria-current="${current}"><td>Text</td></tr>`;
  await openPage(page, 600, `<table class="cf-table"><tbody>${row("false")}${row("true")}</tbody></table>`);
  const looks = () =>
    page.locator("td").evaluateAll((cells) =>
      cells.map((cell) => ({
        background: getComputedStyle(cell.parentElement!).backgroundColor,
        bar: getComputedStyle(cell, "::before").borderInlineStartWidth,
      })),
    );
  const [other, current] = await looks();
  expect(current!.background).not.toBe(other!.background);
  expect([other!.bar, current!.bar]).toEqual(["0px", "3px"]);
});

test("a Kbd in a Button is in the middle of its line", async ({ page }) => {
  await openPage(
    page,
    600,
    `<button class="cf-button"><span class="cf-button__label"><span id="text">Search</span>
      <kbd class="cf-kbd">K</kbd></span></button>`,
  );
  const [text, key] = [await box(page, "#text"), await box(page, ".cf-kbd")];
  expect(Math.abs(text.y + text.height / 2 - (key.y + key.height / 2))).toBeLessThan(1);
  expect(key.x - text.x - text.width).toBeGreaterThan(2);
});

test("a muted Text in a row header has the normal weight also inside another element", async ({ page }) => {
  await openPage(
    page,
    600,
    `<table class="cf-table"><tbody><tr><th scope="row"><div>mail
      <p class="cf-text" data-tone="muted">Sends the invoices</p></div></th></tr></tbody></table>`,
  );
  await expect(page.locator(".cf-text")).toHaveCSS("font-weight", "400");
});

test("a printed Log shows all lines", async ({ page }) => {
  await openPage(page, 600, `<div class="cf-log">${"<div>Line</div>".repeat(100)}</div>`);
  const hidden = () =>
    page.locator(".cf-log").evaluate((element) => element.scrollHeight - element.clientHeight);
  expect(await hidden()).toBeGreaterThan(100);
  await page.emulateMedia({ media: "print" });
  expect(await hidden()).toBeLessThanOrEqual(1);
});

test("a LineChart with a hidden label shows the position in the line of the legend", async ({ page }) => {
  await openPage(
    page,
    600,
    `<div class="cf-line-chart"><div class="cf-line-chart__header">
      <label class="cf-line-chart__label cf-visually-hidden">Requests</label>
      <span class="cf-line-chart__position">12:00</span></div>
      <ul class="cf-line-chart__legend"><li class="cf-line-chart__item">Visits</li></ul>
      <div class="cf-line-chart__body"></div></div>`,
  );
  const [legend, header] = [
    await box(page, ".cf-line-chart__legend"),
    await box(page, ".cf-line-chart__header"),
  ];
  expect(Math.abs(legend.y + legend.height / 2 - (header.y + header.height / 2))).toBeLessThan(4);
  expect(header.x).toBeGreaterThan(legend.x + legend.width);
});
