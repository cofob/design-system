import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;

async function openPage(page: Page, slug: string, framework: (typeof frameworks)[number]) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
}

/** Shows an example, and waits until it works. */
async function showExample(page: Page, key: string) {
  const demo = page.locator(`[data-example="${key}"] .astro-demo`).filter({ visible: true });
  await demo.scrollIntoViewIfNeeded();
  const island = demo.locator("astro-island");
  if ((await island.count()) > 0)
    await expect(island.first()).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return demo;
}

/** A tone in place of the microphone. */
async function stubMicrophone(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const tone = context.createOscillator();
      const output = context.createMediaStreamDestination();
      tone.connect(output);
      tone.start();
      return output.stream;
    };
  });
}

for (const framework of frameworks) {
  test.describe(`${framework} parts of a messenger`, () => {
    test("the parts of a message have equal spaces", async ({ page }) => {
      await openPage(page, "chat-thread", framework);
      const demo = await showExample(page, "ChatThread/parts");
      const gaps = await demo.locator(".cf-chat__text").evaluateAll((texts) =>
        texts.flatMap((text) => {
          const boxes = [...text.children, text.nextElementSibling!].map((part) =>
            part.getBoundingClientRect(),
          );
          return boxes.slice(1).map((box, index) => Math.round(box.top - boxes[index]!.bottom));
        }),
      );
      expect(gaps).toEqual([8, 8, 8, 8, 8]);
      // The parts and the text start at the same line.
      const lefts = await demo
        .locator(".cf-chat__row:not([data-own]) .cf-chat__text > *")
        .evaluateAll((parts) => parts.map((part) => Math.round(part.getBoundingClientRect().left)));
      expect(new Set(lefts).size).toBe(1);
    });

    test("the last message has space below it", async ({ page }) => {
      await openPage(page, "chat-thread", framework);
      const demo = await showExample(page, "ChatThread/long");
      const thread = demo.getByRole("list", { name: "Project" });
      await expect(thread.locator('[data-message-id="2000"]')).toBeInViewport();
      const end = await thread.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
        const last = [...element.querySelectorAll(".cf-chat__row")].at(-1)!;
        return {
          space: element.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom,
          // Firefox ignores the padding after a sticky element, so an element must make the space.
          element: Number.parseFloat(getComputedStyle(element, "::after").blockSize),
        };
      });
      expect(end.element).toBeGreaterThanOrEqual(12);
      expect(end.space).toBeGreaterThanOrEqual(end.element);
    });

    test("a long conversation loads in both directions and goes to the end", async ({ page }) => {
      await openPage(page, "chat-thread", framework);
      const demo = await showExample(page, "ChatThread/long");
      const thread = demo.getByRole("list", { name: "Project" });
      const row = (id: number) => thread.locator(`[data-message-id="${id}"]`);
      const end = demo.getByRole("button", { name: "Latest messages" });
      await expect(row(2000)).toBeInViewport();
      await expect(end).toBeHidden();

      await thread.focus();
      await page.keyboard.press("ArrowUp");
      await expect(row(2000)).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(row(1999)).toBeFocused();

      // The view stays at the same message while older ones come and the last ones go.
      const position = await thread.evaluate((element) => {
        element.scrollTop = 40;
        const view = element.getBoundingClientRect();
        const rows = [...element.querySelectorAll<HTMLElement>("[data-message-id]")];
        const first = rows.find((item) => item.getBoundingClientRect().top >= view.top)!;
        return { id: Number(first.dataset.messageId), top: first.getBoundingClientRect().top - view.top };
      });
      await expect(row(1881)).toBeAttached();
      await expect(row(2000)).toHaveCount(0);
      const top = () =>
        row(position.id).evaluate(
          (element) =>
            element.getBoundingClientRect().top - element.parentElement!.getBoundingClientRect().top,
        );
      expect(Math.abs((await top()) - position.top)).toBeLessThanOrEqual(1);
      await expect(demo.getByRole("button", { name: /New messages/u })).toBeHidden();

      await end.click();
      await expect(row(2000)).toBeInViewport();
      await expect(end).toBeHidden();
      await expect(thread.locator(".cf-chat__row")).toHaveCount(80);
    });

    test("a thread opens at the first new message", async ({ page }) => {
      await openPage(page, "chat-thread", framework);
      const demo = await showExample(page, "ChatThread/unread");
      await expect(demo.locator(".cf-chat__unread")).toBeInViewport();
      await expect(demo.getByText("Message 12", { exact: true })).not.toBeInViewport();
      await demo.getByRole("button", { name: "Latest messages" }).click();
      await expect(demo.getByText("Message 12", { exact: true })).toBeInViewport();
    });

    test("a press on any place of a row selects the message", async ({ page }) => {
      await openPage(page, "chat-thread", framework);
      const demo = await showExample(page, "ChatThread/selection");
      const jonas = demo.getByRole("checkbox", { name: "Select message: Jonas" });
      await demo.getByText("Thank you.").click({ force: true });
      await expect(jonas).toBeChecked();
      await expect(demo.getByRole("status")).toHaveText("2 selected");
      await jonas.press("Space");
      await expect(demo.getByRole("status")).toHaveText("1 selected");
      const { violations } = await new AxeBuilder({ page })
        .include('[data-example^="ChatThread/"]')
        .analyze();
      expect(violations).toEqual([]);
    });

    test("a composer shows a quote, takes files, and formats text", async ({ page }) => {
      await openPage(page, "message-composer", framework);
      const reply = await showExample(page, "MessageComposer/reply");
      await reply.getByRole("button", { name: "Remove quote" }).press("Enter");
      await expect(reply.getByText("Can you bring the map?")).toBeHidden();

      const files = await showExample(page, "MessageComposer/files");
      await files.getByRole("textbox").evaluate((element) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(["notes"], "Notes.txt"));
        const form = element.closest("form")!;
        form.dispatchEvent(new DragEvent("dragover", { dataTransfer, bubbles: true, cancelable: true }));
        if (form.dataset.dragging !== "true") throw new Error("The composer does not show the files");
        form.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }));
      });
      await expect(files.getByText("Notes.txt")).toBeVisible();
      await files.getByRole("button", { name: "Remove Route.pdf" }).click();
      await expect(files.getByRole("listitem")).toHaveCount(1);

      const formatting = await showExample(page, "MessageComposer/formatting");
      const input = formatting.getByRole("textbox");
      await input.selectText();
      await page.keyboard.press("ControlOrMeta+i");
      await expect(input).toHaveValue("*We start at **eleven**.*");
      await page.keyboard.press("ControlOrMeta+z");
      await expect(input).toHaveValue("We start at **eleven**.");
      const { violations } = await new AxeBuilder({ page })
        .include('[data-example^="MessageComposer/"]')
        .analyze();
      expect(violations).toEqual([]);
    });

    test("an emoji picker works with the keyboard and gives a reaction", async ({ page }) => {
      await openPage(page, "emoji-picker", framework);
      const demo = await showExample(page, "EmojiPicker/basic");
      const item = (name: string) => demo.getByRole("button", { name, exact: true });
      await demo.getByRole("searchbox").focus();
      await page.keyboard.press("ArrowDown");
      await expect(item("Smile")).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(item("Laugh")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(item("Sun")).toBeFocused();
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowUp");
      await expect(demo.getByRole("searchbox")).toBeFocused();
      await page.keyboard.type("forest");
      await expect(item("Smile")).toBeHidden();
      await page.keyboard.press("Tab");
      await expect(item("Tree")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(demo.locator("p[role=status]")).toHaveText("Tree");
      const { violations } = await new AxeBuilder({ page })
        .include('[data-example^="EmojiPicker/"]')
        .analyze();
      expect(violations).toEqual([]);

      await openPage(page, "reactions", framework);
      const reactions = await showExample(page, "Reactions/add");
      await reactions.getByRole("button", { name: "Add a reaction" }).press("Enter");
      await reactions.getByRole("button", { name: "Party" }).click();
      const party = reactions.getByRole("button", { name: "Party 1", pressed: true });
      await expect(party).toBeVisible();
      await party.press("Enter");
      await expect(party).toHaveCount(0);
      await expect(reactions.getByRole("button", { name: "Add a reaction" })).toBeFocused();
      const second = await new AxeBuilder({ page }).include('[data-example^="Reactions/"]').analyze();
      expect(second.violations).toEqual([]);
    });

    test("a poll shows the results after a vote", async ({ page }) => {
      await openPage(page, "poll", framework);
      const demo = await showExample(page, "Poll/basic");
      await demo.getByRole("radio", { name: "Saturday" }).focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expect(demo.getByText("7 votes")).toBeVisible();
      await expect(demo.getByRole("radio", { name: "Saturday 71%" })).toBeChecked();
      const change = demo.getByRole("button", { name: "Change vote" });
      await expect(change).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(demo.getByRole("radio", { name: "Saturday" })).toBeEnabled();
      await expect(demo.getByText("6 votes")).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).include('[data-example^="Poll/"]').analyze();
      expect(violations).toEqual([]);
    });

    test("a voice recorder records, cancels, and reports a missing microphone", async ({ page }) => {
      await stubMicrophone(page);
      await openPage(page, "voice-recorder", framework);
      const demo = await showExample(page, "VoiceRecorder/basic");
      const record = demo.getByRole("button", { name: "Record" });
      await record.press("Enter");
      await expect(demo.getByRole("button", { name: "Cancel" })).toBeFocused();
      const send = demo.getByRole("button", { name: "Send" });
      await expect(send).toBeEnabled();
      await expect
        .poll(() =>
          demo
            .locator("[data-cf-voice-levels] > span")
            .last()
            .evaluate((bar) => Number(bar.style.getPropertyValue("--cf-voice-level"))),
        )
        .toBeGreaterThan(0.1);
      const { violations } = await new AxeBuilder({ page }).include(".cf-voice-recorder").analyze();
      expect(violations).toEqual([]);
      await send.click();
      await expect(demo.locator("audio")).toHaveAttribute("src", /^blob:/u);

      await page.evaluate(() => {
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error("No microphone"));
      });
      await record.click();
      await expect(demo.getByRole("status")).toHaveText("The microphone is not available.");
      await page.keyboard.press("Escape");
      await expect(record).toBeVisible();
    });
  });
}
