import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// The build writes the CDN, so the dev server does not have it.
const server = process.env.PLAYWRIGHT_SERVER ?? (process.env.CI ? "preview" : "dev");
test.skip(server !== "preview", "The CDN is only in the static build.");
test.skip(({ isMobile }) => isMobile, "The CDN does not depend on the device.");

const dist = new URL("../../apps/showroom/dist/", import.meta.url);
const packages = new URL("../../packages/", import.meta.url);
const bundles = {
  css: new URL("design-system-css/dist/index.min.js", packages).pathname,
  player: new URL("design-system-asciinema-player/dist/index.min.js", packages).pathname,
};

test("a page on another origin uses the stylesheet, the font, and the controllers", async ({
  page,
  baseURL,
}) => {
  const redirects = readFileSync(new URL("_redirects", dist), "utf8");
  const latest = (name: string) =>
    `${baseURL}${redirects.match(new RegExp(`^/cdn/${name}/latest/\\* (.+)/:splat 302$`, "m"))?.[1]}`;
  // Cloudflare Pages adds this header to every file. The preview server does not.
  await page.route(`${baseURL}/cdn/**`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), "access-control-allow-origin": "*" },
    });
  });
  await page.route("https://consumer.test/", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><html lang="en" data-theme="light"><head><title>Test</title>
        <link rel="stylesheet" href="${latest("css")}/index.css"></head><body>
        <button class="cf-button" type="button">Save</button>
        <script type="module">
          import { initDesignSystem } from "${latest("css")}/index.js";
          initDesignSystem();
          document.body.dataset.ready = "true";
        </script></body></html>`,
    }),
  );
  await page.goto("https://consumer.test/");
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
  await expect(page.getByRole("button")).toHaveCSS("cursor", "pointer");
  expect(await page.evaluate(async () => (await document.fonts.load("16px Manrope")).length)).toBe(1);
});

test("the single files work without a bundler", async ({ page }) => {
  // The CDN has these files from the first release after 0.5.0, so the test takes them from the packages.
  await page.route("https://consumer.test/**", (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (name === "css.js") return route.fulfill({ path: bundles.css });
    if (name === "player.js") return route.fulfill({ path: bundles.player });
    return route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><title>Test</title>
        <div data-cf-toast-viewport></div>
        <div id="player">
          <div data-cf-asciinema-player-stage><div data-cf-asciinema-player-mount></div></div>
          <div data-cf-asciinema-player-fallback><strong data-cf-asciinema-player-fallback-title></strong></div>
        </div>
        <script type="module">
          import { initDesignSystem } from "/css.js";
          import { createAsciinemaPlayerController } from "/player.js";
          initDesignSystem().getToastController().toast({ title: "Saved" });
          const data = '{"version": 2, "width": 80, "height": 24}\\n[0.1, "o", "hello"]\\n';
          await createAsciinemaPlayerController(document.querySelector("#player"), { source: { data } }).ready;
        </script>`,
    });
  });
  await page.goto("https://consumer.test/");
  await expect(page.getByText("Saved")).toBeVisible();
  await expect(page.locator("#player")).toHaveAttribute("data-state", "ready");
  await expect(page.locator("#player .ap-player")).toHaveCount(1);
});

test("an unknown version is a 404", async ({ request }) => {
  expect((await request.get("/cdn/css/99.0.0/index.css")).status()).toBe(404);
});
