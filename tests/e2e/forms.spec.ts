import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const adapters = ["native", "react", "svelte"] as const;

async function openPreview(page: Page, slug: string, adapter: (typeof adapters)[number]): Promise<Locator> {
  await page.goto(`/previews/${slug}/`);
  const preview = page.locator("[data-framework-preview]").first();
  const panel = preview.locator(`[id$="-panel-${adapter}"]`);
  await preview.locator(`[data-framework-tab="${adapter}"]`).click();
  await expect(panel).toBeVisible();
  await expect(panel.locator("astro-island[ssr]")).toHaveCount(0);
  return panel;
}

/** Associates the preview's controls with a form without moving hydrated markup. */
async function attachForm(panel: Locator): Promise<void> {
  await panel.evaluate((element) => {
    const form = document.createElement("form");
    form.id = "forms-spec";
    document.body.append(form);
    for (const control of element.querySelectorAll("fieldset, input, output"))
      control.setAttribute("form", form.id);
  });
}

const formData = (page: Page) =>
  page.evaluate(() =>
    Array.from(new FormData(document.querySelector<HTMLFormElement>("#forms-spec")!), ([name, value]) => [
      name,
      value instanceof File ? value.name : value,
    ]),
  );

for (const adapter of adapters) {
  test(`Combobox keeps text, selection, and form value consistent in ${adapter}`, async ({ page }) => {
    const panel = await openPreview(page, "combobox", adapter);
    await attachForm(panel);
    const input = panel.getByRole("combobox", { name: "Framework" });
    const listbox = panel.getByRole("listbox", { name: "Framework" });
    const active = panel.locator(".cf-combobox__option[data-active]");

    await input.click();
    await expect(listbox).toBeVisible();
    await panel.getByRole("option", { name: /^Svelte/ }).click();
    await expect(listbox).toBeHidden();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("Svelte");
    expect(await formData(page)).toEqual([["framework", "svelte"]]);

    await input.click();
    await expect(panel.getByRole("option")).toHaveCount(4);
    await expect(active).toContainText("Svelte");
    await input.press("Escape");
    await expect(listbox).toBeHidden();

    await input.press("ArrowDown");
    await expect(active).toContainText("Svelte");
    await input.press("ArrowDown");
    await expect(active).toContainText("Vue");
    await input.fill("compiler");
    await expect(active).toContainText("Svelte");
    await input.press("Tab");
    await expect(input).toHaveValue("Svelte");

    await input.fill("");
    await expect.poll(() => formData(page)).toEqual([["framework", ""]]);
  });

  test(`Combobox has an accessible open state in ${adapter}`, async ({ page }) => {
    const panel = await openPreview(page, "combobox", adapter);
    await panel.getByRole("combobox").click();
    await expect(panel.getByRole("listbox")).toBeVisible();
    const results = await new AxeBuilder({ page }).include(`[id$="-panel-${adapter}"]`).analyze();
    expect(results.violations).toEqual([]);
  });

  for (const slug of ["code-block", "terminal-code-block", "table"]) {
    test(`${slug} adds no duplicate landmarks in ${adapter}`, async ({ page }) => {
      const panel = await openPreview(page, slug, adapter);
      await expect(panel.locator("[role='region'] [role='region']")).toHaveCount(0);
      const results = await new AxeBuilder({ page }).withRules(["landmark-unique"]).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test(`Stepper announces the complete step in ${adapter}`, async ({ page }) => {
    const panel = await openPreview(page, "stepper", adapter);
    await expect(panel.locator('[data-state="complete"]').first()).toContainText("Completed");
    await expect(panel.locator('[data-state="current"]').first()).not.toContainText("Completed");
  });

  test(`TextField names and describes its controls separately in ${adapter}`, async ({ page }) => {
    const panel = await openPreview(page, "text-field", adapter);
    const field = panel.getByRole("textbox", { name: "Email", exact: true });
    await expect(field).toHaveAccessibleDescription("We only use this for replies.");
    await expect(panel.locator('[aria-invalid="true"]')).toHaveAccessibleDescription(/.+/);
  });
}

for (const { slug, role, option } of [
  { slug: "segmented-control", role: "radio", option: "List" },
  { slug: "radio-group", role: "radio", option: "Starter" },
  { slug: "checkbox-group", role: "checkbox", option: "Push" },
] as const) {
  for (const adapter of adapters) {
    test(`${slug} can change again after a form reset in ${adapter}`, async ({ page }) => {
      const panel = await openPreview(page, slug, adapter);
      await attachForm(panel);
      const choice = panel.getByRole(role, { name: option }).first();
      const initial = await formData(page);
      await choice.press("Space");
      const changed = await formData(page);
      expect(changed).not.toEqual(initial);
      await page.evaluate(() => document.querySelector<HTMLFormElement>("#forms-spec")!.reset());
      await expect.poll(() => formData(page)).toEqual(initial);
      await choice.press("Space");
      await expect.poll(() => formData(page)).toEqual(changed);
    });
  }
}

for (const adapter of ["react", "svelte"] as const) {
  test(`FileUpload submits exactly the listed files in ${adapter}`, async ({ page }) => {
    const panel = await openPreview(page, "file-upload", adapter);
    await attachForm(panel);
    const input = panel.locator('input[type="file"]');
    const file = (name: string, mimeType: string) => ({ name, mimeType, buffer: Buffer.from("x") });

    await input.setInputFiles([file("a.png", "image/png")]);
    await input.setInputFiles([file("b.png", "image/png"), file("c.exe", "application/octet-stream")]);
    await expect(panel.getByRole("alert")).toContainText("1 file was not accepted.");
    expect(await formData(page)).toEqual([
      ["attachments", "a.png"],
      ["attachments", "b.png"],
    ]);

    await panel.getByRole("button", { name: "Remove a.png" }).press("Enter");
    await expect(input).toBeFocused();
    await expect(panel.getByRole("alert")).toHaveCount(0);
    expect(await formData(page)).toEqual([["attachments", "b.png"]]);
  });

  test(`Slider readout survives a form reset in ${adapter}`, async ({ page }) => {
    const panel = await openPreview(page, "slider", adapter);
    await attachForm(panel);
    const slider = panel.getByRole("slider");
    const output = panel.locator("output");
    await slider.press("End");
    await expect(output).toHaveText("100%");
    await page.evaluate(() => document.querySelector<HTMLFormElement>("#forms-spec")!.reset());
    await expect(output).toHaveText("64%");
    await slider.press("Home");
    await expect(output).toHaveText("0%");
    await expect(slider).toHaveAttribute("aria-valuetext", "0%");
  });
}

test("wide terminal output and hidden table text stay inside their blocks", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const terminal = await openPreview(page, "terminal-code-block", "native");
  const overflow = await terminal.locator(".cf-terminal-code-block").evaluate((block) => {
    block.querySelector(".cf-terminal-code-block__output")!.textContent = "x".repeat(200);
    const edge = block.getBoundingClientRect().right;
    return Array.from(
      block.querySelectorAll(".cf-code-copy"),
      (button) => button.getBoundingClientRect().right - edge,
    );
  });
  expect(Math.max(...overflow)).toBeLessThanOrEqual(0);

  const table = await openPreview(page, "table", "native");
  const pageOverflow = await table.locator(".cf-table-container").evaluate((container) => {
    container.style.setProperty("--cf-table-min-width", "60rem");
    const hidden = document.createElement("span");
    hidden.className = "cf-visually-hidden";
    hidden.textContent = "Details";
    container.querySelector("tbody tr")!.lastElementChild!.append(hidden);
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  expect(pageOverflow).toBeLessThanOrEqual(0);
});

test("Link and IconButton appearance attributes change the rendering", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const style = (locator: Locator, attributes: Record<string, string>, property: string) =>
    locator.evaluate(
      (element, [values, name]) => {
        const copy = element.cloneNode(true) as HTMLElement;
        for (const [key, value] of Object.entries(values)) copy.setAttribute(key, value);
        copy.style.transition = "none";
        element.after(copy);
        const result = getComputedStyle(copy).getPropertyValue(name);
        copy.remove();
        return result;
      },
      [attributes, property] as const,
    );

  const link = (await openPreview(page, "link", "native")).locator(".cf-link");
  const plain = await style(link, {}, "text-decoration-color");
  expect(await style(link, { "data-underline": "hover" }, "text-decoration-color")).toBe(plain);
  expect(await style(link, { "data-underline": "none" }, "text-decoration-color")).toBe(plain);
  expect(await style(link, { "data-underline": "always" }, "text-decoration-color")).not.toBe(plain);
  expect(await style(link, { "data-quiet": "true" }, "color")).not.toBe(await style(link, {}, "color"));

  const button = (await openPreview(page, "icon-button", "native")).locator(".cf-icon-button").first();
  const backgrounds = await Promise.all(
    [{}, ...["primary", "ghost", "danger"].map((variant) => ({ "data-variant": variant }))].map(
      (attributes) => style(button, attributes, "background-color"),
    ),
  );
  expect(new Set(backgrounds).size).toBe(4);
  const colors = await Promise.all(
    [{}, ...["accent", "success", "warning", "danger"].map((tone) => ({ "data-tone": tone }))].map(
      (attributes) => style(button, attributes, "color"),
    ),
  );
  expect(new Set(colors).size).toBe(5);
});
