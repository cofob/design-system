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
    (element as HTMLElement).style.inlineSize = value;
  }, width);

async function drag(page: Page, line: Locator, x: number, y: number) {
  const start = await box(line);
  const from = { x: start.x + start.width / 2, y: start.y + start.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + x / 2, from.y + y / 2);
  await page.mouse.move(from.x + x, from.y + y);
}

for (const framework of frameworks) {
  test(`${framework} Splitter changes a size with the keyboard and the pointer`, async ({ page }) => {
    const example = await openExample(page, framework, "Splitter/saved");
    const line = example.getByRole("separator", { name: "Outline" });
    const pane = example.locator(".cf-splitter__pane").first();
    await expect(line).toHaveAttribute("aria-valuenow", "140");
    await line.focus();
    await page.keyboard.press("ArrowRight");
    await expect(line).toHaveAttribute("aria-valuenow", "156");
    await expect(example).toContainText('Saved: {"outline":156}');
    await page.keyboard.press("Home");
    await expect(line).toHaveAttribute("aria-valuenow", "40");
    await expect(line).toHaveAttribute("aria-valuemin", "40");
    await page.keyboard.press("End");
    await expect(line).toHaveAttribute("aria-valuenow", (await line.getAttribute("aria-valuemax"))!);
    expect((await box(example.locator(".cf-splitter__pane").last())).width).toBeCloseTo(40, 0);
    await page.keyboard.press("Enter");
    await expect(line).toHaveAttribute("aria-valuenow", "200");
    await expect(example).toContainText("Saved: {}");

    await drag(page, line, -50, 0);
    await expect(line).toHaveAttribute("aria-valuenow", "150");
    await expect(example).toContainText("Saved: {}");
    await page.mouse.up();
    await expect(example).toContainText('Saved: {"outline":150}');
    expect((await box(pane)).width).toBeCloseTo(150, 0);
    await drag(page, line, 30, 0);
    await page.keyboard.press("Escape");
    await expect(line).toHaveAttribute("aria-valuenow", "150");
    await page.mouse.up();
    await expect(example).toContainText('Saved: {"outline":150}');
    await line.dblclick();
    await expect(line).toHaveAttribute("aria-valuenow", "200");
  });

  test(`${framework} Splitter works inside another splitter`, async ({ page }) => {
    const example = await openExample(page, framework, "Splitter/nested");
    const tools = example.getByRole("separator", { name: "Tools" });
    const layers = example.getByRole("separator", { name: "Layers" });
    await expect(layers).toHaveAttribute("aria-orientation", "horizontal");
    await drag(page, layers, 0, 40);
    await page.mouse.up();
    await expect(tools).toHaveAttribute("aria-valuenow", "200");
    await expect(layers).toHaveAttribute("aria-valuenow", "64");
    await page.keyboard.press("ArrowUp");
    await expect(layers).toHaveAttribute("aria-valuenow", "58");
    await tools.focus();
    // The pane is after the line, so the line makes it larger on the way to the start.
    await page.keyboard.press("ArrowLeft");
    await expect(tools).toHaveAttribute("aria-valuenow", "216");
  });

  test(`${framework} Splitter keeps all panes in a small container and gets its sizes back`, async ({
    page,
  }) => {
    const example = await openExample(page, framework, "Splitter/limits");
    const splitter = example.locator(".cf-splitter");
    const widths = () =>
      splitter
        .locator("> .cf-splitter__pane")
        .evaluateAll((panes) => panes.map((pane) => Math.round(pane.getBoundingClientRect().width)));
    await setWidth(splitter, "600px");
    await expect.poll(widths).toEqual([160, 198, 240]);
    await setWidth(splitter, "300px");
    await expect.poll(widths).toEqual([102, 120, 76]);
    await setWidth(splitter, "150px");
    await expect.poll(widths).toEqual([54, 64, 30]);
    expect(await splitter.evaluate((element) => element.scrollWidth)).toBe(150);
    await setWidth(splitter, "600px");
    await expect.poll(widths).toEqual([160, 198, 240]);
    // The largest size.
    const folders = example.getByRole("separator", { name: "Folders" });
    await folders.focus();
    await page.keyboard.press("End");
    await expect.poll(widths).toEqual([238, 120, 240]);
  });

  test(`${framework} Splitter follows the direction of the text`, async ({ page }) => {
    const example = await openExample(page, framework, "Splitter/basic");
    await example.evaluate((element) => element.setAttribute("dir", "rtl"));
    const line = example.getByRole("separator");
    await line.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(line).toHaveAttribute("aria-valuenow", "216");
    await drag(page, line, 36, 0);
    await page.mouse.up();
    await expect(line).toHaveAttribute("aria-valuenow", "180");
  });

  test(`${framework} Panel scrolls only its body, also with the keyboard`, async ({ page }) => {
    const example = await openExample(page, framework, "Panel/basic");
    const body = example.locator(".cf-panel__body");
    const bar = example.locator(".cf-panel__bar");
    // A lower panel, so that the text does not fit on any screen.
    await example.locator(".cf-panel").evaluate((element) => (element.style.blockSize = "7rem"));
    await expect(body).toHaveAttribute("tabindex", "0");
    await example.getByRole("button", { name: "Delete notes" }).focus();
    await page.keyboard.press("Tab");
    await expect(body).toBeFocused();
    const top = (await box(bar)).y;
    await page.keyboard.press("End");
    await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(20);
    expect((await box(bar)).y).toBeCloseTo(top, 0);
  });

  test(`${framework} Tabs with the full height give it to a Panel`, async ({ page }) => {
    const example = await openExample(page, framework, "Tabs/full-height");
    const tabs = await box(example.locator(".cf-tabs"));
    const panel = await box(example.locator(".cf-panel"));
    expect(tabs.height).toBeCloseTo(224, 0);
    expect(panel.y + panel.height).toBeCloseTo(tabs.y + tabs.height, 0);
    expect(panel.width).toBeCloseTo(tabs.width, 0);
    const second = await example
      .getByRole("tabpanel")
      .evaluate((element) => element.scrollHeight - element.clientHeight);
    expect(second).toBe(0);
    await example.getByRole("tab", { name: "Contacts" }).focus();
    await page.keyboard.press("ArrowRight");
    // The panel moves a little when it appears.
    const bottom = async () => {
      const text = await box(example.getByRole("tabpanel", { name: "Groups" }));
      return Math.abs(text.y + text.height - tabs.y - tabs.height);
    };
    await expect.poll(bottom).toBeLessThan(1);
  });

  test(`${framework} FieldLayout has one label column, or labels above the controls`, async ({ page }) => {
    const example = await openExample(page, framework, "FieldLayout/basic");
    const layout = example.locator(".cf-field-layout");
    await setWidth(layout, "300px");
    const controls = layout.locator(".cf-input, .cf-select, .cf-number-field__control, .cf-switch");
    const starts = () =>
      controls.evaluateAll((elements) => [
        ...new Set(elements.map((element) => Math.round(element.getBoundingClientRect().left))),
      ]);
    const label = layout.getByText("Room type");
    await expect.poll(starts).toHaveLength(1);
    await setWidth(layout, "289px");
    const wide = await box(label);
    expect(wide.y).toBeLessThan((await box(layout.getByRole("combobox"))).y + 24);
    expect((await starts())[0]).toBeGreaterThan(wide.x + 90);
    await setWidth(layout, "280px");
    // The labels are at the start of the controls.
    await expect.poll(async () => Math.abs((await starts())[0]! - (await box(label)).x)).toBeLessThan(2);
    const narrow = await box(label);
    expect(narrow.y + narrow.height).toBeLessThanOrEqual((await box(layout.getByRole("combobox"))).y);
  });

  test(`${framework} FieldRow puts a date that has no space on a new line`, async ({ page }) => {
    const example = await openExample(page, framework, "FieldRow/messages");
    const row = example.locator(".cf-field-row").first();
    const first = row.getByLabel("First day");
    const last = row.getByLabel("Last day");
    await setWidth(row, "400px");
    const distance = async () => Math.round((await box(last)).y - (await box(first)).y);
    await expect.poll(distance).toBe(0);
    await setWidth(row, "260px");
    await expect.poll(distance).toBeGreaterThan(24);
  });

  test(`${framework} StatusBar hides the last items that do not fit`, async ({ page }) => {
    const example = await openExample(page, framework, "StatusBar/end");
    const bar = example.locator(".cf-status-bar");
    await setWidth(bar, "250px");
    const shown = async (text: string) => {
      const edge = await box(bar);
      const item = await box(bar.getByText(text));
      return item.y + item.height <= edge.y + edge.height + 1;
    };
    expect(await shown("Saved")).toBe(true);
    expect(await shown("Markdown")).toBe(true);
    expect(await shown("2 spaces")).toBe(false);
    expect(await shown("Line 24")).toBe(true);
  });
}

test("The line of a splitter has a target of 24px on a touch screen", async ({ page, isMobile }) => {
  const example = await openExample(page, "native", "Splitter/basic");
  const line = await box(example.getByRole("separator"));
  expect(line.width).toBeGreaterThanOrEqual(isMobile ? 24 : 11);
});
