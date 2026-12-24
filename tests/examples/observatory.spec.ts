import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, collectErrors, expectAccessible, expectNoOverflow } from "./checks";

checkRoute("/", "Visible objects");
checkRoute("/visit/", "Instruments");
checkRoute("/past-nights/", "Reports");
checkTheme();

/** Wednesday 23 December 2026, 20:00 at the observatory. */
const now = new Date("2026-12-23T20:00:00Z");

async function open(page: Page, path = "/") {
  await page.clock.setFixedTime(now);
  await page.goto(path, { waitUntil: "networkidle" });
}

const getMap = (page: Page) => page.getByRole("img", { name: /^Map of the sky/ });

test("contains the text before the scripts run", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Stang Fell Observatory" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Book a night" })).toBeVisible();
  await page.goto("/visit/");
  await expect(page.getByText("No white light")).toBeVisible();
  await context.close();
});

test("finds an object with the keyboard", async ({ page }) => {
  await open(page);
  const search = page.getByRole("combobox", { name: "Find an object" });
  await search.fill("jup");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("region", { name: "Jupiter" });
  await expect(panel.getByText("Below the horizon, northeast")).toBeVisible();

  // The Moon is almost full and high in the southeast.
  await search.fill("moon");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Moon" }).getByText("Full moon, 100% lit")).toBeVisible();
  await expectAccessible(page);
});

test("selects an object with a click on the map", async ({ page }) => {
  await open(page);
  const show = page.getByRole("button", { name: "Show Saturn on the map" });
  await show.click();
  await page.getByRole("region", { name: "Saturn" }).getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(1200);
  const box = (await getMap(page).boundingBox())!;
  // After "Show" the object is on the middle line of the map.
  for (let y = 0.2; y < 0.8 && !(await page.getByRole("region", { name: "Saturn" }).isVisible()); y += 0.04)
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * y);
  await expect(page.getByRole("region", { name: "Saturn" })).toBeVisible();
});

test("moves the time and shows it as text", async ({ page }) => {
  await open(page);
  await expect(getMap(page)).toHaveAccessibleName(/on Wednesday 23 December at 20:00$/);
  const slider = page.getByRole("slider", { name: "Time from noon to noon" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(getMap(page)).toHaveAccessibleName(/at 20:05$/);
  await page.getByText("The sky as text").click();
  await expect(page.getByRole("rowheader", { name: "Sirius" })).toBeHidden();
  await slider.fill("660");
  await expect(getMap(page)).toHaveAccessibleName(/at 23:00$/);
  await expect(page.getByRole("rowheader", { name: "Sirius" })).toBeVisible();

  await page.getByRole("button", { name: "Set time" }).click();
  await page.getByLabel("Night of").fill("2026-08-12");
  await expect(page.getByText("Night of Wednesday 12 August.", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(getMap(page)).not.toHaveAccessibleName(/at 23:00$/);
  await page.getByRole("button", { name: "Stop" }).click();
});

test("sets the time with the chart", async ({ page }) => {
  await open(page);
  const chart = page.getByRole("slider", { name: "Height above the horizon" });
  await expect(chart).toHaveAttribute("aria-valuetext", /20:00: .*Saturn \d+°/);
  await chart.focus();
  await page.keyboard.press("ArrowRight");
  await expect(getMap(page)).toHaveAccessibleName(/at 20:01$/);

  // A press moves the time. The pointer alone does not.
  const box = (await page.locator(".altitude .cf-line-chart__plot").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
  await expect(getMap(page)).toHaveAccessibleName(/at 20:01$/);
  await page.mouse.down();
  await page.mouse.up();
  await expect(getMap(page)).toHaveAccessibleName(/Wednesday 23 December at 0[2-4]:\d\d$/);

  // Only the selected object has a value.
  await page.getByRole("button", { name: "Show Jupiter on the map" }).click();
  await expect(chart).toHaveAttribute("aria-valuetext", /: Jupiter \d+°$/);
});

test("prints without the controls of the map", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Play" })).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Find an object" })).toBeHidden();
  await expect(page.getByRole("table", { name: "Objects of the night" })).toBeVisible();
});

test("sorts and filters the visible objects", async ({ page }) => {
  await open(page);
  const table = page.getByRole("table", { name: "Objects of the night" });
  await page.getByRole("radio", { name: "Solar system" }).check();
  await expect(table.getByRole("row")).toHaveCount(6);
  await table.getByRole("button", { name: "Height" }).click();
  await table.getByRole("button", { name: "Height" }).click();
  await expect(table.getByRole("rowheader").first()).toHaveText("Moon");
});

test("books a night and cancels it", async ({ page, context }) => {
  const errors = collectErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Next month" }).click();
  await page.getByRole("button", { name: /^Friday, 15 January 2027 \d+ free places, / }).press("Enter");
  await expect(page.getByRole("heading", { name: "Friday 15 January" })).toBeVisible();
  const meter = page.getByText(/of 24 places free/).first();
  const free = Number.parseInt((await meter.textContent())!, 10);
  await page.getByRole("button", { name: /^Book Friday 15 January, 19:00/ }).click();

  const dialog = page.getByRole("dialog", { name: "Book a night" });
  const book = dialog.getByRole("button", { name: "Book", exact: true });
  await book.click();
  await expect(dialog.getByText("Enter your name.").first()).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole("textbox", { name: "Name" }).fill("Mira Holm");
  await dialog.getByRole("textbox", { name: "Email" }).fill("mira@example.com");
  await dialog.getByRole("button", { name: "Increase" }).click();
  await context.setOffline(true);
  await book.click();
  await expect(dialog.getByText("The booking was not sent")).toBeVisible();
  await context.setOffline(false);
  await book.click();
  await expect(dialog).toBeHidden();
  await expect(meter).toHaveText(`${free - 3} of 24 places free`);

  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Cancel booking SF-/ }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel the booking" }).click();
  await expect(page.getByRole("heading", { name: "Your bookings" })).toBeHidden();
  expect(errors).toEqual([]);
});

test("loads the forecast again after an error", async ({ page }) => {
  const setOnline = (value: boolean) =>
    Object.defineProperty(navigator, "onLine", { value, configurable: true });
  await page.addInitScript(setOnline, false);
  await open(page);
  await expect(page.getByText("The forecast did not load")).toBeVisible();
  await page.evaluate(setOnline, true);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText(/% clouds/)).toBeVisible();
});

test("changes the view through the eyepiece", async ({ page }) => {
  await open(page, "/visit/");
  await page.getByLabel("Object").selectOption("m31");
  await page.getByRole("radio", { name: "8 mm" }).check();
  await expect(
    page.getByRole("img", { name: /^Andromeda Galaxy, M31 in the .*, 203 times larger$/ }),
  ).toBeVisible();
  await expect(page.getByText("The picture is too dark for this object.", { exact: false })).toBeVisible();
});

test("works on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page);
  await page.getByRole("combobox", { name: "Find an object" }).fill("Saturn");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Saturn" })).toBeInViewport();
  await page.getByText("Red light").click();
  await expectAccessible(page);
  await expectNoOverflow(page);
});
