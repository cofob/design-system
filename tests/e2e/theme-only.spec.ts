import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const styles = readFile(new URL("../../packages/design-system-css/dist/index.css", import.meta.url), "utf8");

for (const { theme, system, visible } of [
  { theme: "light", system: "dark", visible: "light" },
  { theme: "dark", system: "light", visible: "dark" },
  { theme: undefined, system: "light", visible: "light" },
  { theme: undefined, system: "dark", visible: "dark" },
] as const) {
  test(`shows only the ${visible} content with theme ${theme} and system ${system}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: system });
    await page.setContent(
      `<html${theme ? ` data-theme="${theme}"` : ""}><style>${await styles}</style><div class="cf-only-light">Light</div><div class="cf-only-dark">Dark</div></html>`,
    );
    const shown = page.locator(`.cf-only-${visible}`);
    await expect(shown).toBeVisible();
    await expect(shown).toHaveCSS("display", "block");
    await expect(page.locator(`.cf-only-${visible === "light" ? "dark" : "light"}`)).toBeHidden();

    await page.emulateMedia({ media: "print", colorScheme: system });
    await expect(page.locator(".cf-only-light")).toBeVisible();
    await expect(page.locator(".cf-only-dark")).toBeHidden();
  });
}
