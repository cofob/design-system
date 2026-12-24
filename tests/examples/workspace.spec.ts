import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, collectErrors, expectAccessible, expectNoOverflow } from "./checks";

test.beforeEach(async ({ page }, testInfo) => {
  // Without other data, the application adds the sample. The first dialog has its own test.
  if (!testInfo.title.includes("first dialog"))
    await page.addInitScript(() => {
      if (!localStorage.getItem("example-workspace"))
        localStorage.setItem("example-workspace", JSON.stringify({ welcomed: true }));
    });
});

checkRoute("/", "Messages that mention you");
checkRoute("/chat/general/", "Good morning. The five boards arrived, and all of them start.");
checkRoute("/chat/firmware/", "The wind sensor test is complete. Short pulses are ignored now.");
checkRoute("/notes/?note=new-station", "Before you start");
checkRoute("/files/", "readings.csv");
checkRoute("/tasks/", "Choose the final case");
checkTheme();

const thread = (page: Page, channel: string) => page.getByRole("list", { name: `Messages in ${channel}` });

test("saves the profile in the first dialog", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: "Set up your profile" });
  await dialog.getByLabel("Name").fill("");
  await dialog.getByRole("button", { name: "Next" }).click();
  await expect(dialog.getByText("Write your name.")).toBeVisible();
  await dialog.getByLabel("Name").fill("Sam Field");
  await page.keyboard.press("Enter");
  await dialog.getByRole("radio", { name: "Away" }).check();
  await dialog.getByRole("button", { name: "Next" }).click();
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Start" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Sam Field, menu" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^@Sam, can you order/ })).toBeVisible();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByRole("button", { name: "Sam Field, menu" })).toBeVisible();
  await expect(dialog).toBeHidden();
});

test("sends a message to a mentioned person and gets an answer", async ({ page }) => {
  await page.goto("/chat/general/");
  const input = page.getByRole("textbox", { name: "Message to general" });
  await input.pressSequentially("Is the board OK, @jo");
  await expect(page.getByRole("option", { name: /Jonas Adler/ })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("Is the board OK, @Jonas ");
  await page.keyboard.type("?");
  await page.keyboard.press("Enter");
  await expect(thread(page, "general").getByText("Sending")).toBeVisible();
  await expect(page.getByText("Jonas is typing")).toBeVisible();
  await expect(
    thread(page, "general").getByText("Yes, I can do that. I will test it on station 3 first.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("mentions a person from the menu", async ({ page }) => {
  await page.goto("/chat/general/");
  await page.getByRole("button", { name: "Add" }).click();
  await page.getByRole("menuitem", { name: "Mention a person" }).click();
  await page.getByRole("option", { name: /Priya Nair/ }).click();
  await expect(page.getByRole("textbox", { name: "Message to general" })).toHaveValue("@Priya ");
});

test("sends a failed message again", async ({ page }) => {
  await page.goto("/chat/website/");
  await page.getByRole("button", { name: "Alex Morgan, menu" }).click();
  await page.getByRole("menuitemcheckbox", { name: "No connection" }).click();
  await page.getByRole("textbox", { name: "Message to website" }).fill("Test page is ready");
  await page.keyboard.press("Enter");
  const retry = thread(page, "website").getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible();
  await page.getByRole("button", { name: "Connect" }).click();
  await retry.click();
  await expect(retry).toBeHidden();
  await expect(
    thread(page, "website").getByRole("listitem").filter({ hasText: "Test page is ready" }),
  ).toContainText("Sent");
});

test("sends a file and a sticker", async ({ page }) => {
  await page.goto("/chat/hardware/");
  await page.getByLabel("Files", { exact: true }).setInputFiles({
    name: "screws.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("M3 x 12"),
  });
  await expect(page.getByRole("button", { name: "Remove screws.txt" })).toBeVisible();
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(thread(page, "hardware").getByRole("link", { name: "screws.txt" })).toBeVisible();
  await page.getByRole("button", { name: "Emoji and stickers" }).click();
  await page.getByRole("button", { name: "Fox that laughs" }).click();
  await expect(thread(page, "hardware").getByRole("img", { name: "Fox that laughs" })).toBeVisible();
});

test("shows the unread messages and reads them", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: /firmware/ });
  await expect(link).toContainText("3");
  await link.click();
  await expect(thread(page, "firmware")).toBeVisible();
  await expect(link).not.toContainText("3");
});

test("finds a message in the channels and goes to it", async ({ page }) => {
  await page.goto("/chat/general/");
  await page.getByRole("searchbox", { name: "Search in messages" }).fill("eeprom");
  await expect(page.getByText("1 message", { exact: true })).toBeVisible();
  await expect(page.locator("mark")).toHaveText("eeprom");
  await page
    .getByRole("main")
    .getByRole("link", { name: /eeprom/ })
    .click();
  await expect(page).toHaveURL("/chat/firmware/?message=firmware-3");
  await expect(page.locator('[data-message-id="firmware-3"]')).toBeInViewport();
});

test("opens a link to an old message on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/chat/firmware/?message=firmware-3", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await expect(page.locator('[data-message-id="firmware-3"]')).toBeInViewport();
});

test("shows the card of a person", async ({ page }) => {
  await page.goto("/chat/general/?message=general-16");
  await page.getByRole("button", { name: "@Alex" }).click();
  await page.getByRole("link", { name: "3 open tasks" }).click();
  await expect(page.getByRole("combobox", { name: "Person" })).toHaveValue("you");
});

test("makes a task from a message with the keyboard", async ({ page }) => {
  await page.goto("/chat/field-tests/?message=field-tests-5");
  const row = page.locator('[data-message-id="field-tests-5"]');
  await row.getByRole("button", { name: "Message actions" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const task = page.getByRole("dialog", { name: "Task" });
  await expect(task.getByLabel("Title")).toHaveValue(/^Station 4 sent two values late/);
  await task.getByRole("link", { name: "Message from Jonas Adler in field-tests" }).click();
  await expect(page.locator('[data-message-id="field-tests-5"]')).toBeInViewport();
});

test("edits a note, saves it, and restores the old version", async ({ page }) => {
  await page.goto("/notes/?note=parts");
  await page.getByRole("radio", { name: "Edit" }).check();
  const editor = page.getByRole("textbox", { name: "Text" });
  await editor.click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type(" Order on Monday.");
  await expect(page.getByText("Saving")).toBeVisible();
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  await expect(editor).toBeFocused();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByText("Order on Monday.")).toBeVisible();

  await page.getByRole("button", { name: "Versions" }).click();
  await page.getByRole("button", { name: "Show" }).click();
  await page.getByRole("button", { name: "Restore this version" }).click();
  await expect(page.getByText("Order on Monday.")).toBeHidden();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Order on Monday.")).toBeVisible();
});

test("keeps the links between notes in the editor", async ({ page }) => {
  await page.goto("/notes/?note=new-station");
  await page.getByRole("radio", { name: "Edit" }).check();
  await page.getByRole("textbox", { name: "Text" }).click();
  await page.keyboard.type("New text. ");
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  await page.getByRole("radio", { name: "Read" }).check();
  await page.getByRole("article").getByRole("link", { name: "Parts for one station" }).click();
  await expect(page).toHaveURL("/notes/?note=parts");
});

test("finds notes by tag and adds a note", async ({ page }) => {
  await page.goto("/notes/");
  const list = page.getByRole("region", { name: "All notes" });
  await list.getByLabel("Tags").fill("guide");
  await page.keyboard.press("Enter");
  await expect(list.locator("main a, li a")).toHaveText(["Prepare a new station"]);
  await list.getByRole("button", { name: "New note" }).click();
  await page.getByLabel("Title").fill("Mast");
  await page.getByRole("textbox", { name: "Text" }).click();
  await page.keyboard.type("Two meters");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mast");
  await expect(page.getByRole("textbox", { name: "Text" })).toContainText("Two meters");
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Note deleted")).toBeVisible();
});

test("uploads a file and shows an error without a connection", async ({ page }) => {
  await page.goto("/files/");
  await page.getByRole("button", { name: "Alex Morgan, menu" }).click();
  await page.getByRole("menuitemcheckbox", { name: "No connection" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Upload" }).click();
  const dialog = page.getByRole("dialog", { name: "Upload files" });
  await dialog
    .locator("input[type=file]")
    .setInputFiles({ name: "mast.txt", mimeType: "text/plain", buffer: Buffer.from("2 m") });
  await expect(dialog.getByText("There is no connection.")).toBeVisible();
  await expectAccessible(page);
});

test("shows, renames, deletes, and restores a file", async ({ page }) => {
  await page.goto("/files/");
  await page.getByRole("radio", { name: "List" }).check();
  await page.getByRole("link", { name: "readings.csv" }).click();
  const drawer = page.getByRole("dialog", { name: "readings.csv" });
  await expect(drawer.getByText("time,temperature_c,wind_ms,rain_mm")).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Priya Nair in website" })).toBeVisible();
  await drawer.getByLabel("Name").fill("day.csv");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("link", { name: "day.csv" })).toBeHidden();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("link", { name: "day.csv" })).toBeVisible();
});

test("shows all images of the grid in one viewer", async ({ page }) => {
  await page.goto("/files/");
  await page.getByRole("link", { name: "Preview of test-site.webp" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("dialog").getByRole("img", { name: "Preview of wind-vane.webp" }),
  ).toBeVisible();
});

test("moves a task with the keyboard and with the mouse", async ({ page }) => {
  await page.goto("/tasks/");
  const column = (name: string) => page.getByRole("list", { name, exact: true });
  const task = page.getByRole("link", { name: "Order bearings" });
  await task.focus();
  await page.keyboard.press("Alt+ArrowRight");
  await expect(column("In progress").getByRole("link").first()).toHaveText("Order bearings");
  await expect(task).toBeFocused();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(column("In progress").getByRole("link").nth(1)).toHaveText("Order bearings");
  await expect(page.getByText("Order bearings: In progress, 2 of 7")).toBeAttached();
  await task.dragTo(page.getByRole("heading", { name: "Done" }));
  await expect(column("Done").getByRole("link").first()).toHaveText("Order bearings");
});

test("moves a task with the menu of its card", async ({ page }) => {
  await page.goto("/tasks/");
  await page.getByRole("button", { name: "Move Order bearings" }).click();
  await page.getByRole("menuitem", { name: "To Done" }).click();
  await expect(
    page.getByRole("list", { name: "Done", exact: true }).getByRole("link", { name: "Order bearings" }),
  ).toBeVisible();
});

test("adds a task, completes its steps, and filters the list", async ({ page }) => {
  await page.goto("/tasks/");
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog", { name: "New task" });
  await dialog.getByRole("button", { name: "Add" }).click();
  await expect(dialog.getByText("Write a title.")).toBeVisible();
  await dialog.getByLabel("Title").fill("Paint the mast");
  await dialog.getByLabel("Area").selectOption("Field tests");
  await dialog.getByRole("button", { name: "Add" }).click();
  await page.getByRole("button", { name: "Open", exact: true }).click();

  const details = page.getByRole("dialog", { name: "Task" });
  await details.getByLabel("New step").fill("Buy paint");
  await page.keyboard.press("Enter");
  await details.getByRole("checkbox", { name: "Buy paint" }).check();
  await expect(details.getByText("1 of 1")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Field tests" }).click();
  await page.getByRole("radio", { name: "List" }).check();
  await expect(page.getByRole("main").getByRole("link")).toHaveCount(5);
  await page.getByRole("combobox", { name: "Person" }).selectOption("Alex Morgan");
  await expect(page.getByRole("main").getByRole("link")).toHaveText(["Paint the mast"]);
});

test("shows the details next to the board on a wide screen", async ({ page }) => {
  const errors = collectErrors(page);
  await page.setViewportSize({ width: 2560, height: 1300 });
  await page.goto("/tasks/");
  await expect(page.getByText("Select a task")).toBeVisible();
  await page.getByRole("link", { name: "Print a sun cover" }).click();
  const panel = page.getByRole("region", { name: "Task" });
  await expect(panel.getByLabel("Title")).toHaveValue("Print a sun cover");
  await expectAccessible(page);
  await panel.getByRole("button", { name: "Mark as done" }).click();
  await expect(
    page.getByRole("list", { name: "Done", exact: true }).getByRole("link", { name: "Print a sun cover" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("finds everything with the search", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.keyboard.press("Control+k");
  await page.keyboard.type("bearings");
  await expect(page.getByRole("option", { name: /Mira Holt in general/ })).toBeVisible();
  await expect(page.getByRole("option").first()).toContainText("Order bearings");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Task" })).toBeVisible();
});

test("opens a notification", async ({ page }) => {
  await page.goto("/files/");
  await page.getByRole("button", { name: /Notifications/ }).click();
  await page.getByRole("link", { name: "Mira mentioned you in general" }).click();
  await expect(page).toHaveURL("/chat/general/?message=general-16");
  await expect(page.locator('[data-message-id="general-16"]')).toBeInViewport();
});

test("resets the data after a confirmation", async ({ page }) => {
  await page.goto("/tasks/?task=bearings");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("link", { name: "Order bearings" })).toBeHidden();
  await page.getByRole("button", { name: "Alex Morgan, menu" }).click();
  await page.getByRole("menuitem", { name: "Reset all data" }).click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Set up your profile" })).toBeVisible();
});

test("works on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/chat/general/", { waitUntil: "networkidle" });
  await expect(page.locator('[data-message-id="general-17"]')).toBeInViewport();
  await expect(page.getByRole("textbox", { name: "Message to general" })).toBeInViewport();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Workspace" });
  await expect(menu.getByRole("button", { name: /theme/i })).toBeVisible();
  await menu.getByRole("link", { name: "Notes" }).click();
  await page.getByRole("link", { name: "Decisions" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Decisions");
  await page.getByRole("link", { name: "All notes" }).click();
  await expect(page.getByRole("button", { name: "New note" })).toBeVisible();
  await expectNoOverflow(page);
});
