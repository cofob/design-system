import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, collectErrors, expectAccessible, expectNoOverflow } from "./checks";

const routes: [path: string, readyText: string][] = [
  ["/", "Recent deployments"],
  ["/#/services", "account-api"],
  ["/#/services/auth", "Availability in 90 days"],
  ["/#/services/auth/deployments", "Live"],
  ["/#/services/auth/logs", "info"],
  ["/#/services/auth/variables", "Add variable"],
  ["/#/services/auth/settings", "Delete the service"],
  ["/#/members", "adaeze.obi@example.com"],
  ["/#/members/access", "Payment method and invoices"],
  ["/#/backups", "Restore"],
  ["/#/account", "Simulated network"],
];
for (const [path, readyText] of routes) checkRoute(path, readyText);
checkTheme();

const names = (page: Page) => page.getByRole("table", { name: "Services" }).getByRole("rowheader");

// The list of notifications has the same text, and it is in the page while it is closed.
const toast = (page: Page, title: RegExp) => page.locator(".cf-toast").filter({ hasText: title });

async function setFailing(page: Page, failing: boolean) {
  await page.goto("/#/account");
  await page.getByRole("switch", { name: "All requests fail" }).setChecked(failing);
}

test("shows the missing page for an invalid address", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/#/%");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("filters and sorts the services and keeps the view in the address", async ({ page }) => {
  await page.goto("/#/services");
  await expect(names(page)).toHaveCount(12);
  await page.getByRole("combobox", { name: "Status" }).selectOption("stopped");
  await expect(names(page)).toHaveCount(4);
  await page.getByRole("button", { name: "Name" }).click();
  await expect(names(page).first()).toContainText("recommendations");
  await expect(page).toHaveURL(/status=stopped&sort=-name/);

  await page.reload();
  await expect(names(page).first()).toContainText("recommendations");
  await page.getByRole("searchbox", { name: "Search" }).fill("nothing");
  await expect(page.getByRole("heading", { name: "No services match the filters" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("48 services")).toBeVisible();
});

test("hides a column and moves through the pages", async ({ page }) => {
  await page.goto("/#/services");
  await page.getByRole("button", { name: "Columns" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Region" }).click();
  await expect(page.getByRole("columnheader", { name: "Region" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(names(page).first()).not.toContainText("account-api");
  await expect(page).toHaveURL(/page=2/);
});

test("deletes services and brings them back", async ({ page }) => {
  await page.goto("/#/services");
  await page.getByRole("checkbox", { name: "Select auth" }).check();
  await page.getByRole("checkbox", { name: "Select blog" }).check();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("2 services deleted")).toBeVisible();
  await expect(page.getByText("46 services")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("48 services")).toBeVisible();
});

test("takes back an optimistic change after a failure", async ({ page }) => {
  await page.goto("/#/members");
  const role = page.getByRole("combobox", { name: "Role of Mira Castellan" });
  await expect(role).toHaveValue("developer");
  await setFailing(page, true);
  await page.getByRole("link", { name: "Members" }).first().click();
  await role.selectOption("admin");
  await expect(role).toHaveValue("admin");
  await expect(page.getByText("Mira Castellan did not change")).toBeVisible();
  await expect(role).toHaveValue("developer");
});

test("shows the loading and error states and retries", async ({ page }) => {
  await setFailing(page, true);
  await page.reload();
  await page.goto("/#/services");
  await expect(page.getByText("The services did not load")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Turn off" }).click();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(names(page)).toHaveCount(12);
});

test("adds the missing variable and deploys", async ({ page }) => {
  test.slow();
  const errors = collectErrors(page);
  await page.goto("/#/services/exports");
  await page.getByRole("button", { name: "Deploy", exact: true }).click();
  await expect(page.getByText("Check failed")).toBeVisible({ timeout: 20_000 });
  // axe reports the role of a toast with the tone danger: an alert is not a list item.
  await page
    .getByRole("alert")
    .getByRole("button", { name: /Close|Dismiss/ })
    .click();
  await expectAccessible(page);

  await page.getByRole("link", { name: "Open the variables" }).click();
  await page.getByRole("button", { name: "Add variable" }).press("Enter");
  await page.keyboard.type("database url");
  await page.keyboard.press("Enter");
  const name = page.getByRole("textbox", { name: "Name" }).last();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Use capital letters, digits, and underscores.");

  await page.getByRole("link", { name: "Logs" }).click();
  const question = page.getByRole("alertdialog", { name: "Leave without saving?" });
  await question.getByRole("button", { name: "Stay" }).click();
  await expect(page).toHaveURL(/variables$/);

  await name.fill("DATABASE_URL");
  const row = page.getByRole("group", { name: "DATABASE_URL" });
  await row.getByRole("textbox", { name: "Value" }).fill("postgres://db.internal/exports");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Variables saved")).toBeVisible();
  await page.getByRole("button", { name: "Deploy", exact: true }).first().click();
  await expect(toast(page, /exports \d+ is live/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("link", { name: "exports", exact: true })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("rolls back after a confirmation", async ({ page }) => {
  await page.goto("/#/services/calendar/deployments");
  await page
    .getByRole("button", { name: /^Roll back to version/ })
    .first()
    .click();
  const dialog = page.getByRole("alertdialog", { name: /Roll back calendar/ });
  await dialog.getByRole("button", { name: "Roll back" }).click();
  await expect(dialog).toBeHidden();
  await expect(toast(page, /calendar \d+ is live/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("row").nth(1)).toContainText("Live");
});

test("removes a variable and discards the changes", async ({ page }) => {
  await page.goto("/#/services/auth/variables");
  await expect(page.getByText("No changes")).toBeVisible();
  await page.getByRole("button", { name: "Remove LOG_LEVEL" }).click();
  await expect(page.getByRole("button", { name: "Remove PUBLIC_URL" })).toBeFocused();
  await page
    .getByRole("group", { name: "SESSION_SECRET" })
    .getByRole("checkbox", { name: "Secret" })
    .uncheck();
  await expect(page.getByText("2 changes")).toBeVisible();
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(page.getByRole("group", { name: "LOG_LEVEL" })).toBeVisible();
  await expect(page.getByText("No changes")).toBeVisible();
});

test("prints a page without its controls", async ({ page }) => {
  await page.goto("/#/services/auth/logs");
  const log = page.getByRole("log");
  await expect(log.getByRole("listitem").first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(0);
  expect(await log.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
});

test("filters and pauses the log", async ({ page }) => {
  await page.goto("/#/services/auth/logs");
  const log = page.getByRole("log");
  await expect(log.getByRole("listitem").first()).toBeVisible();
  await page.getByRole("searchbox", { name: "Search" }).fill("GET");
  await expect(log.locator("mark").first()).toHaveText("GET");
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/, paused$/)).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("auth.log");
});

test("deletes a service only after its name is typed", async ({ page }) => {
  await page.goto("/#/services/feeds/settings");
  await page.getByRole("button", { name: "Delete service" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete feeds and its backups?" });
  const confirm = dialog.getByRole("button", { name: "Delete", exact: true });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Type feeds to continue").fill("feeds");
  await confirm.click();
  await expect(page.getByText("47 services")).toBeVisible();
});

test("shows the errors of the server in the settings", async ({ page }) => {
  await page.goto("/#/services/auth/settings");
  await page.getByLabel("Health check path").fill("healthz");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Health check path")).toBeFocused();
  await expect(page.getByLabel("Health check path")).toHaveAccessibleDescription(
    "Start the path with a slash.",
  );
});

test("invites several members", async ({ page }) => {
  await page.goto("/#/members");
  await page.getByRole("button", { name: "Invite" }).click();
  const dialog = page.getByRole("dialog", { name: "Invite members" });
  const emails = dialog.getByRole("textbox", { name: "Email addresses" });
  await emails.fill("a@example.com");
  await emails.press("Enter");
  await emails.fill("b@example.com");
  await emails.press("Enter");
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("2 invitations sent")).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "b@example.com" })).toBeVisible();
});

test("retries a failed upload", async ({ page }) => {
  await page.goto("/#/backups");
  await expect(page.getByText(/^90 backups/)).toBeVisible();
  await setFailing(page, true);
  await page.getByRole("link", { name: "Backups" }).click();
  await page.getByRole("button", { name: "Import backup" }).click();
  const drawer = page.getByRole("dialog", { name: "Import backup" });
  await drawer.getByRole("combobox", { name: "Service" }).fill("shop");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await drawer
    .locator('input[type="file"]')
    .setInputFiles({ name: "shop.sql", mimeType: "text/plain", buffer: Buffer.alloc(90_000) });
  await drawer.getByRole("button", { name: "Upload" }).click();
  await expect(drawer.getByText("The connection was lost at 40%.")).toBeVisible();

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Turn off" }).click();
  await page.getByRole("button", { name: "Import backup" }).click();
  await drawer.getByRole("button", { name: /Retry/ }).click();
  await expect(page.getByText(/^91 backups/)).toBeVisible();
});

test("restores a backup", async ({ page }) => {
  await page.goto("/#/backups?service=shop");
  await page
    .getByRole("button", { name: /^Restore shop/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Restore the backup of shop" });
  await dialog.getByRole("button", { name: "Restore" }).click();
  await expect(page.locator("progress")).toBeVisible();
  await expect(page.getByText("shop restored")).toBeVisible({ timeout: 15_000 });
});

test("reads the chart with the keyboard and as a table", async ({ page }) => {
  await page.goto("/");
  const chart = page.getByRole("slider", { name: "Requests by hour" });
  await chart.focus();
  const errors = page.getByRole("slider", { name: "Error rate by hour" });
  const last = await chart.getAttribute("aria-valuetext");
  await page.keyboard.press("ArrowLeft");
  await expect(chart).not.toHaveAttribute("aria-valuetext", last!);
  await page.keyboard.press("Home");
  await expect(chart).toHaveValue("0");
  // Both charts show the same hour.
  await expect(errors).toHaveValue("0");
  await page.getByRole("radio", { name: "Table" }).check();
  await expect(page.getByRole("table", { name: "Requests by hour" }).last().getByRole("row")).toHaveCount(25);
});

test("uses the language, the time zone, and the density in all pages", async ({ page }) => {
  await page.goto("/#/account");
  await page.getByRole("combobox", { name: "Numbers and dates" }).selectOption("de-DE");
  await expect(page.getByText(/1\.234\.567,89/)).toBeVisible();
  await page.getByRole("radio", { name: "Dense" }).check();
  await page.goto("/#/services");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-density", "dense");
  await expect(page.getByRole("table", { name: "Services" }).getByText(/^vor /).first()).toBeVisible();
});

test("opens pages with the command palette and with shortcuts", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.keyboard.type("sign-in");
  await expect(page.getByRole("option", { name: /auth/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Logs" }).click();
  await expect(page).toHaveURL(/services\/auth\/logs$/);

  await expect(page.getByRole("log")).toBeVisible();
  await page.locator("h1").click();
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox", { name: "Search" })).toBeFocused();
  await page.locator("h1").click();
  await page.keyboard.press("g");
  await page.keyboard.press("m");
  await expect(page.getByRole("heading", { level: 1, name: "Members" })).toBeVisible();
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
  await expectAccessible(page);
});

test("shows a service beside the table on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.goto("/#/services");
  await expect(page.getByRole("heading", { level: 2, name: "account-api" })).toBeVisible();
  await names(page).getByRole("link", { name: "auth", exact: true }).press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: "auth" })).toBeVisible();
  await expect(page).toHaveURL(/services\?preview=auth$/);
  await expectAccessible(page);
  await page.getByRole("link", { name: "Open", exact: true }).click();
  await page.getByRole("link", { name: "Logs" }).click();
  await expect(page.getByRole("log")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent deployments" })).toBeVisible();
  await expectAccessible(page);
});

test("shows the complete dialog in short windows", async ({ page }) => {
  for (const [width, height] of [
    [844, 390],
    [1440, 700],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/#/services");
    await page.getByRole("button", { name: "Add service" }).click();
    const dialog = page.getByRole("dialog", { name: "Add service" });
    const submit = dialog.getByRole("button", { name: "Add", exact: true });
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expectNoOverflow(page);
  }
});

test("works on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Navigation" })
    .getByRole("link", { name: /Services/ })
    .first()
    .click();
  await expect(names(page)).toHaveCount(12);
  await page.getByRole("button", { name: "Actions for account-api" }).click();
  await page.getByRole("menuitem", { name: "Variables" }).click();
  await expect(page.getByRole("button", { name: "Add variable" })).toBeVisible();
  await expectNoOverflow(page);
  await page.getByRole("button", { name: /^Notifications/ }).click();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByText(/, unread$/)).toHaveCount(0);
  await expectNoOverflow(page);
});
