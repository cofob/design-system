import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, collectErrors, expectNoOverflow } from "./checks";

// The default software renderer of a headless browser writes a warning each time it shows a WebGL canvas.
test.use({ launchOptions: { args: ["--use-angle=swiftshader"] } });

checkRoute("/", "Repair and spare parts");
checkTheme();

/** The picture is ready when the drawing below it is hidden. */
async function openStage(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator(".stage")).toHaveAttribute("data-state", "ready", { timeout: 20_000 });
}

function countChangedPixels(page: Page, before: Buffer) {
  return async () => {
    const after = await page.locator(".stage__canvas").screenshot();
    return Buffer.compare(before, after) !== 0;
  };
}

test("contains the page before the scripts run", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Skerry" })).toBeVisible();
  await expect(page.locator(".stage__plan")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Repair and spare parts" })).toBeAttached();
  await context.close();
});

test("presses the keys and turns the keyboard", async ({ page }) => {
  await openStage(page);
  const canvas = page.locator(".stage__canvas");
  await page.waitForTimeout(500);
  const idle = await canvas.screenshot();
  await page.keyboard.down("f");
  await expect.poll(countChangedPixels(page, idle)).toBe(true);
  await page.keyboard.up("f");
  await expect.poll(countChangedPixels(page, idle)).toBe(false);

  await page.getByRole("button", { name: "Turn left" }).press("Enter");
  await expect.poll(countChangedPixels(page, idle)).toBe(true);
  await page.getByRole("button", { name: "Reset view" }).press("Enter");
  await page.getByRole("button", { name: "Reset view" }).blur();
  await expect.poll(countChangedPixels(page, idle)).toBe(false);
});

test("shows the drawing without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.getByText("This browser has no WebGL 2", { exact: false })).toBeVisible();
  await expect(page.locator(".stage__plan")).toBeVisible();
  await expect(page.locator("#pictures")).toHaveCount(1);
});

test("changes the price, the address, and the text with the configuration", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const configurator = page.getByRole("region", { name: "Configure" });
  await expect(configurator.getByText("€360").first()).toBeVisible();

  // Keyboard: from 42 to 56 keys.
  await configurator.getByRole("radio", { name: "42 keys" }).focus();
  await page.keyboard.press("ArrowRight");
  await configurator.getByText("Wood", { exact: true }).click();
  await configurator.getByLabel("Text on the left plate").fill("Mira 7");
  // 129 + 38, 118, 54, 56 × 0.45, 32, 18, 15
  await expect(configurator.getByText("€429").first()).toBeVisible();
  await expect(page).toHaveURL(/layout=56.*material=wood.*engraving=Mira\+7/);
  await expect(page.getByRole("group", { name: "toml code" }).or(page.locator("pre").first())).toContainText(
    'model = "skerry-56"',
  );

  await page.reload();
  await expect(configurator.getByRole("radio", { name: "56 keys" })).toBeChecked();
  await expect(configurator.getByLabel("Text on the left plate")).toHaveValue("Mira 7");

  await configurator.getByRole("button", { name: "Reset" }).click();
  await expect(configurator.getByRole("radio", { name: "42 keys" })).toBeChecked();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(configurator.getByRole("radio", { name: "56 keys" })).toBeChecked();
});

test("sorts the switches and selects one", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const table = page.getByRole("table", { name: "Comparison of the switches" });
  await table.getByRole("button", { name: "Loudness" }).click();
  await expect(table.getByRole("rowheader").first()).toHaveText("Silent 50");
  await table.getByRole("button", { name: "Select Silent 50" }).press("Enter");
  await expect(page.getByRole("combobox", { name: "Switch" })).toHaveValue("silent-50");
  await page.getByRole("slider", { name: "Travel" }).fill("2.5");
  await expect(page.getByText("Pressed", { exact: true })).toBeVisible();
});

test("reads the force at the cursor of the chart", async ({ page }) => {
  await page.goto("/?switch=silent-50", { waitUntil: "networkidle" });
  const section = page.getByRole("region", { name: "Switches" });
  const chart = section.getByRole("slider", { name: "Force of Silent 50" });
  await chart.focus();
  await page.keyboard.press("End");
  // The curve of this switch ends before the other ones.
  await expect(section.getByText("100 gf at 3.6 mm")).toBeVisible();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(section.getByRole("slider", { name: "Travel" })).toHaveValue("0.1");
});

test("prints without the controls of the picture", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("group", { name: "View" })).toBeHidden();
  const picture = (await page.locator(".stage").boundingBox())!;
  const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  expect(title.y).toBeGreaterThanOrEqual(picture.y + picture.height);
});

test("orders a keyboard and a spare part, and cancels the order", async ({ page, context }) => {
  const errors = collectErrors(page);
  await page.goto("/?engraving=Mira", { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox", { name: "Search spare parts" });
  await search.fill("nothing");
  await expect(page.getByRole("heading", { name: "No parts found" })).toBeVisible();
  await search.fill("battery");
  await page.getByRole("button", { name: "Add Battery, 1200 mAh, Wireless" }).click();

  const order = page.getByRole("region", { name: "Order" });
  await expect(order.getByRole("rowheader", { name: /Battery/ })).toBeVisible();
  await order.getByRole("button", { name: "Continue to the address" }).click();
  await order.getByRole("button", { name: "Continue to the review" }).click();
  await expect(order.getByRole("textbox", { name: "Name" })).toBeFocused();
  await order.getByRole("textbox", { name: "Name" }).fill("Mira Holm");
  await order.getByRole("textbox", { name: "Email" }).fill("mira@example.com");
  await order.getByLabel("Country").selectOption("DE");
  await order.getByLabel("Street and number").fill("Hafenweg 3");
  await order.getByLabel("Postal code").fill("5003");
  await order.getByLabel("City").fill("Hamburg");
  await order.getByRole("button", { name: "Continue to the review" }).press("Enter");
  await expect(order.getByText("Enter a postal code of Germany, for example 10115.").first()).toBeVisible();
  await order.getByLabel("Postal code").fill("20457");
  await order.getByRole("button", { name: "Continue to the review" }).click();

  // 375 for the keyboard, 14 for the battery, 14 for the parcel
  await expect(order.getByText("€403")).toBeVisible();
  await order.getByRole("button", { name: "Send the order" }).click();
  await expect(order.getByText("Confirm the text.")).toBeVisible();
  await order.getByText("The text is “Mira”").click();

  await context.setOffline(true);
  await order.getByRole("button", { name: "Send the order" }).click();
  await expect(order.getByText("The order was not sent")).toBeVisible();
  await context.setOffline(false);
  await order.getByRole("button", { name: "Send the order" }).click();
  await expect(page.getByRole("heading", { name: /^Order SK-\d{5}$/ })).toBeFocused();

  await page.reload();
  await page.getByRole("button", { name: "Cancel the order" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel the order" }).click();
  await expect(page.getByRole("heading", { name: "Order", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("shows the summary on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/#configure", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Summary" }).click();
  const drawer = page.getByRole("dialog", { name: "Summary" });
  await expect(drawer.getByText("Total with 25% VAT")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Summary" })).toBeFocused();
  await expectNoOverflow(page);
});

for (const { width, bar } of [
  { width: 390, bar: true },
  { width: 1440, bar: false },
])
  test(`keeps space for the price bar only if it is visible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openStage(page);
    await expect(page.locator(".chapter__bar")).toBeVisible({ visible: bar });
    const space = await page
      .locator(".chapter__panel button")
      .first()
      .evaluate((button) => parseFloat(getComputedStyle(button).scrollMarginBlockEnd));
    if (bar) expect(space).toBeGreaterThan(40);
    else expect(space).toBe(0);
  });
