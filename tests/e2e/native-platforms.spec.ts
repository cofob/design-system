import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import componentGroups from "../../apps/showroom/src/data/components.json" with { type: "json" };
import windows from "../../apps/showroom/src/data/native/windows.json" with { type: "json" };

const labels = ["HTML", "React", "Svelte", "Swift", "Kotlin", "C#", "Rust"];
const tabs = (page: Page) => page.getByRole("tablist", { name: "Framework" }).getByRole("tab");
const panel = (page: Page) => page.getByRole("tabpanel");

test("the keyboard moves through all framework tabs, and the choice stays on the next page", async ({
  page,
}) => {
  await page.goto("/components/button/");
  await expect(tabs(page)).toHaveText(labels);
  await tabs(page).first().focus();
  for (const label of [...labels.slice(1), "HTML"]) {
    await page.keyboard.press("ArrowRight");
    const tab = tabs(page).getByText(label, { exact: true });
    await expect(tab).toBeFocused();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(panel(page)).toHaveAccessibleName(label);
    await expect(panel(page)).toHaveCount(1);
  }
  await page.keyboard.press("End");
  await expect(tabs(page).last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(tabs(page).first()).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await expect(panel(page)).toHaveAccessibleName("C#");

  await page.goto("/components/badge/");
  await expect(panel(page)).toHaveAccessibleName("C#");
  // A page without this tab starts with HTML.
  await page.goto("/templates/settings/");
  await expect(tabs(page)).toHaveText(["HTML", "React", "Svelte"]);
  await expect(panel(page)).toHaveAccessibleName("HTML");
});

test("a native tab shows the type and the code of the gallery", async ({ page }) => {
  await page.goto("/components/button/");
  await tabs(page).getByText("C#", { exact: true }).click();
  await expect(panel(page).locator(".astro-note").first()).toHaveText(
    `Windows: ${windows.Button.api} for Button.`,
  );
  const names = panel(page).locator(".cf-code-block__language");
  expect(new Set(await names.allTextContents())).toEqual(new Set(["XAML", "C#"]));
  await expect(panel(page).getByRole("region", { name: "Basic XAML code" })).toContainText("<Button");
  await expect(panel(page).getByRole("link", { name: "Source" })).toHaveAttribute(
    "href",
    "https://github.com/cofob/design-system/blob/main/packages/design-system-windows/gallery/Pages/ButtonPage.xaml",
  );
});

for (const [label, declaration] of [
  ["Swift", "static func cf("],
  ["Kotlin", "fun CfButton("],
  ["C#", "static void SetVariant(ButtonBase element, CfVariant value);"],
  ["Rust", "fn variant(self, variant: ButtonVariant) -> Self;"],
] as const) {
  test(`the ${label} tab shows the API under the examples`, async ({ page }) => {
    await page.goto("/components/button/");
    await tabs(page).getByText(label, { exact: true }).click();
    await expect(panel(page).getByRole("heading").last()).toHaveText("API");
    await expect(panel(page).getByRole("region", { name: `Button ${label} API` })).toContainText(declaration);
  });
}

test("a native tab has a description of its own if the one of the page is for the web", async ({ page }) => {
  await page.goto("/components/select/");
  await tabs(page).getByText("Kotlin", { exact: true }).click();
  await expect(panel(page).locator("p").first()).toHaveText("Field that selects one option from a list.");
});

test("the start page has a link to the native packages", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Windows, macOS, iOS, Android, and gpui" }).click();
  await expect(page).toHaveURL(/\/native\/$/);
});

test("a native tab says why a component is not available", async ({ page }) => {
  await page.goto("/components/skip-link/");
  for (const [label, platform] of [
    ["Swift", "macOS and iOS"],
    ["Kotlin", "Android"],
    ["C#", "Windows"],
    ["Rust", "gpui"],
  ] as const) {
    await tabs(page).getByText(label, { exact: true }).click();
    await expect(panel(page)).toHaveText(
      `${platform}: not available. Screen readers move between headings and areas.`,
    );
  }
});

test("the native page starts the showroom app of each package", async ({ page }) => {
  await page.goto("/native/");
  for (const [platform, command] of [
    ["Windows", "dotnet run --project gallery"],
    ["macOS, iOS, and iPadOS", "Gallery.xcodeproj"],
    ["Android", "./gradlew :gallery:installDebug"],
    ["gpui", "cargo run -p cofob-design-system-gallery"],
  ] as const) {
    await expect(page.getByRole("region", { name: `${platform} showroom app` })).toContainText(command);
  }
});

test("the examples page shows the native applications in the theme of the page", async ({ page }) => {
  await page.goto("/examples/");
  const link = page.getByRole("link", { name: "Source code for gpui: Messenger" });
  await expect(link).toHaveAttribute(
    "href",
    "https://github.com/cofob/design-system/tree/main/examples/native/gpui/messenger",
  );
  const picture = page.getByRole("listitem").filter({ has: link }).getByRole("img");
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => document.documentElement.setAttribute("data-theme", value), theme);
    await expect(picture).toHaveCount(1);
    await expect(picture).toHaveAccessibleName("Messenger for gpui");
    await expect(picture).toHaveAttribute("data-mode", theme);
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  }
});

for (const width of [320, 390]) {
  test(`every framework tab is visible at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/components/button/");
    for (const tab of await tabs(page).all()) {
      await tab.click();
      await expect(tab).toBeInViewport({ ratio: 1 });
      const { x, width: size } = (await tab.boundingBox())!;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + size).toBeLessThanOrEqual(width);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      0,
    );
  });
}

test("the table has a row for each component", async ({ page }) => {
  await page.goto("/native/components/");
  const names = componentGroups.flatMap(({ components }) => components.map(({ name }) => name));
  await expect(page.getByRole("table").getByRole("rowheader")).toHaveText(["Done", ...names]);
});

for (const route of ["/native/", "/native/components/", "/components/button/"]) {
  for (const theme of ["light", "dark"]) {
    test(`@a11y ${route} with native code has no axe violations in ${theme}`, async ({ page }) => {
      await page.addInitScript((value) => {
        localStorage.setItem("cf-theme", value);
        localStorage.setItem("cf-showroom-framework", "csharp");
      }, theme);
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);
    });
  }
}
