import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["Native", "React", "Svelte"] as const;
type Framework = (typeof frameworks)[number];

const slugs = [
  "segmented-control",
  "checkbox-group",
  "number-field",
  "copy-button",
  "table-of-contents",
  "command-palette",
] as const;

async function openPanel(page: Page, slug: (typeof slugs)[number], framework: Framework): Promise<Locator> {
  await page.goto(`/previews/${slug}/`);
  return selectPanel(page, framework);
}

async function selectPanel(page: Page, framework: Framework): Promise<Locator> {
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

/** Everything that assistive technology or a reader can compare, without generated IDs. */
async function signature(panel: Locator) {
  return {
    aria: await panel.locator(".astro-demo").ariaSnapshot(),
    controls: await panel.locator("a, button, input").evaluateAll((elements) =>
      elements
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const control = element as HTMLInputElement;
          const box = element.getBoundingClientRect();
          return {
            tag: element.tagName,
            type: control.type ?? "",
            value: control.value ?? "",
            checked: control.checked ?? false,
            disabled: element.getAttribute("aria-disabled") ?? String(control.disabled ?? false),
            tabIndex: control.tabIndex,
            width: Math.round(box.width),
            height: Math.round(box.height),
          };
        }),
    ),
  };
}

for (const slug of slugs) {
  test(`${slug} matches across adapters`, async ({ page }) => {
    const native = await signature(await openPanel(page, slug, "Native"));
    for (const framework of ["React", "Svelte"] as const) {
      const other = await signature(await selectPanel(page, framework));
      const normalize = (value: string) => value.replaceAll(/#(native|react|svelte)-/g, "#");
      expect(normalize(other.aria), framework).toBe(normalize(native.aria));
      expect(other.controls, framework).toEqual(native.controls);
    }
  });

  for (const theme of ["light", "dark"] as const) {
    test(`@a11y ${slug} has no axe violations in ${theme}`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
      await page.goto(`/previews/${slug}/`);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      for (const framework of frameworks) {
        const panel = await selectPanel(page, framework);
        const include = `[data-framework-panel="${framework.toLowerCase()}"]`;
        const results = await new AxeBuilder({ page }).include(include).analyze();
        expect(results.violations, framework).toEqual([]);
        if (slug !== "command-palette") continue;
        const dialog = panel.locator("dialog");
        await panel.getByRole("button", { name: "Open command palette" }).click();
        await dialog.evaluate((element) =>
          Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished)),
        );
        const open = await new AxeBuilder({ page }).include(`${include} dialog`).analyze();
        expect(open.violations, `${framework} open`).toEqual([]);
        await page.keyboard.type("zzz");
        const empty = await new AxeBuilder({ page }).include(`${include} dialog`).analyze();
        expect(empty.violations, `${framework} empty`).toEqual([]);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    });
  }

  test(`${slug} fits a 320px viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const framework of frameworks) {
      const panel = await openPanel(page, slug, framework);
      if (slug === "command-palette") {
        await panel.getByRole("button", { name: "Open command palette" }).click();
      }
      const overflow = await panel.evaluate((root) => {
        const frame = root.querySelector(".astro-demo")!.getBoundingClientRect();
        return Array.from(root.querySelectorAll("*"))
          .filter((element) => !element.closest(".cf-visually-hidden") && element.getClientRects().length > 0)
          .filter((element) => {
            const box = element.getBoundingClientRect();
            const limit = element.closest("dialog") ? innerWidth : frame.right;
            return box.right > limit + 1 || box.left < -1;
          })
          .map((element) => element.className);
      });
      expect(overflow, framework).toEqual([]);
    }
  });
}

for (const framework of frameworks) {
  test(`${framework} SegmentedControl uses native radio keys and skips disabled options`, async ({
    page,
  }) => {
    const panel = await openPanel(page, "segmented-control", framework);
    const view = panel.getByRole("group", { name: "View" });
    await view.getByRole("radio", { name: "Board" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(view.getByRole("radio", { name: "Calendar" })).toBeChecked();
    await expect(view.getByRole("radio", { name: "Calendar" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(view.getByRole("radio", { name: "List" })).toBeChecked();

    // One tab stop per group, and the disabled option is never selected.
    await page.keyboard.press("Tab");
    const density = panel.getByRole("group", { name: "Density" });
    await expect(density.getByRole("radio", { name: "Default" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(density.getByRole("radio", { name: "Compact" })).toBeChecked();

    await panel.locator("label").filter({ hasText: "Monthly" }).click();
    await expect(panel.getByRole("radio", { name: "Monthly" })).toBeChecked();
    await expect(panel.getByRole("radio", { name: "Yearly" })).not.toBeChecked();
  });

  test(`${framework} CheckboxGroup toggles values and describes the group`, async ({ page }) => {
    const panel = await openPanel(page, "checkbox-group", framework);
    const topics = panel.getByRole("group", { name: "Notifications" });
    await expect(topics).toHaveAccessibleDescription("Choose any that apply.");
    await expect(panel.getByRole("group", { name: "Regions" })).toHaveAccessibleDescription(
      "Choose at least one region.",
    );
    await topics.getByRole("checkbox", { name: "Email" }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await expect(topics.getByRole("checkbox", { name: "Push" })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(topics.getByRole("checkbox", { name: "Email" })).not.toBeChecked();
    await expect(topics.getByRole("checkbox", { name: "Push" })).toBeChecked();
    await expect(topics.getByRole("checkbox", { name: "SMS" })).toBeDisabled();
  });

  test(`${framework} NumberField steps exactly and applies limits only on commit`, async ({ page }) => {
    const panel = await openPanel(page, "number-field", framework);
    const quantity = panel.getByRole("spinbutton", { name: "Quantity" });
    const opacity = panel.getByRole("spinbutton", { name: "Opacity" });
    const decrease = panel.getByRole("button", { name: "Decrease Quantity" });
    const increase = panel.getByRole("button", { name: "Increase Quantity" });
    await expect(quantity).toHaveAccessibleDescription("Between 1 and 5.");

    const status = panel.locator("[data-cf-number-status]");
    await panel.getByRole("button", { name: "Increase Opacity" }).click();
    await expect(opacity).toHaveValue("0.3");
    await expect(status.nth(1)).toHaveText("0.3");
    for (const expected of ["0.4", "0.5", "0.6", "0.7"]) {
      await panel.getByRole("button", { name: "Increase Opacity" }).click();
      await expect(opacity).toHaveValue(expected);
    }

    await decrease.click();
    await expect(quantity).toHaveValue("1");
    await expect(decrease).toHaveAttribute("aria-disabled", "true");
    await quantity.focus();
    await page.keyboard.press("ArrowUp");
    await expect(quantity).toHaveValue("2");
    await expect(decrease).not.toHaveAttribute("aria-disabled", "true");

    // Out-of-range text stays while typing and is limited on blur and on Enter.
    await quantity.press("ControlOrMeta+a");
    await page.keyboard.type("42");
    await expect(quantity).toHaveValue("42");
    await page.keyboard.press("Tab");
    await expect(quantity).toHaveValue("5");
    await expect(increase).toHaveAttribute("aria-disabled", "true");
    await quantity.press("ControlOrMeta+a");
    await page.keyboard.type("0");
    await expect(quantity).toHaveValue("0");
    await page.keyboard.press("Enter");
    await expect(quantity).toHaveValue("1");

    // Decimals and signs pass through states that the browser reports as an empty value.
    await opacity.press("ControlOrMeta+a");
    await page.keyboard.type("0.25");
    await expect(opacity).toHaveValue("0.25");
    await opacity.press("ControlOrMeta+a");
    await page.keyboard.type("1e");
    await page.keyboard.press("Tab");
    expect(await opacity.evaluate((input: HTMLInputElement) => input.validity.badInput)).toBe(false);
    await expect(opacity).not.toHaveValue("");

    await quantity.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
    await page.keyboard.press("Tab");
    await expect(quantity).toHaveValue("");
    await expect(panel.getByRole("spinbutton", { name: "Managed limit" })).toBeDisabled();
    await panel.getByRole("button", { name: "Increase Managed limit" }).click({ force: true });
    await expect(panel.getByRole("spinbutton", { name: "Managed limit" })).toHaveValue("10");
  });

  test(`${framework} CopyButton copies its value and announces both outcomes`, async ({ page }) => {
    await page.addInitScript(() => {
      const state = window as unknown as { copied: string[]; failCopy: boolean };
      state.copied = [];
      state.failCopy = false;
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (value: string) => {
            if (state.failCopy) throw new Error("denied");
            state.copied.push(value);
          },
        },
      });
    });
    const panel = await openPanel(page, "copy-button", framework);
    const button = panel.locator("[data-cf-copy-button]").first();
    const status = panel.locator("[data-cf-copy-status]").first();
    await expect(button).toHaveAccessibleName("Copy command");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAccessibleName("Copied");
    await expect(status).toHaveText("Copied to clipboard.");
    await expect(button).toBeFocused();
    expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([
      "npm install @cofob/design-system-css",
    ]);
    await expect(button).toHaveAccessibleName("Copy command", { timeout: 4000 });
    await expect(status).toHaveText("");

    await page.evaluate(() => ((window as unknown as { failCopy: boolean }).failCopy = true));
    const iconOnly = panel.locator("[data-cf-copy-button]").last();
    await expect(iconOnly).toHaveAccessibleName("Copy link");
    await iconOnly.click();
    await expect(iconOnly).toHaveAccessibleName("Try again");
    await expect(panel.locator("[data-cf-copy-status]").last()).toHaveText("Could not copy to clipboard.");
  });

  test(`${framework} TableOfContents follows scrolling and the followed link`, async ({ page }) => {
    const panel = await openPanel(page, "table-of-contents", framework);
    const nav = panel.getByRole("navigation", { name: "On this page" });
    const content = panel.getByRole("region", { name: "Release guide" });
    const current = nav.locator("[aria-current='location']");
    await expect(current).toHaveText("Install");
    await expect(current).toHaveCount(1);

    await content.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
    await expect(current).toHaveText("Release");
    await content.evaluate((element) => element.scrollTo({ top: 0 }));
    await expect(current).toHaveText("Install");

    await nav.getByRole("link", { name: "Requirements" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#(native|react|svelte)-toc-requirements$/);
    await expect(current).toHaveText("Requirements");
    // Both final sections end up in the last screen, so only the followed link can tell them apart.
    await nav.getByRole("link", { name: "Configure" }).click();
    await expect(current).toHaveText("Configure");
    await nav.getByRole("link", { name: "Release" }).click();
    await expect(current).toHaveText("Release");
    await expect(current).toHaveCount(1);
  });

  test(`${framework} CommandPalette supports the complete keyboard flow`, async ({ page }) => {
    const panel = await openPanel(page, "command-palette", framework);
    const trigger = panel.getByRole("button", { name: "Open command palette" });
    const dialog = panel.getByRole("dialog", { name: "Command palette" });
    const input = panel.getByRole("combobox", { name: "Search commands" });
    const active = panel.locator("[role='option'][aria-selected='true']");
    const result = panel.locator("[data-command-result]");
    await expect(trigger).toHaveAttribute("aria-keyshortcuts", "Control+K Meta+K");

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    await expect(active).toContainText("Browse components");
    await expect(input).toHaveAttribute("aria-activedescendant", (await active.getAttribute("id"))!);

    await page.keyboard.press("ArrowUp");
    await expect(active).toContainText("Copy link");
    // The disabled command between them is skipped.
    await page.keyboard.press("ArrowUp");
    await expect(active).toContainText("New draft");
    await page.keyboard.press("Home");
    await expect(active).toContainText("Browse components");
    await page.keyboard.press("End");
    await expect(active).toContainText("Copy link");
    await page.keyboard.press("ArrowDown");
    await expect(active).toContainText("Browse components");
    await expect(input).toBeFocused();

    await page.keyboard.type("create");
    await expect(panel.getByRole("option")).toHaveCount(1);
    await expect(active).toContainText("New draft");
    await expect(panel.getByRole("group", { name: "Navigation" })).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(result).toHaveText("New draft");
    await expect(trigger).toBeFocused();

    await page.keyboard.press("ControlOrMeta+k");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    await page.keyboard.type("zzz");
    await expect(panel.getByRole("status")).toHaveText("No commands found");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await expect(input).not.toHaveAttribute("aria-activedescendant", /.+/);
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeVisible();
    await panel.getByRole("option", { name: /Archive post/ }).click({ force: true });
    await expect(dialog).toBeVisible();
    await panel.getByRole("option", { name: "Copy link" }).click();
    await expect(result).toHaveText("Copy link");
    await expect(dialog).toBeHidden();

    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("setup");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/installation\/$/);
  });

  test(`${framework} CommandPalette leaves composition and handled shortcuts alone`, async ({ page }) => {
    const panel = await openPanel(page, "command-palette", framework);
    const trigger = panel.getByRole("button", { name: "Open command palette" });
    const dialog = panel.getByRole("dialog", { name: "Command palette" });
    const input = panel.getByRole("combobox", { name: "Search commands" });
    await trigger.click();
    await page.keyboard.type("draft");
    for (const key of ["Enter", "Escape"]) {
      await input.evaluate((element, pressed) => {
        element.dispatchEvent(
          new KeyboardEvent("keydown", { key: pressed, isComposing: true, bubbles: true, cancelable: true }),
        );
      }, key);
      await expect(dialog).toBeVisible();
      await expect(input).toHaveValue("draft");
    }
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.evaluate(() =>
      window.addEventListener(
        "keydown",
        function handle(event) {
          if (event.key !== "k") return;
          event.preventDefault();
          window.removeEventListener("keydown", handle, true);
        },
        true,
      ),
    );
    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeHidden();
    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeHidden();
  });
}

test("plain HTML keeps working without JavaScript", async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    baseURL: testInfo.project.use.baseURL!,
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto("/previews/segmented-control/");
  const panel = page.locator('[data-framework-panel="native"]');
  await panel.getByRole("radio", { name: "Board" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(panel.getByRole("radio", { name: "List" })).toBeChecked();

  await page.goto("/previews/number-field/");
  await expect(panel.locator(".cf-number-field__step").first()).toBeHidden();
  await panel.getByRole("spinbutton", { name: "Quantity" }).press("ArrowUp");
  await expect(panel.getByRole("spinbutton", { name: "Quantity" })).toHaveValue("3");

  await page.goto("/previews/table-of-contents/");
  await panel.getByRole("link", { name: "Configure" }).click();
  await expect(page).toHaveURL(/#native-toc-configure$/);
  await context.close();
});

test("CopyButton feedback keeps its contrast in every variant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["light", "dark"] as const) {
    await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
    const panel = await openPanel(page, "copy-button", "Native");
    await panel
      .locator(".cf-copy-button")
      .first()
      .evaluate((element) => {
        const button = element.querySelector("button")!;
        button.style.transition = "none";
        for (const variant of ["primary", "secondary", "ghost", "danger"])
          for (const state of ["copied", "error"]) {
            const copy = button.cloneNode(true) as HTMLButtonElement;
            Object.assign(copy.dataset, { variant, copyState: state });
            element.append(copy);
          }
      });
    const axe = await new AxeBuilder({ page })
      .include('[data-framework-panel="native"] .cf-copy-button')
      .withRules(["color-contrast"])
      .analyze();
    expect(axe.violations, theme).toEqual([]);
  }
});

test("new controls stay distinguishable in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const segmented = await openPanel(page, "segmented-control", "Native");
  const backgrounds = await segmented
    .locator(".cf-segmented-control__option")
    .evaluateAll((options) => options.slice(0, 2).map((option) => getComputedStyle(option).backgroundColor));
  expect(backgrounds[0]).not.toBe(backgrounds[1]);

  const palette = await openPanel(page, "command-palette", "Native");
  await palette.getByRole("button", { name: "Open command palette" }).click();
  const items = await palette
    .locator(".cf-command-palette__item")
    .evaluateAll((options) => options.slice(0, 2).map((option) => getComputedStyle(option).backgroundColor));
  expect(items[0]).not.toBe(items[1]);
});
