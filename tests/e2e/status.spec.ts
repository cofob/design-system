import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["Native", "React", "Svelte"] as const;
type Framework = (typeof frameworks)[number];

async function openPanel(page: Page, slug: string, framework: Framework): Promise<Locator> {
  await page.goto(`/previews/${slug}/`);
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

for (const slug of [
  "status-indicator",
  "uptime-bar",
  "meter",
  "sparkline",
  "format-number",
  "format-bytes",
  "relative-time",
]) {
  test(`${slug} has the same accessible content in each adapter`, async ({ page }) => {
    const read = async (framework: Framework) => {
      const panel = await openPanel(page, slug, framework);
      if (slug === "relative-time") await expect(panel.locator("time")).toHaveText(/years ago/);
      return panel.locator(".astro-demo").ariaSnapshot();
    };
    const native = await read("Native");
    expect(await read("React")).toBe(native);
    expect(await read("Svelte")).toBe(native);
  });
}

for (const framework of frameworks) {
  test(`${framework} UptimeBar shows periods with the keyboard`, async ({ page }) => {
    const panel = await openPanel(page, "uptime-bar", framework);
    const slider = panel.getByRole("slider", { name: "API" });
    const detail = panel.locator(".cf-uptime-bar__detail");
    await expect(slider).toHaveAccessibleDescription("Operational: 5, Degraded: 1, Down: 1");
    await slider.focus();
    await expect(detail).toHaveText("Sunday: Operational");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(detail).toHaveText("Friday: Down");
    await expect(slider).toHaveAttribute("aria-valuetext", "Friday: Down");
    await expect(panel.locator(".cf-uptime-bar__summary")).toBeHidden();
    await page.keyboard.press("Home");
    await expect(detail).toHaveText("Monday: Operational");
    await slider.blur();
    await expect(detail).toBeEmpty();
    await expect(panel.locator(".cf-uptime-bar__summary")).toBeVisible();
  });

  test(`${framework} UptimeBar shows the period under the pointer`, async ({ page, isMobile }) => {
    const panel = await openPanel(page, "uptime-bar", framework);
    const slider = panel.getByRole("slider", { name: "API" });
    const detail = panel.locator(".cf-uptime-bar__detail");
    await slider.scrollIntoViewIfNeeded();
    const track = (await slider.boundingBox())!;
    const periods = panel.locator(".cf-uptime-bar__period");
    // Near the start edge of each period, where the native thumb and the period differ the most.
    for (const [index, text] of [
      [2, "Wednesday: Degraded"],
      [4, "Friday: Down"],
      [0, "Monday: Operational"],
    ] as const) {
      const box = (await periods.nth(index).boundingBox())!;
      const x = box.x + 3;
      const y = track.y + track.height / 2;
      if (isMobile) await page.touchscreen.tap(x, y);
      else await page.mouse.move(x, y);
      await expect(detail).toHaveText(text);
      if (!isMobile) await page.mouse.click(x, y);
      await expect(slider).toHaveValue(String(index));
      await expect(slider).toBeFocused();
    }
  });
}

test("UptimeBar shows 90 periods at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/components/uptime-bar/");
  const periods = page
    .locator(".cf-uptime-bar", { hasText: "Website" })
    .locator("visible=true")
    .first()
    .locator(".cf-uptime-bar__period");
  await expect(periods).toHaveCount(90);
  const widths = await periods.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().width),
  );
  expect(Math.min(...widths)).toBeGreaterThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("StatusIndicator does not pulse with reduced motion", async ({ page }) => {
  await page.goto("/components/status-indicator/");
  const animation = () =>
    page
      .locator(".cf-status-indicator[data-animated]")
      .first()
      .evaluate((element) => getComputedStyle(element, "::after").animationName);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await animation()).toBe("cf-status-pulse");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await animation()).toBe("none");
});

for (const theme of ["light", "dark"] as const) {
  test(`status colors have a contrast of 3:1 in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/components/status-indicator/");
    const ratios = await page.evaluate(() => {
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
      const luminance = (token: string) => {
        context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(token);
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue] = Array.from(context.getImageData(0, 0, 1, 1).data, (channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
      };
      const contrast = (left: number, right: number) =>
        (Math.max(left, right) + 0.05) / (Math.min(left, right) + 0.05);
      const colors = ["text-subtle", "accent", "info", "success", "warning", "danger"];
      const surfaces = ["canvas", "surface", "surface-raised", "surface-muted"];
      // The empty part of the Meter is the background of its value.
      const pairs = colors.flatMap((color) => surfaces.map((surface) => [color, surface]));
      pairs.push(...colors.slice(1).map((color) => [color, "border"]));
      return pairs.map(([color, surface]) => ({
        pair: `${color} on ${surface}`,
        ratio: contrast(luminance(`--cf-color-${color}`), luminance(`--cf-color-${surface}`)),
      }));
    });
    expect(ratios.filter(({ ratio }) => ratio < 3)).toEqual([]);
  });
}
