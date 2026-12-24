import { expect, test } from "@playwright/test";
import { checkRoute, checkTheme } from "./checks";

checkRoute("/", "Python developer.");
checkRoute("/blog/", "2 posts");
checkRoute("/blog/tags/", "vibecoding");
checkRoute("/blog/codex-start/", "Installation");
checkRoute("/blog/bambu-lab-p2s-filament-settings/", "PLA Pure Absolute Black");
checkRoute("/feed/", "My filament settings for the Bambu Lab P2S.");
checkTheme();

test("opens a post from the home page", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "All posts" }).click();
  await page.getByRole("link", { name: "codex-start: Codex in a separate container" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "codex-start: Codex in a separate container",
  );
  await expect(
    page.getByRole("list", { name: "My messages about pi-start" }).getByRole("listitem"),
  ).toHaveCount(3);
});

test("searches posts and shows an empty state", async ({ page }) => {
  await page.goto("/blog/", { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox", { name: "Search posts" });
  await search.fill("docker");
  await expect(page.getByText("1 post", { exact: true })).toBeVisible();
  await expect(page.locator("mark")).toHaveText("Docker");
  await search.fill("nothing");
  await expect(page.getByRole("heading", { name: "No posts found" })).toBeVisible();
});

test("filters posts by the tag in the URL", async ({ page }) => {
  await page.goto("/blog/codex-start/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "vibecoding" }).click();
  await expect(page).toHaveURL("/blog/?tag=vibecoding");
  await expect(page.getByText("1 post", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 post", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "All", exact: true }).click();
  await expect(page.getByText("2 posts", { exact: true })).toBeVisible();
});

test("goes to a section and to the next post with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/blog/bambu-lab-p2s-filament-settings/", { waitUntil: "networkidle" });
  const contents = page.getByRole("navigation", { name: "On this page" });
  const link = contents.getByRole("link", { name: "FilHub" });
  await link.press("Enter");
  await expect(page).toHaveURL(/#filhub$/);
  await expect(page.getByRole("heading", { name: "FilHub" })).toBeInViewport();
  await expect(link).toHaveAttribute("aria-current", "location");

  const posts = page.getByRole("navigation", { name: "More posts" });
  await posts.getByRole("link", { name: /codex-start/ }).press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("codex-start");
  await expect(contents.getByRole("link")).toHaveText(["Installation", "The sandbox of Codex", "pi-start"]);
  await expect(posts.getByRole("link")).toHaveText(["Newer post Filament settings for Bambu Lab P2S"]);
});

test("copies a code block of a Markdown post", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/blog/codex-start/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Copy sh code" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain("codex-start run");
});

test("lists the entries of the RSS file on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.route("**/rss.xml", (route) => route.abort());
  await page.goto("/feed/", { waitUntil: "networkidle" });
  await expect(page.getByText("Could not load the feed")).toBeVisible();
  await page.unroute("**/rss.xml");
  await page.getByRole("button", { name: "Try again" }).click();
  const entries = page.getByRole("list", { name: "Feed entries" }).getByRole("listitem");
  await expect(entries).toHaveCount(2);
  await entries.first().getByRole("link").click();
  await expect(page).toHaveURL("/blog/bambu-lab-p2s-filament-settings/");
});

test("prints a post without navigation", async ({ page }) => {
  await page.goto("/blog/codex-start/", { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const name of ["On this page", "More posts"])
    await expect(page.getByRole("navigation", { name })).toBeHidden();
  await expect(page.getByRole("link", { name: "All posts" })).toBeHidden();
  await expect(page.getByRole("contentinfo")).toBeHidden();
});

test("shows the 404 page", async ({ page }) => {
  const response = await page.goto("/missing/");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Page not found.")).toBeVisible();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL("/");
});

test("shows posts without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/blog/");
  await page.getByRole("link", { name: "Filament settings for Bambu Lab P2S" }).click();
  await expect(page.getByRole("table").first()).toContainText("0.9604");
  await context.close();
});
