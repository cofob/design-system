import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, expectAccessible, expectNoOverflow } from "./checks";

checkRoute("/", "Planned maintenance");
checkRoute("/services/chart-downloads/", "Response time now");
checkRoute("/history/", "38 incidents");
checkRoute("/admin/", "New incident");
checkTheme();

const open = (page: Page, path: string) => page.goto(path, { waitUntil: "networkidle" });

async function publishIncident(page: Page, title: string) {
  await open(page, "/admin/");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Effect").selectOption("major");
  await page.getByRole("checkbox", { name: "Sign-in" }).press("Space");
  await page.getByLabel("First message").fill("Nobody can sign in.");
  await page.getByRole("button", { name: "Publish" }).press("Enter");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows all data", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("1 of 11 services has a problem")).toBeVisible();
    await expect(page.getByRole("button", { name: "Refresh" })).toBeHidden();
    await page.getByRole("link", { name: "Chart downloads" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chart downloads");
    await expect(page.getByRole("img", { name: /^Response time: \d+ ms on average/ })).toBeVisible();
    await page.goto("/history/");
    await expect(page.locator("details")).toHaveCount(38);
    await page.getByText("Search returned no results").first().click();
    await expect(page.getByText("Each search returns an empty list.").first()).toBeVisible();
  });
});

test.describe("in another time zone", () => {
  test.use({ timezoneId: "Asia/Tokyo" });

  test("shows the time of the visitor", async ({ page }) => {
    await open(page, "/");
    await expect(page.locator(".cf-timeline time").first()).toContainText("GMT+9");
  });
});

test("filters the history, and the address keeps the filter", async ({ page }) => {
  await open(page, "/history/");
  await page.getByRole("link", { name: "Page 2" }).press("Enter");
  await expect(page).toHaveURL(/\?page=2$/);
  const search = page.getByLabel("Search");
  await search.fill("passkeys");
  await expect(page).toHaveURL(/\?q=passkeys$/);
  await expect(page.locator("details")).toHaveCount(3);
  await expect(page.locator("summary mark").first()).toHaveText("passkeys");
  await page.reload();
  await expect(search).toHaveValue("passkeys");
  await expect(page.locator("details")).toHaveCount(3);
  await search.fill("volcano");
  await expect(page.getByText("No incidents found")).toBeVisible();
  await search.press("Escape");
  await expect(page.getByText("38 incidents")).toBeVisible();
  await page.getByLabel("Month").selectOption({ index: 1 });
  await expect(page).toHaveURL(/\?month=\d{4}-\d\d$/);
});

test("opens a linked incident", async ({ page }) => {
  await open(page, "/");
  const link = page.getByRole("link", { name: "Webhooks were not sent" });
  const id = new URL((await link.getAttribute("href"))!, page.url()).hash.slice(1);
  await link.click();
  await expect(page.locator(`[id="${id}"]`)).toHaveAttribute("open", "");
});

test("reads the days of a service with the keyboard", async ({ page }) => {
  await open(page, "/services/chart-downloads/");
  const days = page.getByRole("slider", { name: /Time without an outage/ });
  await days.press("End");
  await expect(days).toHaveAttribute("aria-valuetext", /Slow or incomplete/);
  // After midnight, the incident is also on the day before.
  const last = (await days.getAttribute("aria-valuetext"))!;
  await days.press("ArrowLeft");
  await expect(days).not.toHaveAttribute("aria-valuetext", last);
  await expect(days).toHaveValue("88");
});

test("reads the response times and keeps the position after new data", async ({ page }) => {
  await open(page, "/services/chart-downloads/");
  const chart = page.getByRole("slider", { name: "Response time, 48 hours" });
  await chart.press("Home");
  await expect(chart).toHaveValue("0");
  await expect(chart).toHaveAttribute("aria-valuetext", /\d+ ms/);
  await page.route("**/status.json", async (route) => {
    const response = await route.fetch();
    const status = await response.json();
    for (const group of status.groups) for (const service of group.services) service.responseTimes[0] = 987;
    await route.fulfill({ json: status });
  });
  const answered = page.waitForResponse("**/status.json");
  await page.evaluate(() => document.querySelector<HTMLButtonElement>("#refresh")!.click());
  await answered;
  await expect(chart).toHaveAttribute("aria-valuetext", /987 ms/);
  await expect(chart).toBeFocused();
  await expect(chart).toHaveValue("0");
});

test("subscribes by email", async ({ page }) => {
  await open(page, "/");
  const trigger = page.getByRole("button", { name: "Subscribe" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Subscribe" });
  const email = dialog.getByRole("textbox", { name: "Email" });
  await email.fill("ada");
  await email.press("Enter");
  await expect(email).toHaveAccessibleDescription(/Enter an email address/);
  await expect(email).toBeFocused();
  await expect(dialog.getByText("Select at least one service.")).toBeVisible();
  await expectAccessible(page);
  await email.fill("ada@example.com");
  await dialog.getByRole("checkbox", { name: "Tide API" }).check();
  await email.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Messages go to ada@example.com.")).toBeVisible();
  await expect(trigger).toBeFocused();
});

test("tests a webhook on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await open(page, "/");
  await page.getByRole("button", { name: "Subscribe" }).click();
  const dialog = page.getByRole("dialog", { name: "Subscribe" });
  await dialog.getByRole("radio", { name: "Webhook" }).check();
  await dialog.getByLabel("Address").fill("https://example.com/hooks/status");
  await dialog.getByRole("button", { name: "Send a test" }).click();
  await expect(dialog.getByText("POST /hooks/status HTTP/1.1")).toBeVisible();
  await dialog.getByRole("tab", { name: "Request" }).press("ArrowRight");
  await expect(dialog.getByText("HTTP/1.1 200 OK")).toBeVisible();
  await expectNoOverflow(page);
  await expectAccessible(page);
});

test("publishes, updates, resolves, and deletes an incident", async ({ page, context }) => {
  const visitor = await context.newPage();
  await open(visitor, "/");
  await publishIncident(page, "Sign-in is down");
  await expect(visitor.getByRole("heading", { name: "Sign-in is down" })).toBeVisible();
  await expect(visitor.getByText("2 of 11 services have a problem")).toBeVisible();

  await page.getByLabel("State").selectOption("resolved");
  await page.getByLabel("Message", { exact: true }).fill("Sign-in works again.");
  await page.getByRole("button", { name: "Add update" }).press("Enter");
  await expect(page.getByText("Incident resolved")).toBeVisible();
  await expect(visitor.getByText("1 of 11 services has a problem")).toBeVisible();

  await page.getByRole("button", { name: "Delete incident" }).press("Enter");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).press("Enter");
  await expect(page.getByText("A new incident is also on the start page.")).toBeVisible();
});

test("keeps an unfinished update while the page changes", async ({ page }) => {
  await page.clock.install();
  await publishIncident(page, "Sign-in is slow");
  const state = page.getByLabel("State");
  const message = page.getByLabel("Message", { exact: true });
  await state.selectOption("monitoring");
  await message.fill("The fix is on all servers.");
  await page.clock.fastForward("03:00");
  await expect(page.getByText(/started 3 minutes ago/)).toBeVisible();
  await expect(state).toHaveValue("monitoring");
  await expect(message).toHaveValue("The fix is on all servers.");
  await expect(message).toBeFocused();

  await page.getByRole("button", { name: "Add update" }).press("Enter");
  await expect(page.getByText("Update added")).toBeVisible();
  await expect(message).toHaveValue("");
});

test("escapes the text of an incident", async ({ page }) => {
  await publishIncident(page, "<img src=x> & more");
  await expect(page.locator("main img")).toHaveCount(0);
});

test("shows that the data is old", async ({ page }) => {
  await open(page, "/admin/");
  await page.getByRole("switch", { name: "Monitor runs" }).press("Space");
  await expect(page.getByText(/^The data is old\./)).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(/^The data is old\./)).toBeVisible();
  await expectAccessible(page);
});

test("pauses, continues, and reports a lost connection", async ({ page }) => {
  await open(page, "/");
  let requests = 0;
  await page.route("**/status.json", (route) => {
    requests += 1;
    return route.abort();
  });
  await page.getByRole("button", { name: "Pause" }).press("Enter");
  await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
  expect(requests).toBe(0);
  await page.getByRole("button", { name: "Continue" }).press("Enter");
  await expect(page.getByText(/^No connection to the monitor\./)).toBeVisible();
  await page.unroute("**/status.json");
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText(/^No connection to the monitor\./)).toBeHidden();
});

test("answers an invalid address and continues", async ({ request }) => {
  expect((await request.get("/%")).status()).toBe(400);
  expect((await request.get("/")).status()).toBe(200);
});

test("has a feed with the incidents", async ({ request }) => {
  const response = await request.get("/feed.xml");
  expect(response.headers()["content-type"]).toContain("xml");
  const feed = await response.text();
  expect(feed).toMatch(/^<\?xml/);
  expect(feed.match(/<item>/g)).toHaveLength(20);
});
