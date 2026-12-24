import { expect, test } from "@playwright/test";
import { checkRoute, checkTheme } from "./checks";

checkRoute("/", "Install the command");
checkRoute("/start/first-webhook/", "Send the webhook again");
checkRoute("/start/how-it-works/", "The order can change");
checkRoute("/guides/service/", "Check the service");
checkRoute("/guides/reverse-proxy/", "Test the address");
checkRoute("/guides/routes/", "Match a header");
checkRoute("/guides/signatures/", "Rejected requests");
checkRoute("/guides/retries/", "Attempts after 0 s, 1 s, 3 s, 7 s.");
checkRoute("/reference/commands/", "relay replay");
checkRoute("/reference/configuration/", "Write the file");
checkRoute("/reference/http-api/", "Replay a webhook");
checkRoute("/reference/exit-codes/", "Environment variables");
checkRoute("/help/troubleshooting/", "The port is in use");
checkRoute("/help/logs/", "JSON lines");
checkRoute("/help/changelog/", "Version 2.3");
checkTheme();

const nav = { name: "Pages" } as const;

test("opens pages from the sidebar and the next link", async ({ page }) => {
  await page.goto("/");
  const pages = page.getByRole("navigation", nav);
  await pages.getByRole("link", { name: "Commands" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Commands");
  await expect(pages.getByRole("link", { name: "Commands" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Next Configuration" }).click();
  await expect(page).toHaveURL("/reference/configuration/");
});

test("opens a page from the drawer on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Pages" }).click();
  await page.getByRole("dialog", nav).getByRole("link", { name: "Signatures" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Signatures");
});

test("finds a section with the keyboard", async ({ page }) => {
  await page.goto("/help/logs/", { waitUntil: "networkidle" });
  const results = page.getByRole("listbox", { name: "Results" });
  await page.keyboard.press("Control+k");
  await page.keyboard.type("constant-body 429");
  await expect(page.getByText("No results")).toBeVisible();
  await page.getByRole("combobox", { name: "Search in all pages" }).fill("two secrets");
  await expect(results.getByRole("option")).toHaveText([/Signatures: Change the secret/]);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/guides/signatures/#change-the-secret");
});

test("marks the section on the screen in the contents", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/reference/commands/", { waitUntil: "networkidle" });
  const link = page
    .getByRole("navigation", { name: "On this page" })
    .getByRole("link", { name: "relay show" });
  await page.locator("#relay-show").evaluate((heading) => heading.scrollIntoView());
  await expect(link).toHaveAttribute("aria-current", "location");
});

test("keeps the operating system on all pages", async ({ page }) => {
  await page.goto("/help/troubleshooting/", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Linux" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "macOS" })).toHaveAttribute("aria-selected", "true");
  await page.goto("/guides/service/", { waitUntil: "networkidle" });
  await expect(page.getByRole("tab", { name: "macOS" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("LaunchAgents/relay.plist").first()).toBeVisible();
});

test("starts with the operating system of the visitor", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "platform", { value: "Win32" }));
  await page.goto("/guides/service/", { waitUntil: "networkidle" });
  await expect(page.getByRole("tab", { name: "Windows" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Linux" }).click();
  await page.goto("/help/troubleshooting/", { waitUntil: "networkidle" });
  await expect(page.getByRole("tab", { name: "Linux" })).toHaveAttribute("aria-selected", "true");
});

test("has a header with one row on a small phone, which scrolls away in a low window", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    isMobile: true,
    viewport: { width: 320, height: 568 },
  });
  const page = await context.newPage();
  const header = page.getByRole("navigation", { name: "Site" });
  await page.goto("/reference/commands/", { waitUntil: "networkidle" });
  expect((await header.boundingBox())!.height).toBeLessThan(64);
  await page.evaluate(() => scrollTo(0, 600));
  await expect(header).toBeInViewport();
  await page.setViewportSize({ width: 667, height: 375 });
  await page.evaluate(() => scrollTo(0, 600));
  await expect(header).not.toBeInViewport();
  await expect(page.getByRole("button", { name: "Pages" })).not.toBeInViewport();
  await context.close();
});

test("marks what an older version does not have", async ({ page }) => {
  await page.goto("/guides/routes/", { waitUntil: "networkidle" });
  await expect(page.getByText("Added in 2.3")).toBeVisible();
  await page.getByLabel("Version").selectOption("2.1");
  await expect(page.getByText("Not in 2.1")).toBeVisible();
  await expect(page.getByText("These pages describe version 2.3.")).toBeVisible();
  await page.goto("/reference/configuration/", { waitUntil: "networkidle" });
  await expect(page.getByLabel("Version")).toHaveValue("2.1");
  await expect(page.getByText("Not in 2.1").first()).toBeVisible();
});

test("writes the configuration while the options change", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/reference/configuration/", { waitUntil: "networkidle" });
  const form = page.getByRole("form", { name: "relay.json" });
  const file = page.getByRole("tabpanel", { name: "relay.json" });
  await form.getByLabel("Port").fill("9000");
  await expect(file).toContainText('"port": 9000');
  await expect(file.locator("[data-highlighted]")).toContainText(['"port": 9000']);

  await form.getByLabel("Port").fill("99999");
  await expect(page.getByText("Write a number from 1 to 65535.")).toBeVisible();
  await expect(file).toContainText('"port": 9000');
  await expect(page.getByRole("button", { name: "Download relay.json" })).toBeDisabled();
  await form.getByLabel("Port").fill("9000");

  await page.getByRole("button", { name: "Add route" }).press("Enter");
  await form.getByLabel("Path", { exact: true }).fill("/mail/*");
  await expect(file).toContainText('"path": "/mail/*"');
  await form.getByRole("switch", { name: "Run in a container" }).press("Space");
  await page.getByRole("tab", { name: "compose.yaml" }).click();
  await expect(page.getByRole("tabpanel", { name: "compose.yaml" })).toContainText("9000:9000");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download relay.json" }).click();
  expect((await download).suggestedFilename()).toBe("relay.json");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(file).not.toContainText("port");
});

test("adds, checks, and removes routes with the keyboard", async ({ page }) => {
  await page.goto("/reference/configuration/", { waitUntil: "networkidle" });
  const routes = page.getByRole("group", { name: "Routes", exact: true });
  const file = page.getByRole("tabpanel", { name: "relay.json" });
  const add = routes.getByRole("button", { name: "Add route" });
  await add.press("Enter");
  await expect(routes.getByLabel("Path")).toBeFocused();
  await routes.getByLabel("Target of the route").fill("localhost");
  await expect(routes.getByLabel("Target of the route")).toHaveAttribute("aria-invalid", "true");
  await routes.getByLabel("Target of the route").fill("http://localhost:5000");
  await expect(file).toContainText('"target": "http://localhost:5000"');
  await routes.getByRole("button", { name: "Remove Route /orders" }).press("Enter");
  await expect(routes.getByLabel("Path")).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(file).not.toContainText("routes");
});

test("keeps the header on the screen, and a section stops below it", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto("/reference/commands/#relay-show", { waitUntil: "networkidle" });
  const bar = await page.getByRole("navigation", { name: "Site" }).boundingBox();
  expect(bar?.y).toBe(0);
  const heading = await page.locator("#relay-show").boundingBox();
  expect(heading!.y).toBeGreaterThanOrEqual(bar!.height);
  expect(heading!.y).toBeLessThan(300);
});

test("copies one of the files", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/guides/service/", { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "relay/relay.json" }).click();
  await page.getByRole("button", { name: "Copy file" }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('{\n  "target": "http://app:3000",\n  "host": "0.0.0.0"\n}');
});

test("shows the time of each retry", async ({ page }) => {
  await page.goto("/guides/retries/", { waitUntil: "networkidle" });
  const count = page.getByRole("slider", { name: "retries.count" });
  await count.scrollIntoViewIfNeeded();
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await count.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("Attempts after 0 s, 1 s, 3 s, 7 s, 15 s.")).toBeVisible();
});

test("saves an answer about the page", async ({ page }) => {
  await page.goto("/help/logs/", { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: "No", exact: true }).check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Write what is missing.")).toBeVisible();
  await page.getByLabel("What is missing?").fill("How to rotate the log");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Text saved in this browser.")).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByLabel("What is missing?")).toHaveValue("How to rotate the log");
});

test("prints only the page", async ({ page }) => {
  await page.goto("/guides/routes/", { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", nav)).toBeHidden();
  await expect(page.locator("#feedback")).toBeHidden();
  for (const name of ["Site", "Breadcrumb", "On this page", "Previous and next page"])
    await expect(page.getByRole("navigation", { name })).toBeHidden();
});

test("all links go to a page and a section", async ({ page }) => {
  test.slow();
  await page.goto("/");
  const routes = await page
    .getByRole("navigation", nav)
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).pathname));
  expect(routes).toHaveLength(15);
  const ids = new Map<string, string[]>();
  const links = new Set<string>();
  for (const route of routes) {
    await page.goto(route);
    ids.set(route, await page.locator("[id]").evaluateAll((elements) => elements.map(({ id }) => id)));
    for (const link of await page.locator("main a").evaluateAll((elements) =>
      elements
        .map((element) => element as HTMLAnchorElement)
        .filter((element) => element.origin === location.origin)
        .map((element) => element.pathname + element.hash),
    ))
      links.add(link);
  }
  const broken = [...links].filter((link) => {
    const [route, id] = link.split("#");
    return !ids.has(route) || (id && !ids.get(route)?.includes(id));
  });
  expect(broken).toEqual([]);
});

test("shows the 404 page", async ({ page }) => {
  const response = await page.goto("/missing/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await page.getByRole("main").getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("listbox", { name: "Results" }).getByRole("option").first()).toContainText(
    "Installation",
  );
});

test("loads no framework code on static pages", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "script") scripts.push(request.url());
  });
  await page.goto("/reference/commands/", { waitUntil: "networkidle" });
  expect(scripts.filter((url) => /client|react|svelte|asciinema/i.test(url))).toEqual([]);
});
