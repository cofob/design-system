import { expect, test } from "@playwright/test";

const names = [
  "scene-editor",
  "messenger",
  "react-admin",
  "workspace",
  "keyboard",
  "observatory",
  "sveltekit-settings",
  "static-status",
  "astro-docs",
  "cofob-dev",
];

// The development server needs the result of `npm run build:example-site`.
for (const name of names) {
  test(`${name} opens on the Examples page and alone`, async ({ page }) => {
    // Without a GPU, the 3D scenes need seconds to appear.
    test.slow();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    await page.goto("/examples/");
    const frame = page.locator(`iframe[src="/examples/${name}/"]`);
    await frame.scrollIntoViewIfNeeded();
    await expect(frame.contentFrame().locator("h1")).toBeVisible();

    await page.goto(`/examples/${name}/`, { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toBeVisible();
    // Links must stay in the example.
    const links = await page
      .locator("a[href]")
      .evaluateAll((items) => items.map((item) => (item as HTMLAnchorElement).href));
    const origin = new URL(page.url()).origin;
    for (const link of links.filter((href) => href.startsWith(origin)))
      expect(link).toContain(`/examples/${name}/`);
    expect(errors).toEqual([]);
  });
}

test("the settings example validates and saves in the browser", async ({ page }) => {
  await page.goto("/examples/sveltekit-settings/profile/", { waitUntil: "networkidle" });
  const name = page.getByRole("textbox", { name: "Name" }).first();
  await name.fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription(/Enter/);
  await name.fill("Grace Hopper");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("Grace Hopper");
});

test("the blog example opens a post and filters by tag", async ({ page }) => {
  await page.goto("/examples/cofob-dev/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "All posts" }).click();
  await expect(page).toHaveURL(/\/examples\/cofob-dev\/blog\/$/);
  await page.locator('a[href$="/blog/codex-start/"]').first().click();
  const image = page.locator('img[src$="visualization.webp"]');
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((item: HTMLImageElement) => item.naturalWidth)).toBeGreaterThan(0);
  await page.locator('a[href*="?tag="]').first().click();
  await expect(page.locator('[aria-current="page"]').last()).toBeVisible();
});

test("the admin example filters its services and changes the density", async ({ page }) => {
  await page.goto("/examples/react-admin/#/services");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  const name = (await rows.nth(1).getByRole("link").first().textContent())!.trim();
  await page.getByRole("searchbox").first().fill(name);
  await expect(rows).toHaveCount(1);
  await page.goto("/examples/react-admin/#/account");
  await page.getByRole("radio", { name: "Dense" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-density", "dense");
});
