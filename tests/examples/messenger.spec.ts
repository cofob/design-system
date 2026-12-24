import { expect, test, type Locator, type Page } from "@playwright/test";
import { checkRoute, collectErrors, expectAccessible, expectNoOverflow } from "./checks";

checkRoute("/#ridge", "I can also come by train, if that is easier.");
checkRoute("/", "Ada Reyes");

test("keeps the selected theme and density after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("radio", { name: "Dark" }).check();
  await page.getByRole("radio", { name: "Dense" }).check();
  await page.reload({ waitUntil: "commit" });
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(html).toHaveAttribute("data-density", "dense");
});

const chats = (page: Page) => page.getByRole("listbox", { name: "All chats" });
const chat = (page: Page, name: string) => chats(page).getByRole("option", { name });
const thread = (page: Page, name: string) => page.getByRole("list", { name: `Messages in ${name}` });
const field = (page: Page) => page.getByRole("textbox", { name: "Message", exact: true });

/** The people do not write by themselves here. A test with answers uses the clock of the page. */
async function open(page: Page, path = "/", width = 1440, height = 900) {
  await page.clock.install({ time: new Date("2026-07-22T15:00:00") });
  await page.setViewportSize({ width, height });
  await page.goto(path);
  await page.clock.runFor(100);
}

test("opens with an invalid address", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/#ridge/%E0");
  await expect(field(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("sends a message, and the other person reads it, types, and answers", async ({ page }) => {
  await open(page, "/#ada");
  await field(page).fill("Are you at the lake **now**?");
  await field(page).press("Enter");
  await expect(field(page)).toHaveValue("");
  const messages = thread(page, "Ada Reyes");
  const own = messages.getByRole("listitem").filter({ hasText: "Are you at the lake now?" });
  await expect(own).toContainText("Sending");
  await expect(own.locator("strong", { hasText: "now" })).toBeVisible();
  await page.clock.runFor(700);
  await expect(own).toContainText("Sent");
  await page.clock.runFor(1000);
  await expect(own).toContainText("Read");
  await page.clock.runFor(1400);
  await expect(messages.getByText("Ada is typing")).toBeVisible();
  await page.clock.runFor(3000);
  await expect(messages.getByText("Ada is typing")).toBeHidden();
  await expect(messages.getByText(/works for me|I will look|after ten/u).first()).toBeVisible();
  await page.clock.runFor(500);
  await page.reload();
  await expect(messages).toContainText("Are you at the lake now?");
});

test("shows one column with a way back on a phone", async ({ page }) => {
  await open(page, "/", 390, 844);
  await expect(thread(page, "Ridge walk")).toBeHidden();
  await chat(page, "Boat repair").click();
  await expect(thread(page, "Boat repair")).toBeVisible();
  await expect(chats(page)).toBeHidden();
  await page.getByRole("button", { name: "Back to chats" }).click();
  await expect(chats(page)).toBeVisible();
  await chat(page, "Boat repair").click();
  await page.goBack();
  await expect(chats(page)).toBeVisible();
});
const row = (page: Page, chatName: string, text: string | RegExp) =>
  thread(page, chatName).locator("[data-message-id]").filter({ hasText: text });
const toast = (page: Page, text: string) => page.locator(".cf-toast").filter({ hasText: text });

/** Runs an item of the menu of a message. */
async function choose(page: Page, message: Locator, ...items: string[]) {
  await message.hover();
  await message.getByRole("button", { name: "Message menu" }).click();
  for (const name of items) await page.getByRole("menuitem", { name, exact: true }).click();
}

test("edits a message from the menu and with the arrow key, and keeps the draft", async ({ page }) => {
  await open(page, "/#sam");
  await field(page).fill("One more thing");
  await choose(page, row(page, "Sam Oduya", "80 ms. Good."), "Edit");
  await expect(field(page)).toHaveValue("80 ms. Good.");
  await expect(field(page)).toBeFocused();
  await field(page).fill("75 ms. Good.");
  await field(page).press("Enter");
  await expect(row(page, "Sam Oduya", "75 ms. Good.")).toContainText("Edited");
  await expect(field(page)).toHaveValue("One more thing");
  await field(page).fill("");
  await field(page).press("ArrowUp");
  await expect(field(page)).toHaveValue("75 ms. Good.");
  await field(page).press("Escape");
  await expect(field(page)).toHaveValue("");
});

test("answers a message, and the quote goes to it", async ({ page }) => {
  await open(page, "/#ridge");
  await choose(page, thread(page, "Ridge walk").locator("[data-message-id=r16]"), "Reply");
  await field(page).fill("I have some.");
  await field(page).press("Enter");
  const own = row(page, "Ridge walk", "I have some.");
  await own.getByRole("link", { name: /Do we need cash/u }).click();
  await expect(row(page, "Ridge walk", "Do we need cash").first()).toBeFocused();
  await expect(page).toHaveURL(/#ridge\/r16$/u);
});

test("deletes a message and puts it back", async ({ page }) => {
  await open(page, "/#ridge");
  const message = row(page, "Ridge walk", "I can also come by train");
  await choose(page, message, "Delete");
  await expect(message).toHaveCount(0);
  await toast(page, "Message deleted").getByRole("button", { name: "Undo" }).click();
  await expect(message).toBeVisible();
  await choose(page, message, "Delete");
  await page.clock.runFor(500);
  await page.reload();
  await expect(row(page, "Ridge walk", "can you take Mei")).toBeVisible();
  await expect(message).toHaveCount(0);
});

test("forwards a message to a chat and to the saved messages", async ({ page }) => {
  await open(page, "/#ridge");
  await choose(page, row(page, "Ridge walk", "No, cards work"), "Forward");
  await page.getByRole("dialog").getByRole("searchbox").fill("sam");
  await page.getByRole("dialog").getByRole("option", { name: "Sam Oduya" }).click();
  await expect(row(page, "Sam Oduya", "No, cards work")).toContainText("Forwarded from Leo Marsh");
  await choose(page, row(page, "Sam Oduya", "No, cards work"), "Forward");
  await page.getByRole("dialog").getByRole("option", { name: "Saved messages" }).click();
  await expect(toast(page, "Saved")).toBeVisible();
  await chat(page, "Saved messages").click();
  await expect(row(page, "Saved messages", "No, cards work")).toContainText("Forwarded from Leo Marsh");
});

test("selects several messages, copies, and deletes them", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, "/#boat");
  await choose(page, row(page, "Boat repair", "Agreed."), "Select");
  await row(page, "Boat repair", "And it is dry").getByRole("checkbox").check();
  const bar = page.getByRole("region", { name: "Boat repair" });
  await expect(bar.getByText("2 messages")).toBeVisible();
  await expect(field(page)).toBeHidden();
  if (browserName === "chromium") {
    await bar.getByRole("button", { name: "Copy" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Agreed.\n\nAnd it is dry inside. I looked twice.",
    );
    await choose(page, row(page, "Boat repair", "Agreed."), "Select");
    await row(page, "Boat repair", "And it is dry").getByRole("checkbox").check();
  }
  await bar.getByRole("button", { name: "Delete" }).click();
  await expect(row(page, "Boat repair", "Agreed.")).toHaveCount(0);
  await toast(page, "2 messages deleted").getByRole("button", { name: "Undo" }).click();
  await expect(row(page, "Boat repair", "Agreed.")).toBeVisible();
  await choose(page, row(page, "Boat repair", "Agreed."), "Select");
  await page.keyboard.press("Escape");
  await expect(field(page)).toBeVisible();
});

test("reacts, pins, and unpins", async ({ page }) => {
  await open(page, "/#ada");
  const message = row(page, "Ada Reyes", "The lake this morning.").first();
  await choose(page, message, "React");
  await page.getByRole("menuitemcheckbox", { name: "Red heart" }).click();
  const reaction = message.getByRole("button", { name: /Red heart/u });
  await expect(reaction).toHaveAttribute("aria-pressed", "true");
  await reaction.click();
  await expect(reaction).toHaveCount(0);
  await choose(page, message, "React", "More…");
  await page.getByRole("dialog").getByRole("searchbox").fill("sailing");
  await page.getByRole("dialog").getByRole("button", { name: "Sailing boat" }).click();
  await expect(message.getByRole("button", { name: /Sailing boat/u })).toBeVisible();
  await choose(page, message, "Pin");
  const pinned = page.getByRole("region", { name: "Pinned message" });
  await expect(pinned).toContainText("The lake this morning.");
  await pinned.getByRole("button", { name: "Unpin" }).click();
  await expect(pinned).toHaveCount(0);
});

test("searches in all chats and opens the result", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Control+k");
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  await expect(search).toBeFocused();
  await search.fill("nora");
  await expect(page.getByRole("listbox", { name: "Chats" }).getByRole("option")).toContainText([
    "Nora Quist",
  ]);
  await search.fill("crampons");
  await page.getByRole("listbox", { name: "Messages" }).getByRole("option").click();
  await expect(row(page, "Trail conditions", "crampons")).toBeFocused();
  await search.fill("no such word");
  await expect(page.getByText("No results")).toBeVisible();
  await search.press("Escape");
  await expect(chats(page)).toBeVisible();
});

test("searches in a long conversation", async ({ page }) => {
  await open(page, "/#frontend");
  await page.getByRole("button", { name: "Search in this chat" }).click();
  const bar = page.getByRole("region", { name: "Search in this chat" });
  const search = bar.getByRole("searchbox");
  await search.fill("the old menu");
  await expect(bar.getByRole("status")).toHaveText(/^\d+ found$/u);
  await search.press("Enter");
  await expect(bar.getByRole("status")).toHaveText(/^1 of \d+$/u);
  await expect(search).toBeFocused();
  await expect(thread(page, "Frontend team").locator("[data-shown]")).toContainText("the old menu");
  await bar.getByRole("button", { name: "Newer result" }).click();
  await expect(bar.getByRole("status")).toHaveText(/^(\d+) of \1$/u);
  await expect(thread(page, "Frontend team").locator("[data-shown]")).toBeInViewport();
  await search.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Search in this chat" })).toBeFocused();
});

/** One green pixel. */
const image = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAEBgIApD5fRAAAAABJRU5ErkJggg==",
  "base64",
);

test("sends photos and files, and keeps them after a reload", async ({ page }) => {
  await open(page, "/#sam");
  const attach = async (kind: string, files: { name: string; mimeType: string; buffer: Buffer }[]) => {
    await page.getByRole("button", { name: "Attach" }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("menuitem", { name: kind }).click();
    await (await chooser).setFiles(files);
  };
  await attach("Photo or video", [
    { name: "green.png", mimeType: "image/png", buffer: image },
    { name: "green-2.png", mimeType: "image/png", buffer: image },
  ]);
  await attach("File", [{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("Notes") }]);
  await expect(page.getByRole("button", { name: /^Remove/u })).toHaveCount(3);
  await page.getByRole("button", { name: /Remove .*green-2/u }).click();
  await field(page).fill("Two files");
  await field(page).press("Enter");
  const message = row(page, "Sam Oduya", "Two files");
  await expect(message.getByRole("link", { name: /notes\.txt/u })).toHaveAttribute("href", /^blob:/u);
  await page.clock.runFor(2000);
  // The browser writes the two files after the message.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<number>((done) => {
            const opening = indexedDB.open("messenger");
            opening.onsuccess = () => {
              const count = opening.result.transaction("files").objectStore("files").count();
              count.onsuccess = () => done(count.result);
            };
          }),
      ),
    )
    .toBe(2);
  await page.reload();
  const picture = message.getByRole("img", { name: "green.png" });
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(1);
  await picture.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("takes a pasted file", async ({ page, browserName }) => {
  test.skip(browserName === "firefox", "A script cannot add files to a paste event in Firefox.");
  await open(page, "/#sam");
  await field(page).evaluate((element) => {
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File(["Notes"], "pasted.txt", { type: "text/plain" }));
    element.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
  });
  await expect(page.getByRole("button", { name: /Remove .*pasted\.txt/u })).toBeVisible();
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(row(page, "Sam Oduya", "pasted.txt")).toBeVisible();
});

test("records a voice message, and explains a missing microphone", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia: () => Promise.reject(new DOMException("", "NotAllowedError")) },
    });
  });
  await open(page, "/#sam");
  await page.getByRole("button", { name: "Voice message" }).click();
  await expect(page.locator(".cf-voice-recorder")).toContainText(/microphone/iu);
  await page.locator(".cf-voice-recorder").getByRole("button", { name: "Cancel" }).click();
  await expect(field(page)).toBeVisible();
});

test("suggests people and emoji while typing", async ({ page }) => {
  await open(page, "/#ridge");
  await field(page).pressSequentially("@to");
  await expect(page.getByRole("option", { name: /Tomas Lind/u })).toBeVisible();
  await field(page).press("Enter");
  await expect(field(page)).toHaveValue(/^@tomas\s?$/u);
  await field(page).pressSequentially(":coff");
  await field(page).press("Enter");
  await expect(field(page)).toHaveValue(/☕/u);
  await page.getByRole("button", { name: "Emoji and stickers" }).click();
  await page.getByRole("button", { name: "Grinning face" }).click();
  await expect(field(page)).toHaveValue(/😀/u);
});

test("sends a sticker and shows its source", async ({ page }) => {
  await open(page, "/#sam");
  await page.getByRole("button", { name: "Emoji and stickers" }).click();
  await page.getByRole("tab", { name: "Stickers" }).click();
  await page.getByRole("button", { name: "Laughing fox" }).click();
  await thread(page, "Sam Oduya")
    .getByRole("button", { name: /Laughing fox sticker/u })
    .click();
  await expect(page.getByRole("dialog").getByRole("link")).toHaveAttribute("href", /^https:\/\/t\.me\//u);
});

test("creates a group, adds and removes a member, and votes in a poll", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.getByRole("menuitem", { name: "New group" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Paint");
  const members = dialog.getByRole("combobox", { name: "Members" });
  await members.fill("Mei");
  await dialog.getByRole("option", { name: "Mei Okafor" }).click();
  await members.press("Tab");
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(thread(page, "Paint")).toContainText("You created the group");
  const info = page.getByRole("region", { name: "Information" });
  await expect(info).toContainText("2 members");
  await info.getByRole("button", { name: "Add members" }).click();
  await dialog.getByRole("combobox", { name: "Members" }).fill("Leo");
  await dialog.getByRole("option", { name: "Leo Marsh" }).click();
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(thread(page, "Paint")).toContainText("You added Leo");
  await info.getByRole("button", { name: "Remove Leo Marsh" }).click();
  await expect(thread(page, "Paint")).toContainText("You removed Leo");

  await page.getByRole("button", { name: "Attach" }).click();
  await page.getByRole("menuitem", { name: "Poll" }).click();
  await dialog.getByLabel("Question").fill("Which color?");
  await dialog.getByLabel("Option 1").fill("Blue");
  await dialog.getByLabel("Option 2").fill("Green");
  await dialog.getByRole("button", { name: "Send" }).click();
  const poll = row(page, "Paint", "Which color?");
  await poll.getByRole("radio", { name: "Blue" }).check();
  await poll.getByRole("button", { name: "Vote" }).click();
  await expect(poll).toContainText("100%");
});

test("sends a place and a contact", async ({ page }) => {
  await open(page, "/#ada");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Attach" }).click();
  await page.getByRole("menuitem", { name: "Place" }).click();
  await dialog.getByLabel("Name").fill("Pier 3");
  await dialog.getByLabel("Address").fill("Harbor Road");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(row(page, "Ada Reyes", "Pier 3")).toContainText("Harbor Road");
  await page.getByRole("button", { name: "Attach" }).click();
  await page.getByRole("menuitem", { name: "Contact" }).click();
  await dialog.getByRole("option", { name: /Leo Marsh/u }).click();
  await row(page, "Ada Reyes", "Leo Marsh").getByRole("link", { name: "Leo Marsh" }).click();
  await expect(page).toHaveURL(/#leo$/u);
  await expect(page.getByRole("region", { name: "Leo Marsh" })).toContainText("No messages");
});

test("archives, mutes, and deletes a chat from its menu, also with the keyboard", async ({
  page,
  browserName,
}) => {
  await open(page);
  await chat(page, "Boat repair").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(chat(page, "Boat repair")).toHaveCount(0);
  await page.getByRole("tab", { name: "Archive" }).click();
  await expect(page.getByRole("option", { name: "Boat repair" })).toBeVisible();
  await page.getByRole("tab", { name: "All" }).click();
  await toast(page, "Archived").getByRole("button", { name: "Undo" }).click();
  await expect(chat(page, "Boat repair")).toBeVisible();

  await chat(page, "Ridge walk").focus();
  await page.keyboard.press("ArrowDown");
  await expect(chat(page, "Ada Reyes")).toBeFocused();
  // Only Chromium opens a menu for keys of a test.
  if (browserName === "chromium") await page.keyboard.press("Shift+F10");
  else await chat(page, "Ada Reyes").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Mute" }).click();
  await expect(chat(page, "Ada Reyes").getByRole("img", { name: "Muted" })).toBeVisible();
  await expect(chat(page, "Ada Reyes")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(thread(page, "Ada Reyes")).toBeVisible();
  await page.getByRole("button", { name: "Chat menu" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(chat(page, "Ada Reyes")).toHaveCount(0);
  await toast(page, "Ada Reyes deleted").getByRole("button", { name: "Undo" }).click();
  await chat(page, "Ada Reyes").click();
  await expect(thread(page, "Ada Reyes")).toContainText("Twelve degrees");
});

test("marks a chat as read and unread, and counts in the title", async ({ page }) => {
  await open(page, "/#sam");
  await expect(page).toHaveTitle("(4) Messenger");
  await chat(page, "Mei Okafor").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Mark as read" }).click();
  await expect(chat(page, "Mei Okafor")).not.toContainText("new message");
  await expect(page).toHaveTitle("(2) Messenger");
  await page.getByRole("tab", { name: "Unread" }).click();
  await expect(page.getByRole("option", { name: "Mei Okafor" })).toHaveCount(0);
  await page.getByRole("tab", { name: "All" }).click();
  await chat(page, "Mei Okafor").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Mark as unread" }).click();
  await expect(chat(page, "Mei Okafor")).toContainText("new message");
});

test("adds a folder, puts a chat in it, and deletes it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("New folder").fill("Family");
  await page.getByRole("button", { name: "Add folder" }).click();
  await page.keyboard.press("Escape");
  await chat(page, "Ada Reyes").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Folders" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Family" }).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Family" }).click();
  await expect(page.getByRole("listbox", { name: "Family chats" }).getByRole("option")).toHaveCount(1);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete the folder Family" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tab", { name: "Family" })).toHaveCount(0);
  await expect(chats(page)).toBeVisible();
});

test("shows a notification for a hidden page, but not for a muted chat", async ({ page }) => {
  await page.addInitScript(() => {
    const shown: string[] = [];
    class Fake {
      static requestPermission = () => Promise.resolve("granted");
      onclick = null;
      constructor(title: string, options: { body: string }) {
        shown.push(`${title}: ${options.body}`);
      }
    }
    Object.assign(window, { Notification: Fake, shown });
  });
  await open(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("dialog").getByRole("switch", { name: "Notifications" }).check();
  await page.keyboard.press("Escape");
  await page.evaluate(() => Object.defineProperty(document, "hidden", { value: true }));
  await page.clock.runFor(11_000);
  const shown = () => page.evaluate(() => (window as unknown as { shown: string[] }).shown);
  expect(await shown()).toEqual(["Mei Okafor: And the adapter, if you have it."]);
  await page.clock.runFor(170_000);
  expect((await shown()).filter((text) => text.startsWith("Trail"))).toEqual([]);
});

test("explains denied notifications", async ({ page }) => {
  await page.addInitScript(() => {
    Notification.requestPermission = () => Promise.resolve("denied");
  });
  await open(page);
  await page.getByRole("button", { name: "Settings" }).click();
  const notifications = page.getByRole("dialog").getByRole("switch", { name: "Notifications" });
  await notifications.click();
  await expect(toast(page, "does not permit")).toBeVisible();
  await expect(notifications).not.toBeChecked();
});

test("starts again with the first data", async ({ page }) => {
  await open(page, "/#sam");
  await field(page).fill("A new message");
  await field(page).press("Enter");
  await page.clock.runFor(500);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Delete all changes" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(row(page, "Sam Oduya", "80 ms. Good.")).toBeVisible();
  await expect(row(page, "Sam Oduya", "A new message")).toHaveCount(0);
  await page.reload();
  await expect(row(page, "Sam Oduya", "80 ms. Good.")).toBeVisible();
  await expect(row(page, "Sam Oduya", "A new message")).toHaveCount(0);
});

test("marks a message without a connection, and sends it again", async ({ page, context }) => {
  await open(page, "/#sam");
  await context.setOffline(true);
  await field(page).fill("Are you there");
  await field(page).press("Enter");
  await page.clock.runFor(700);
  const message = row(page, "Sam Oduya", "Are you there").first();
  await expect(message).toContainText("Not sent");
  await context.setOffline(false);
  await message.getByRole("button", { name: "Retry" }).click();
  await page.clock.runFor(700);
  await expect(message).toContainText("Sent");
});

test("works without storage", async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    for (const name of ["localStorage", "indexedDB"])
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException("denied", "SecurityError");
        },
      });
  });
  await open(page, "/#sam");
  await field(page).fill("Nobody saves this");
  await field(page).press("Enter");
  await expect(row(page, "Sam Oduya", "Nobody saves this")).toBeVisible();
  await page.clock.runFor(500);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByText("The browser does not save")).toBeVisible();
  expect(errors).toEqual([]);
});

test("loads a conversation with 4000 messages in parts", async ({ page }) => {
  await open(page, "/#frontend");
  const messages = thread(page, "Frontend team");
  const rows = messages.locator("[data-message-id]");
  await expect(rows.last()).toBeInViewport();
  expect(await rows.count()).toBeLessThan(100);
  const first = await rows.first().getAttribute("data-message-id");
  for (let step = 0; step < 6; step += 1) {
    await messages.evaluate((element) => element.scrollTo(0, 0));
    await page.clock.runFor(100);
    await expect.poll(() => rows.first().getAttribute("data-message-id")).not.toBe(first);
  }
  expect(await rows.count()).toBeLessThanOrEqual(300);
  await messages.getByRole("button", { name: "Latest" }).click();
  await expect(rows.last()).toHaveAttribute("data-message-id", "long-3999");
  await expect(rows.last()).toBeInViewport();
});

test("goes to the next and the previous chat with the keyboard", async ({ page }) => {
  await open(page, "/#ridge");
  await page.keyboard.press("Alt+ArrowDown");
  await expect(thread(page, "Ada Reyes")).toBeVisible();
  await page.keyboard.press("Alt+ArrowUp");
  await expect(thread(page, "Ridge walk")).toBeVisible();
});

test("makes space for the keyboard of a phone", async ({ page }) => {
  await open(page, "/#ada", 390, 844);
  await page.evaluate(() => {
    Object.defineProperty(visualViewport!, "height", { value: 500, configurable: true });
    visualViewport!.dispatchEvent(new Event("resize"));
  });
  const box = (await field(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThan(500);
  await expect(thread(page, "Ada Reyes").locator("[data-message-id]").last()).toBeInViewport();
});

for (const name of ["Settings", "Information"])
  test(`${name} has no accessibility violations on a phone @a11y`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/#ridge");
    if (name === "Settings") await page.getByRole("button", { name: "Back to chats" }).click();
    await page.getByRole("button", { name }).click();
    await expect(page.getByRole("dialog", { name })).toBeVisible();
    await expectAccessible(page);
    await expectNoOverflow(page);
  });

for (const width of [390, 1440, 2560]) {
  test(`a short conversation fills the space above the message field at ${width}px`, async ({ page }) => {
    await open(page, "/#sam", width, 1300);
    const messages = thread(page, "Sam Oduya");
    await expect(messages.getByText("80 ms. Good.")).toBeVisible();
    const space = await messages.evaluate((element) => {
      const footer = element.closest(".cf-panel")!.querySelector(":scope > .cf-panel__footer")!;
      return {
        below: Math.round(footer.getBoundingClientRect().top - element.getBoundingClientRect().bottom),
        scrolls: element.scrollHeight > element.clientHeight,
      };
    });
    expect(space).toEqual({ below: 0, scrolls: false });
  });
}
