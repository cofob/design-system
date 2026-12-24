import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, expectAccessible, expectNoOverflow } from "./checks";

checkRoute("/", "mira@example.com");
checkRoute("/profile/", "Identity");
checkRoute("/security/", "Devices");
checkRoute("/security/two-factor/", "Start setup");
checkRoute("/notifications/", "Quiet hours");
checkRoute("/api-keys/", "New key");
checkRoute("/billing/", "Usage");
checkRoute("/billing/plan/", "Price");
checkRoute("/billing/invoices/HM-2026-12/", "Total with VAT");
checkRoute("/data/", "Export");
checkTheme();

const open = (page: Page, path: string) => page.goto(path, { waitUntil: "networkidle" });

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? "with JavaScript" : "without JavaScript", () => {
    test.use({ javaScriptEnabled });

    test("rejects wrong values, keeps them, and saves the profile", async ({ page }) => {
      await open(page, "/profile/");
      const name = page.locator('[name="name"]');
      const address = page.locator('[name="links.0.url"]');
      await name.fill("");
      await page.getByLabel("Bio").fill("Sea charts");
      await address.fill("maps");
      await page.getByRole("button", { name: "Save" }).press("Enter");

      await expect(name).toHaveAccessibleDescription(/Enter your name\./);
      await expect(address).toHaveAccessibleDescription(/https:\/\//);
      await expect(address).toHaveValue("maps");
      await expect(page.getByLabel("Bio")).toHaveValue("Sea charts");
      if (javaScriptEnabled) {
        await expect(name).toBeFocused();
        await expectAccessible(page);
      }

      await name.fill("Mira Berg");
      await address.fill("https://maps.example.com/berg");
      await name.press("Enter");
      await expect(page.getByText("Profile saved.")).toBeVisible();
      await open(page, "/");
      await expect(page.getByText("Mira Berg")).toBeVisible();
    });

    test("adds a link to the profile and removes one", async ({ page }) => {
      await open(page, "/profile/");
      const links = page.getByRole("group", { name: "Links" });
      if (javaScriptEnabled) {
        await links.getByRole("button", { name: "Remove Notes" }).press("Enter");
        await links.getByRole("button", { name: "Add a link" }).press("Enter");
        await page.keyboard.type("Blog");
        await page.keyboard.press("Tab");
        await page.keyboard.type("https://blog.example.com/");
      } else {
        await page.locator('[name="links.1.label"]').fill("");
        await page.locator('[name="links.1.url"]').fill("");
        await page.locator('[name="links.2.label"]').fill("Blog");
        await page.locator('[name="links.2.url"]').fill("https://blog.example.com/");
      }
      await page.getByRole("button", { name: "Save" }).press("Enter");
      await expect(page.getByText("Profile saved.")).toBeVisible();
      await open(page, "/profile/");
      await expect(page.locator('[name="links.0.label"]')).toHaveValue("Harbor maps");
      await expect(page.locator('[name="links.1.label"]')).toHaveValue("Blog");
    });

    test("shows a new API key one time", async ({ page }) => {
      await open(page, "/api-keys/");
      await page.getByRole("button", { name: "Create key" }).click();
      await expect(page.getByLabel("Name")).toHaveAccessibleDescription(/Enter/);
      await page.getByLabel("Name").fill("Tide clock");
      await page.getByRole("checkbox", { name: "Read maps" }).check();
      await page.getByRole("button", { name: "Create key" }).click();
      await expect(page.getByText("Copy the key Tide clock now")).toBeVisible();
      await open(page, "/api-keys/");
      await expect(page.getByRole("rowheader", { name: /Tide clock/ })).toBeVisible();
      await expect(page.getByText("Copy the key Tide clock now")).toBeHidden();
    });

    test("changes the plan and adds the invoice", async ({ page }) => {
      await open(page, "/billing/plan/");
      await page.getByRole("radio", { name: /Business/ }).check();
      if (javaScriptEnabled) await expect(page.getByText("Due today")).toBeVisible();
      await page.getByRole("button", { name: "Change plan" }).click();
      await expect(page).toHaveURL(/\/billing\/$/);
      await expect(page.getByText("Business, 5 seats")).toBeVisible();
      await page.getByRole("table").getByRole("link").first().click();
      await expect(page.getByText(/^Credit for Team/)).toBeVisible();
    });
  });
}

test("changes the password", async ({ page }) => {
  await open(page, "/security/");
  const current = page.locator('[name="currentPassword"]');
  await current.fill("wrong");
  await page.locator('[name="newPassword"]').fill("quiet pier 88 lamps");
  await page.keyboard.press("Enter");
  await expect(current).toHaveAccessibleDescription(/not your current password/);
  await current.fill("lighthouse-otter-41");
  await page.locator('[name="newPassword"]').fill("quiet pier 88 lamps");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Password changed.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Devices" }).getByRole("listitem")).toHaveCount(1);
});

test("signs out one device after a click", async ({ page }) => {
  await open(page, "/security/");
  await page.getByRole("button", { name: "Sign out Safari on iPhone" }).click();
  await expect(page.getByRole("list", { name: "Devices" })).not.toContainText("Safari on iPhone");
});

test("sets up two-factor authentication on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await open(page, "/security/two-factor/");
  await page.getByRole("button", { name: "Start setup" }).click();
  await expect(page.getByRole("img", { name: "QR code for the authenticator app" })).toBeVisible();
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.getByRole("link", { name: "Next: enter a code" }).click();
  const code = page.getByLabel("Code from the app");
  await code.fill("000000");
  await code.press("Enter");
  await expect(code).toHaveAccessibleDescription(/not correct/);
  await page.getByText("I have no app at hand").click();
  await code.fill((await page.locator("details code").textContent()) ?? "");
  await code.press("Enter");
  await expect(page.getByText("Save these codes now")).toBeVisible();
  await expectNoOverflow(page);
  await expectAccessible(page);
  await page.getByRole("link", { name: "I saved the codes" }).click();
  await expect(page.getByRole("link", { name: "Manage two-factor authentication" })).toBeVisible();
});

test("asks before it discards changes", async ({ page }) => {
  await open(page, "/notifications/");
  await page.getByRole("checkbox", { name: "Comments by email" }).press("Space");
  const billing = page.getByRole("link", { name: "Billing" });
  await billing.press("Enter");
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("button", { name: "Keep editing" }).press("Enter");
  await expect(page).toHaveURL(/\/notifications\/$/);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Notifications saved.")).toBeVisible();
  await billing.press("Enter");
  await expect(page).toHaveURL(/\/billing\/$/);
});

test("revokes a key after a confirmation", async ({ page }) => {
  await open(page, "/api-keys/");
  await page.getByRole("button", { name: "Revoke Old website" }).press("Enter");
  await page.getByRole("alertdialog").getByRole("button", { name: "Revoke" }).press("Enter");
  await expect(page.getByRole("rowheader", { name: /Old website/ })).toBeHidden();
});

test("shows other pages of the invoices", async ({ page }) => {
  await open(page, "/billing/");
  await page.getByRole("link", { name: "Page 2" }).click();
  await expect(page.getByRole("link", { name: "HM-2026-06" })).toBeVisible();
  await open(page, "/billing/?page=5");
  await expect(page.getByRole("link", { name: "HM-2024-12" })).toBeVisible();
});

test("exports the data", async ({ page }) => {
  await open(page, "/data/");
  await page.getByRole("button", { name: "Start export" }).click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  const link = page.getByRole("link", { name: "Download the file" });
  await expect(link).toBeVisible({ timeout: 20_000 });
  const download = page.waitForEvent("download");
  await link.click();
  expect((await download).suggestedFilename()).toMatch(/^account-.*\.json$/);
});

test("deletes the account after a typed confirmation and restores it", async ({ page }) => {
  await open(page, "/data/");
  const email = page.getByLabel("Your email address");
  await email.fill("other@example.com");
  await email.press("Enter");
  await expect(email).toHaveAccessibleDescription(/mira@example\.com/);
  await email.fill("mira@example.com");
  await email.press("Enter");
  await expect(page.getByText(/^This account will be deleted on/)).toBeVisible();
  await page.getByRole("button", { name: "Keep the account" }).click();
  await expect(email).toBeVisible();
});
