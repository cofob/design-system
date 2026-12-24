import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

const longWord = "Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhersteller";

/** Render the compiled stylesheet alone, so that these checks do not depend on the showroom's own styles. */
async function mount(page: Page, body: string, { dir = "ltr", theme = "light" } = {}) {
  const css = await readFile("packages/design-system-css/dist/index.css", "utf8");
  await page.setContent(
    `<!doctype html><html lang="en" dir="${dir}" data-theme="${theme}"><head><meta name="viewport" content="width=device-width"><style>${css}</style></head>` +
      `<body><main style="padding:24px;display:grid;gap:16px">${body}</main></body></html>`,
  );
}

const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height, x: left + width / 2, y: top + height / 2 };
    });

const checkbox =
  '<label class="cf-checkbox"><input type="checkbox" checked><span class="cf-checkbox__control"></span><span class="cf-checkbox__content"><span class="cf-checkbox__label">Drafts</span><span class="cf-checkbox__description">Description</span></span></label>';
const radio =
  '<label class="cf-radio"><input type="radio" checked><span class="cf-radio__control"></span><span class="cf-radio__content"><span>Pro</span></span></label>';
const toggle =
  '<label class="cf-switch"><input type="checkbox" role="switch" checked><span class="cf-switch__track"><span class="cf-switch__thumb"></span></span><span class="cf-switch__content"><span>Updates</span></span></label>';

test("representative routes and adapter fixtures fit narrow and wide viewports", async ({ page }) => {
  test.setTimeout(90_000);
  const routes = [
    "/",
    "/components/",
    "/installation/",
    ...["terminal-code-block", "text-field", "stepper", "chat-thread", "navbar"].map(
      (slug) => `/previews/${slug}/`,
    ),
  ];
  for (const route of routes) {
    await page.goto(route);
    // Reveal the Native, React, and Svelte panels together.
    await page.evaluate(() => {
      for (const panel of document.querySelectorAll<HTMLElement>("[data-framework-panel]"))
        panel.hidden = false;
    });
    for (const width of [1280, 768, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const problems = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth;
        const found = document.documentElement.scrollWidth > limit ? ["document scrolls horizontally"] : [];
        for (const element of document.querySelectorAll<HTMLElement>("main [class*='cf-']")) {
          if (
            !element.checkVisibility() ||
            element.closest(".cf-sr-only, .cf-visually-hidden, .cf-skip-link")
          )
            continue;
          let scrolls = false;
          for (let parent = element.parentElement; parent; parent = parent.parentElement)
            scrolls ||= /auto|scroll/.test(getComputedStyle(parent).overflowX);
          const { left, right } = element.getBoundingClientRect();
          if (!scrolls && (left < -1 || right > limit + 1)) found.push(element.className);
        }
        return found;
      });
      expect(problems, `${route} at ${width}px`).toEqual([]);
    }
  }
});

test("terminal output scrolls inside its block", async ({ page }) => {
  await mount(
    page,
    `<div class="cf-terminal-code-block" style="width:200px"><div class="cf-terminal-code-block__entries"><div class="cf-terminal-code-block__entry"><pre class="cf-terminal-code-block__output" tabindex="0"><code>${longWord}</code></pre></div></div></div>`,
  );
  const output = page.locator("pre");
  expect(await output.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  expect((await box(page, "pre")).right).toBeLessThanOrEqual(
    (await box(page, ".cf-terminal-code-block")).right,
  );
});

test("long unbroken content stays inside components", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await mount(
    page,
    [
      `<label class="cf-field"><span class="cf-field__label">${longWord}</span><input class="cf-input"><span class="cf-field__error">${longWord}</span></label>`,
      checkbox.replace("Description", longWord),
      `<div class="cf-progress"><div class="cf-progress__header"><label class="cf-progress__label">${longWord}</label><span class="cf-progress__value">64%</span></div><progress class="cf-progress__track" value="64" max="100"></progress></div>`,
      `<ul class="cf-file-upload__files"><li class="cf-file-upload__file"><span>${longWord}.png</span><button class="cf-file-upload__remove">Remove</button></li></ul>`,
      `<div><span class="cf-tag">${longWord}</span></div>`,
      `<a class="cf-search-result-card" href="#"><h3 class="cf-search-result-card__title">${longWord}</h3></a>`,
    ].join(""),
  );
  const problems = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("main *"))
      .filter((element) => element.getBoundingClientRect().right > 320 - 24 + 5)
      .map((element) => element.className),
  );
  expect(problems).toEqual([]);
});

test("small controls meet the 24px target size", async ({ page }) => {
  await mount(
    page,
    [
      '<div><span class="cf-tag">css<button class="cf-tag__remove" aria-label="Remove">×</button></span></div>',
      '<div class="cf-toast"><div class="cf-toast__content"><p class="cf-toast__title">Saved</p></div><button class="cf-toast__action">Undo</button><button class="cf-toast__close" aria-label="Close">×</button></div>',
      '<div class="cf-dialog__header"><h2>Title</h2><button class="cf-dialog__close" aria-label="Close">×</button></div>',
      '<div class="cf-file-upload__file"><span>a.png</span><button class="cf-file-upload__remove" aria-label="Remove">×</button></div>',
      '<div class="cf-audio-player"><input class="cf-audio-player__range" type="range" aria-label="Seek"></div>',
    ].join(""),
  );
  const small = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("button, input"))
      .filter((element) => {
        const { width, height } = element.getBoundingClientRect();
        return width < 24 || height < 24;
      })
      .map((element) => element.className),
  );
  expect(small).toEqual([]);
});

test("focus outlines are not clipped by scrolling or rounded containers", async ({ page }) => {
  await mount(
    page,
    [
      '<div class="cf-tabs"><div class="cf-tabs__list" role="tablist"><button class="cf-tabs__tab" role="tab" aria-selected="true">One</button></div></div>',
      '<div class="cf-code-block"><pre class="cf-code-block__pre" tabindex="0"><code>const a = 1;</code></pre></div>',
      '<div class="cf-terminal-code-block"><div class="cf-terminal-code-block__entries"><pre class="cf-terminal-code-block__output" tabindex="0"><code>done</code></pre></div></div>',
      '<div class="cf-media-grid"><figure><a href="#">Image</a></figure></div>',
    ].join(""),
  );
  const count = await page.locator("[tabindex='0'], button, a").count();
  for (let index = 0; index < count; index += 1) {
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement ?? document.body);
      return {
        style: style.outlineStyle,
        reach: Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth),
      };
    });
    expect(outline.style).toBe("solid");
    expect(outline.reach).toBeLessThanOrEqual(0);
  }
});

test("right-to-left layouts mirror selection controls and keep code left-to-right", async ({ page }) => {
  await mount(
    page,
    `${checkbox}${radio}${toggle}
    <div class="cf-tooltip-root" style="justify-self:center"><button class="cf-button">Help me</button><span class="cf-tooltip" data-state="open">More</span></div>
    <div class="cf-code-block"><pre class="cf-code-block__pre"><code>run();</code></pre></div>`,
    { dir: "rtl" },
  );
  const track = await box(page, ".cf-switch__track");
  await expect.poll(async () => (await box(page, ".cf-switch__thumb")).left).toBeLessThan(track.x);
  const thumb = await box(page, ".cf-switch__thumb");
  expect(thumb.left).toBeGreaterThan(track.left);

  const dot = await page.locator(".cf-radio__control").evaluate((element) => {
    const style = getComputedStyle(element, "::after");
    return Number.parseFloat(style.left) - element.clientWidth / 2;
  });
  expect(Math.abs(dot)).toBeLessThan(0.6);
  expect(
    await page
      .locator(".cf-checkbox__control")
      .evaluate((element) => getComputedStyle(element, "::before").borderLeftWidth),
  ).toBe("2px");
  await expect
    .poll(async () => Math.abs((await box(page, ".cf-tooltip")).x - (await box(page, ".cf-tooltip-root")).x))
    .toBeLessThan(1);
  await expect(page.locator("pre")).toHaveCSS("direction", "ltr");
});

test("forced colors keeps selected states perceivable", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await mount(
    page,
    `${radio}${toggle}
    <nav class="cf-pagination"><a class="cf-pagination__link" href="#">1</a><a class="cf-pagination__link" href="#" aria-current="page">2</a></nav>
    <div class="cf-tabs"><div class="cf-tabs__list" role="tablist"><button class="cf-tabs__tab" role="tab" aria-selected="true">One</button><button class="cf-tabs__tab" role="tab" aria-selected="false">Two</button></div></div>
    <div class="cf-tabs" data-orientation="vertical"><div class="cf-tabs__list" role="tablist" aria-orientation="vertical"><button class="cf-tabs__tab" role="tab" aria-selected="true">One</button><button class="cf-tabs__tab" role="tab" aria-selected="false">Two</button></div></div>
    <hr class="cf-separator">`,
  );
  const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const color = (selector: string, property: string, pseudo?: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element, [name, part]) => getComputedStyle(element, part).getPropertyValue(name ?? ""), [
        property,
        pseudo,
      ] as const);
  await expect.poll(() => color(".cf-radio__control", "background-color", "::after")).not.toBe(canvas);
  await expect.poll(() => color(".cf-switch__track", "background-color")).not.toBe(canvas);
  expect(await color(".cf-switch__thumb", "background-color")).not.toBe(
    await color(".cf-switch__track", "background-color"),
  );
  expect(await color("[aria-current='page']", "background-color")).not.toBe(canvas);
  expect(await color(".cf-separator", "background-color")).not.toBe(canvas);
  expect(await color("[aria-selected='true']", "border-bottom-color")).not.toBe(
    await color("[aria-selected='false']", "border-bottom-color"),
  );
  const vertical = '[data-orientation="vertical"]';
  expect(await color(`${vertical} [aria-selected='false']`, "border-right-color")).toBe(canvas);
  expect(await color(`${vertical} [aria-selected='true']`, "border-right-color")).not.toBe(canvas);
});

test("disabled actions keep their resting color on hover", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(
    page,
    '<button class="cf-button" disabled>Save</button><nav class="cf-pagination"><button class="cf-pagination__link" disabled>Previous</button></nav>',
  );
  for (const button of await page.locator("button").all()) {
    const rest = await button.evaluate((element) => getComputedStyle(element).backgroundColor);
    await button.hover({ force: true });
    await page.waitForTimeout(50);
    await expect(button).toHaveCSS("background-color", rest);
    await expect(button).toHaveCSS("cursor", "not-allowed");
  }
});

test("indeterminate Progress shows an indicator in every adapter", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/previews/progress/");
  for (const adapter of ["Native", "React", "Svelte"]) {
    await page.getByRole("tab", { name: adapter, exact: true }).click();
    const bar = page.locator(`[data-framework-panel="${adapter.toLowerCase()}"] progress:indeterminate`);
    await expect(bar).toBeVisible();
    await expect(bar).toHaveCSS("background-image", /linear-gradient/);
  }
});

test("vertical tabs are in a column next to the panel in every framework", async ({ page }) => {
  await page.goto("/components/tabs/");
  for (const framework of ["HTML", "React", "Svelte"]) {
    await page.getByRole("tab", { name: framework, exact: true }).first().click();
    const example = page.locator('[data-example="Tabs/vertical"]');
    const [first, second] = [example.getByRole("tab").first(), example.getByRole("tab").nth(1)];
    const [a, b, panel] = [
      (await first.boundingBox())!,
      (await second.boundingBox())!,
      (await example.getByRole("tabpanel").boundingBox())!,
    ];
    expect(b.y, framework).toBeGreaterThanOrEqual(a.y + a.height);
    expect(b.x, framework).toBe(a.x);
    expect(panel.x, framework).toBeGreaterThanOrEqual(a.x + a.width);
  }
});

test("choice groups have no fieldset margin and full-width options have equal widths", async ({ page }) => {
  await page.goto("/previews/segmented-control/");
  const group = page.locator('[data-framework-panel="native"] .cf-segmented-control').first();
  await expect(group).toHaveCSS("margin", "0px");
  await group.evaluate((element) => element.setAttribute("data-full-width", "true"));
  const widths = await group
    .locator(".cf-segmented-control__option")
    .evaluateAll((options) => options.map((option) => option.getBoundingClientRect().width));
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
});

for (const { component, target, property } of [
  { component: "text-field", target: ".cf-input", property: "height" },
  { component: "textarea", target: ".cf-textarea", property: "height" },
  { component: "select", target: ".cf-select", property: "height" },
  { component: "checkbox", target: ".cf-checkbox__control", property: "width" },
  { component: "switch", target: ".cf-switch__track", property: "width" },
  { component: "radio", target: ".cf-radio__control", property: "width" },
] as const) {
  test(`${component} sizes grow from small to large in every framework`, async ({ page }) => {
    await page.goto(`/components/${component}/`);
    for (const framework of ["HTML", "React", "Svelte"]) {
      await page.getByRole("tab", { name: framework, exact: true }).first().click();
      const controls = page.locator(`[data-example$="/sizes"] ${target}`);
      await expect(controls).toHaveCount(3);
      const [small, medium, large] = await controls.evaluateAll(
        (elements, name) => elements.map((element) => element.getBoundingClientRect()[name]),
        property,
      );
      expect(small, framework).toBeLessThan(medium!);
      expect(large, framework).toBeGreaterThan(medium!);
    }
  });
}
