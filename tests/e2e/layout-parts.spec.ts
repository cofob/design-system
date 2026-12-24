import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;

/** Opens a component page and returns its interactive example. */
async function openExample(page: Page, framework: string, key: string): Promise<Locator> {
  const slug = key
    .split("/")[0]!
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  const example = page.locator(`[data-example="${key}"]:visible [data-example-preview]`);
  await example.scrollIntoViewIfNeeded();
  if (framework !== "native") await expect(example.locator("astro-island")).not.toHaveAttribute("ssr", "");
  return example;
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const setWidth = (locator: Locator, width: string) =>
  locator.evaluate((element, value) => {
    const { style } = element as HTMLElement;
    style.inlineSize = value;
    style.maxInlineSize = "none";
  }, width);

/** Shows HTML with only the styles of the design system. */
async function show(page: Page, html: string) {
  await page.goto("/components/app-shell/");
  await page.evaluate((body) => {
    for (const element of document.querySelectorAll("style, script")) element.remove();
    document.body.innerHTML = body;
  }, html);
}

for (const framework of frameworks) {
  test(`${framework} StatusBar items without space cannot have the focus`, async ({ page }) => {
    const example = await openExample(page, framework, "StatusBar/end");
    const bar = example.locator(".cf-status-bar");
    const last = bar.getByText("2 spaces");
    await setWidth(bar, "560px");
    await expect(last).not.toHaveAttribute("inert");
    await setWidth(bar, "250px");
    await expect(last).toHaveAttribute("inert");
    await expect(bar.getByText("Line 24")).not.toHaveAttribute("inert");
    await setWidth(bar, "560px");
    await expect(last).not.toHaveAttribute("inert");
  });

  test(`${framework} Tabs are not wider than their container`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    const example = await openExample(page, framework, "Tabs/basic");
    expect((await box(example.locator(".cf-tabs"))).width).toBeLessThanOrEqual((await box(example)).width);
    // The list scrolls to the tab that the keyboard selects.
    await example.getByRole("tab", { name: "Summary" }).focus();
    await page.keyboard.press("End");
    await expect(example.getByRole("tab", { name: "Artifacts" })).toBeInViewport({ ratio: 0.99 });
    await page.keyboard.press("Home");
    await expect(example.getByRole("tab", { name: "Summary" })).toBeInViewport({ ratio: 0.99 });
  });

  test(`${framework} ActionBar stays visible, and the focus stays above it`, async ({ page }) => {
    const example = await openExample(page, framework, "ActionBar/basic");
    const form = example.locator("form");
    const bar = example.locator(".cf-action-bar");
    const save = example.getByRole("button", { name: "Save" });
    const edge = await box(form);
    const place = await box(bar);
    expect(place.y + place.height).toBeCloseTo(edge.y + edge.height, 0);
    await expect(save).toBeDisabled();
    await example.getByLabel("Name").focus();
    await page.keyboard.press("End");
    await page.keyboard.type(" 2");
    await expect(example.getByRole("status")).toHaveText("Not saved");
    for (const name of ["Place", "Owner", "Note"]) {
      await page.keyboard.press("Tab");
      await expect(example.getByLabel(name)).toBeFocused();
      const field = await box(example.getByLabel(name));
      expect(field.y + field.height, name).toBeLessThanOrEqual((await box(bar)).y + 1);
    }
    // A hidden bar keeps no space free, and neither does the page.
    const space = () =>
      example.getByLabel("Note").evaluate((field) => getComputedStyle(field).scrollMarginBlockEnd);
    expect(parseFloat(await space())).toBeGreaterThan(40);
    await bar.evaluate((element) => (element.hidden = true));
    expect(await space()).toBe("0px");
    await bar.evaluate((element) => (element.hidden = false));
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingBlockEnd)).toBe(
      "auto",
    );
    await example.getByRole("button", { name: "Discard" }).click();
    await expect(example.getByLabel("Name")).toHaveValue("Kitchen");
    await expect(save).toBeDisabled();
  });

  test(`${framework} Section has the title next to the content if there is space`, async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    const example = await openExample(page, framework, "Section/side-by-side");
    const section = example.locator(".cf-section");
    const title = section.getByRole("heading");
    const text = section.getByText("We send an order");
    const distance = async (side: "x" | "y") =>
      Math.round((await box(text))[side] - (await box(title))[side]);
    await setWidth(section, "720px");
    await expect.poll(() => distance("x")).toBeGreaterThan(190);
    expect(Math.abs(await distance("y"))).toBeLessThan(12);
    await setWidth(section, "690px");
    await expect.poll(() => distance("x")).toBe(0);
    expect(await distance("y")).toBeGreaterThan(24);
  });

  test(`${framework} Split hides its side column in a narrow container`, async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    const example = await openExample(page, framework, "Split/narrow-side");
    const split = example.locator(".cf-split");
    await setWidth(split, "720px");
    await expect(split.getByText("Written by Ada")).toBeVisible();
    await setWidth(split, "690px");
    await expect(split.getByText("Written by Ada")).toBeHidden();
  });

  test(`${framework} PageLinks has the next page at the end`, async ({ page }) => {
    const example = await openExample(page, framework, "PageLinks/first");
    const navigation = example.getByRole("navigation");
    const link = await box(navigation.getByRole("link", { name: "Next Installation" }));
    const edge = await box(navigation);
    expect(link.x + link.width).toBeCloseTo(edge.x + edge.width, 0);
    expect(link.width).toBeLessThan(edge.width / 2);
  });
}

test("Prose limits the text and keeps the width of the code", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  const example = await openExample(page, "native", "Prose/readable");
  const prose = await box(example.locator(".cf-prose"));
  expect((await box(example.locator("p"))).width).toBeCloseTo(608, 0);
  expect((await box(example.locator("pre"))).width).toBeCloseTo(prose.width, 0);
});

test("A small button does not make the row of a table higher", async ({ page }) => {
  const example = await openExample(page, "native", "Table/details");
  const row = example.locator("tbody tr").first();
  const height = (await box(row)).height;
  const button = await box(row.getByRole("button"));
  const name = await row.locator("th").evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element.firstChild!);
    const text = range.getBoundingClientRect();
    return text.y + text.height / 2;
  });
  expect(Math.abs(button.y + button.height / 2 - name)).toBeLessThan(2);
  await row.getByRole("button").evaluate((element) => element.remove());
  expect((await box(row)).height).toBeCloseTo(height, 0);
});

test("AppShell sets the width of its parts", async ({ page }) => {
  const width = async (value: string, viewport: number) => {
    await page.setViewportSize({ width: viewport, height: 800 });
    await show(
      page,
      `<div class="cf-app-shell" data-width="${value}"><main><div class="cf-container">A</div></main></div>`,
    );
    return Math.round((await box(page.locator(".cf-container"))).width);
  };
  expect(await width("default", 1920)).toBe(1024);
  expect(await width("wide", 1280)).toBe(1024);
  expect(await width("wide", 1920)).toBeGreaterThan(1400);
  expect(await width("wide", 3840)).toBe(1920);
  expect(await width("full", 3840)).toBeGreaterThan(3780);
  expect(await width("wide", 320)).toBeLessThanOrEqual(288);
});

for (const width of [360, 1280]) {
  test(`AppShell with the full height scrolls only its parts at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    const links = Array.from(
      { length: 40 },
      (_, index) => `<li><a class="cf-sidebar__link" href="#${index}">Link ${index}</a></li>`,
    ).join("");
    await show(
      page,
      `<div class="cf-app-shell" data-full-height="true">
        <header>Header</header>
        <div class="cf-sidebar"><nav class="cf-sidebar__nav" aria-label="Pages"><ul class="cf-sidebar__list">${links}</ul></nav></div>
        <main><div style="block-size: 3000px">Long</div></main>
        <footer>Footer</footer>
      </div>`,
    );
    const root = await page.evaluate(() => ({
      height: document.documentElement.scrollHeight,
      gutter: innerWidth - document.body.getBoundingClientRect().width,
    }));
    expect(root).toEqual({ height: 600, gutter: 0 });
    const footer = await box(page.locator("footer"));
    expect(footer.y + footer.height).toBeCloseTo(600, 0);
    expect(await page.locator("main").evaluate((main) => main.scrollHeight > main.clientHeight)).toBe(true);
    if (width > 768)
      expect(
        await page.locator(".cf-sidebar__nav").evaluate((nav) => nav.scrollHeight > nav.clientHeight),
      ).toBe(true);
  });
}

test("Print hides the parts that have no use on paper", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await show(
    page,
    `<div class="cf-app-shell" data-full-height="true">
      <a class="cf-skip-link" href="#main">Skip</a>
      <div class="cf-sidebar"><nav class="cf-sidebar__nav" aria-label="Pages">Sidebar</nav></div>
      <main id="main">
        <nav class="cf-breadcrumbs" aria-label="Breadcrumb">Breadcrumbs</nav>
        <div class="cf-split" data-sticky="true">
          <div class="cf-split__side"><nav class="cf-table-of-contents" aria-label="Contents">Contents</nav></div>
          <div class="cf-split__content" style="block-size: 3000px">Text</div>
        </div>
        <button class="cf-button cf-screen-only">Print</button>
        <nav class="cf-page-links" aria-label="More">Next</nav>
        <div class="cf-action-bar">Save</div>
      </main>
    </div>`,
  );
  await page.emulateMedia({ media: "print" });
  for (const part of [
    "skip-link",
    "sidebar",
    "breadcrumbs",
    "split__side",
    "button",
    "page-links",
    "action-bar",
  ])
    await expect(page.locator(`.cf-${part}`), part).toBeHidden();
  const content = page.locator(".cf-split__content");
  await expect(content).toBeVisible();
  expect((await box(content)).width).toBeGreaterThan(950);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(2900);
});

test("components in Prose have space around them and none at the edges of their content", async ({
  page,
}) => {
  await show(
    page,
    `<div class="cf-prose">
      <div class="cf-alert" id="first"><div class="cf-alert__content">
        <div class="cf-alert__description" id="description"><p id="text">One</p></div></div></div>
      <div class="cf-alert" id="second"><div class="cf-alert__content">Two</div></div>
      <ol class="cf-timeline"><li class="cf-timeline__item"><span class="cf-timeline__marker"></span>
        <div class="cf-timeline__content"><div class="cf-timeline__body" id="body">
          <p id="step">Text</p><div class="cf-code-block" id="code"><pre>code</pre></div></div></div></li></ol>
    </div>`,
  );
  const [first, second, description, text, body, step, code] = await Promise.all(
    ["first", "second", "description", "text", "body", "step", "code"].map((id) =>
      box(page.locator(`#${id}`)),
    ),
  );
  expect(second!.y - first!.y - first!.height).toBeGreaterThanOrEqual(16);
  expect(text!.height).toBeCloseTo(description!.height, 0);
  expect(step!.y).toBeCloseTo(body!.y, 0);
  expect(code!.y - step!.y - step!.height).toBeGreaterThanOrEqual(12);
  expect(code!.y + code!.height).toBeCloseTo(body!.y + body!.height, 0);
});

test("Navbar keeps the words of the brand and a compact select on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await show(
    page,
    `<nav class="cf-navbar" aria-label="Site" data-collapse-at="never"><a class="cf-navbar__brand" id="brand" href="/">relay</a>
      <div class="cf-navbar__navigation"><div class="cf-navbar__actions">
        <span class="cf-select" id="select" data-size="sm"><select aria-label="Version"><option>2.3</option></select></span>
        <button class="cf-button">Search in all pages</button><button class="cf-button">Theme</button></div></div></nav>`,
  );
  expect((await box(page.locator("#brand"))).height).toBeLessThan(40);
  expect((await box(page.locator("#select"))).width).toBeLessThan(110);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
