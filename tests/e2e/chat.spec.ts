import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// The server rendered the pages with other settings, so a dependency on them breaks hydration.
test.use({ timezoneId: "Asia/Tokyo", locale: "ru-RU" });

const frameworks = ["native", "react", "svelte"] as const;

async function openExample(page: Page, name: string, framework: (typeof frameworks)[number]) {
  const slug = name.startsWith("ChatThread") ? "chat-thread" : "message-composer";
  await page.goto(`/components/${slug}/`);
  const example = page.locator(`[data-framework-view="${framework}"] [data-example="${name}"]`);
  await expect(async () => {
    await page.locator(`[data-framework-tab="${framework}"]`).click();
    await expect(example).toBeVisible({ timeout: 500 });
  }).toPass();
  await example.scrollIntoViewIfNeeded();
  for (const island of await example.locator("astro-island").all())
    await expect(island).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return example;
}

const distanceFromEnd = (thread: Locator) =>
  thread.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop);

for (const framework of frameworks) {
  test(`${framework} thread follows the end, counts new messages, and jumps to them`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    const example = await openExample(page, "ChatThread/scrollable", framework);
    const thread = example.getByRole("list", { name: "Test run" });
    const receive = example.getByRole("button", { name: "Receive a message" });
    const jump = example.getByRole("button", { name: /New messages/u });
    await expect.poll(() => distanceFromEnd(thread)).toBeLessThan(2);
    await receive.click();
    await expect.poll(() => distanceFromEnd(thread)).toBeLessThan(2);
    await expect(jump).toBeHidden();
    await expect(thread.locator("[data-cf-chat-status]")).toHaveText("Mira: The next run starts.");

    // The keyboard scrolls the thread.
    await thread.focus();
    await page.keyboard.press("Home");
    await expect.poll(() => thread.evaluate((element) => element.scrollTop)).toBe(0);
    await receive.click();
    await receive.click();
    expect(await thread.evaluate((element) => element.scrollTop)).toBe(0);
    await expect(jump).toHaveAccessibleName("New messages 2");
    const { violations } = await new AxeBuilder({ page })
      .include(`[data-framework-view="${framework}"] [data-example="ChatThread/scrollable"]`)
      .analyze();
    expect(violations).toEqual([]);
    await jump.focus();
    await page.keyboard.press("Enter");
    await expect(jump).toBeHidden();
    await expect(thread.locator(".cf-chat__row").nth(-2)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test(`${framework} thread keeps the view when older messages load`, async ({ page }) => {
    const example = await openExample(page, "ChatThread/scrollable", framework);
    const thread = example.getByRole("list", { name: "Test run" });
    const older = example.getByRole("button", { name: "Load older messages" });
    for (const top of [0, 60]) {
      await thread.evaluate((element, value) => (element.scrollTop = value), top);
      await expect.poll(() => thread.evaluate((element) => element.scrollTop)).toBe(top);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const message = thread.getByText("Two tests fail.");
      const offset = () =>
        message.evaluate(
          (element) =>
            element.getBoundingClientRect().top - element.closest("ol")!.getBoundingClientRect().top,
        );
      const before = await offset();
      const count = await thread.locator(".cf-chat__row").count();
      await older.click();
      await expect(thread.locator(".cf-chat__row")).toHaveCount(count + 3);
      expect(Math.abs((await offset()) - before)).toBeLessThan(2);
    }
    await expect(example.getByRole("button", { name: /New messages/u })).toBeHidden();
  });

  test(`${framework} chat sends a message and shows the answer`, async ({ page, isMobile }) => {
    const example = await openExample(page, "ChatThread/composer", framework);
    const field = example.getByRole("textbox", { name: "Message to support" });
    const thread = example.getByRole("list", { name: "Support" });
    await field.fill("Order 12");
    await field.press("Shift+Enter");
    await field.pressSequentially("Order 13");
    if (isMobile) {
      await field.press("Enter");
      await expect(field).toHaveValue("Order 12\nOrder 13\n");
      await example.getByRole("button", { name: "Send" }).click();
    } else {
      await field.press("Enter");
    }
    await expect(thread.locator('[data-own="true"] .cf-chat__text')).toHaveText("Order 12\nOrder 13");
    await expect(field).toHaveValue("");
    await expect(field).toBeFocused();
    await expect(thread.getByText("Mira is typing")).toBeVisible();
    await expect(thread.getByText("Thank you. I will check it.", { exact: true })).toBeVisible();
    await expect(thread.getByText("Mira is typing")).toBeHidden();
  });

  test(`${framework} thread has actions next to each message`, async ({ page }) => {
    const example = await openExample(page, "ChatThread/actions", framework);
    const answer = example.getByRole("button", { name: "Answer Jonas" });
    await answer.focus();
    await page.keyboard.press("Enter");
    await expect(example.getByText("Answer to: I will be there.")).toBeVisible();
    const bubble = (await example.locator(".cf-chat__bubble").last().boundingBox())!;
    const box = (await answer.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(bubble.x);
  });

  test(`${framework} thread fills a panel and shows the sent message`, async ({ page }) => {
    const example = await openExample(page, "ChatThread/panel", framework);
    const thread = example.getByRole("list", { name: "Messages in tests" });
    await example.getByRole("textbox", { name: "Message to tests" }).fill("I start them again.");
    await example.getByRole("button", { name: "Send" }).click();
    await thread.scrollIntoViewIfNeeded();
    await expect(thread.getByText("I start them again.")).toBeInViewport();
    await expect.poll(() => distanceFromEnd(thread)).toBeLessThan(2);
    const results = await new AxeBuilder({ page }).include(`[data-example="ChatThread/panel"]`).analyze();
    expect(results.violations).toEqual([]);
  });

  test(`${framework} thread retries a failed message`, async ({ page }) => {
    const example = await openExample(page, "ChatThread/status", framework);
    const retry = example.getByRole("button", { name: "Retry" });
    const row = example.locator(".cf-chat__row").last();
    const box = await retry.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(24);
    await retry.focus();
    await page.keyboard.press("Enter");
    await expect(row).toContainText("Sending");
    await expect(row).toBeFocused();
    await expect(row).toContainText("Sent");
    await expect(retry).toHaveCount(0);
  });

  test(`${framework} composer grows, blocks empty messages, and keeps a failed message`, async ({ page }) => {
    const example = await openExample(page, "MessageComposer/async", framework);
    const field = example.getByRole("textbox", { name: "Reply" });
    const send = example.getByRole("button", { name: "Send" });
    const form = example.locator("form");
    const height = () => field.evaluate((element) => element.clientHeight);
    const single = await height();
    await field.fill("a\nb\nc");
    expect(await height()).toBeGreaterThan(single + 40);
    await field.fill("line\n".repeat(40));
    expect(await height()).toBeLessThanOrEqual(192);

    await field.fill("I will be late.");
    await send.click();
    await expect(form).toHaveAttribute("aria-busy", "true");
    await expect(field).toHaveJSProperty("readOnly", true);
    await expect(example.getByRole("alert")).toHaveText("The message was not sent. Send it again.");
    await expect(field).toHaveValue("I will be late.");
    await expect(field).toHaveAccessibleDescription("The message was not sent. Send it again.");
    await send.click();
    await expect(field).toHaveValue("");
    await expect(example.getByRole("alert")).toHaveCount(0);
    await send.click({ force: true });
    await expect(field).toBeFocused();
    await expect(form).not.toHaveAttribute("aria-busy", "true");
  });

  test(`${framework} composer submits a native form`, async ({ page }) => {
    const example = await openExample(page, "MessageComposer/form", framework);
    // The page of the component stops the submit in the window.
    await page.evaluate(() =>
      document.addEventListener("submit", (event) => {
        const form = event.target as HTMLFormElement;
        const query = new URLSearchParams(new FormData(form) as unknown as Record<string, string>);
        document.title = `${event.defaultPrevented} ${form.getAttribute("action")}?${query}`;
      }),
    );
    await example.getByRole("textbox", { name: "Question" }).fill("Why?");
    await example.getByRole("button", { name: "Send" }).click();
    await expect(page).toHaveTitle("false /questions/?question=Why%3F");
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the composer submits and does not accept an empty message", async ({ page }) => {
    await page.route("**/questions/**", (route) => route.fulfill({ body: "ok" }));
    await page.goto("/components/message-composer/");
    const example = page.locator('[data-framework-view="native"] [data-example="MessageComposer/form"]');
    await example.getByRole("button", { name: "Send" }).click();
    await expect(page).toHaveURL(/\/components\//u);
    await example.getByRole("textbox", { name: "Question" }).fill("Why?");
    await example.getByRole("button", { name: "Send" }).click();
    await expect(page).toHaveURL(/question=Why%3F$/u);
  });
});

for (const slug of ["chat-thread", "message-composer"]) {
  test(`${slug} fits a 320px viewport`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    for (const framework of frameworks) {
      await page.goto(`/components/${slug}/`);
      await page.locator(`[data-framework-tab="${framework}"]`).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });
}
