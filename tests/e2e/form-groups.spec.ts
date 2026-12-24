import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["Native", "React", "Svelte"] as const;
type Framework = (typeof frameworks)[number];

/** Opens the component page and returns one of its live examples. */
async function openExample(page: Page, key: string, framework: Framework): Promise<Locator> {
  const slug = key
    .split("/")[0]!
    .replaceAll(/([a-z])([A-Z])/g, "$1-$2")
    .toLowerCase();
  await page.addInitScript(
    (value) => localStorage.setItem("cf-showroom-framework", value),
    framework.toLowerCase(),
  );
  await page.goto(`/components/${slug}/`);
  const example = page.locator(`[data-example="${key}"]:visible`);
  await expect(example).toHaveCount(1);
  await example.scrollIntoViewIfNeeded();
  const island = example.locator("astro-island");
  if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return example;
}

for (const framework of frameworks) {
  test.describe(framework, () => {
    test("Form focuses the invalid field and clears its error on a change", async ({ page }) => {
      const form = await openExample(page, "Form/basic", framework);
      const field = form.getByLabel("Project address");
      await field.focus();
      await page.keyboard.press("Enter");
      await expect(form.getByRole("alert")).toHaveText("Remove the spaces.");
      await expect(field).toBeFocused();
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await expect(field).toHaveAccessibleDescription("Remove the spaces.");
      await page.keyboard.press("End");
      await page.keyboard.type("x");
      await expect(form.getByRole("alert")).toHaveCount(0);
      await expect(field).not.toHaveAttribute("aria-invalid", "true");
      await page.keyboard.press("Enter");
      await expect(form.getByRole("alert")).toHaveText("Remove the spaces.");
    });

    test("Form is busy while it waits for the server", async ({ page }) => {
      const example = await openExample(page, "Form/server", framework);
      const form = example.locator("form");
      await example.getByRole("button", { name: "Create account" }).click();
      await expect(form).toHaveAttribute("aria-busy", "true");
      await expect(example.getByRole("alert")).toHaveText("This address has an account.");
      await expect(form).not.toHaveAttribute("aria-busy", "true");
      await expect(example.getByLabel("Email")).toBeFocused();
    });

    test("Form summary links to the fields and follows the changes", async ({ page }) => {
      const example = await openExample(page, "Form/summary", framework);
      const terms = example.getByLabel("I accept the terms");
      await example.getByRole("link", { name: "Accept the terms." }).press("Enter");
      await expect(terms).toBeFocused();
      await expect(terms).toHaveAccessibleDescription("Accept the terms.");
      await page.keyboard.press("Space");
      await expect(example.getByRole("alert").filter({ hasText: "Accept the terms." })).toHaveCount(0);
      await example.getByLabel("Plan").selectOption("team");
      await example.getByLabel("Nickname").fill("mira2");
      await expect(example.getByRole("alert")).toHaveCount(0);
      await expect(example.getByRole("link", { name: "Accept the terms." })).toHaveCount(0);
    });

    test("ToggleGroup has one tab stop and moves with the keyboard", async ({ page }) => {
      const example = await openExample(page, "ToggleGroup/toolbar", framework);
      const item = (name: string) => example.getByRole("button", { name, exact: true });
      await expect(example.getByRole("toolbar", { name: "Text format" })).toBeVisible();
      await expect(example.locator('button[tabindex="0"]')).toHaveCount(1);
      await item("Bold").focus();
      await page.keyboard.press("ArrowLeft");
      await expect(item("Underline")).toBeFocused();
      await page.keyboard.press("Space");
      await expect(item("Underline")).toHaveAttribute("aria-pressed", "true");
      await expect(item("Bold")).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowRight");
      await expect(item("Italic")).toBeFocused();
      await expect(item("Italic")).toHaveAttribute("tabindex", "0");
      await page.keyboard.press("End");
      await expect(item("Underline")).toBeFocused();
    });

    test("ToggleGroup keeps at most one button pressed and skips disabled buttons", async ({ page }) => {
      const example = await openExample(page, "ToggleGroup/disabled", framework);
      const group = example.getByRole("toolbar", { name: "Channels", exact: true });
      await group.getByRole("button", { name: "Email" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(group.getByRole("button", { name: "Push" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(group.locator('[aria-pressed="true"]')).toHaveText(["Push"]);
      await page.keyboard.press("Enter");
      await expect(group.locator('[aria-pressed="true"]')).toHaveCount(0);
    });

    test("FileUpload shows upload states and retries", async ({ page }) => {
      const example = await openExample(page, "FileUpload/upload", framework);
      await expect(example.getByRole("progressbar", { name: "interview.mp3" })).toHaveAttribute(
        "value",
        "60",
      );
      await expect(example.getByText("Uploaded")).toHaveCount(1);
      await example.getByRole("button", { name: "Retry video.mp4" }).press("Enter");
      await expect(example.getByRole("progressbar")).toHaveCount(2);
      await expect(example.getByLabel("Recordings", { exact: true })).toBeFocused();
      await example.getByRole("button", { name: "Remove notes.txt" }).press("Enter");
      await expect(example.getByRole("listitem")).toHaveCount(2);
      const submitted = await example
        .locator("input[type='file']")
        .evaluate((input: HTMLInputElement) => Array.from(input.files ?? [], (file) => file.name));
      expect(submitted).toEqual(["interview.mp3", "video.mp4"]);
    });

    test("FileUpload accepts pasted and dropped files and checks limits", async ({ page }) => {
      const example = await openExample(page, "FileUpload/limits", framework);
      const input = example.locator("input[type='file']");
      const send = (type: "paste" | "drop", names: string[]) =>
        input.evaluate(
          (element, detail) => {
            const data = new DataTransfer();
            for (const name of detail.names)
              data.items.add(new File(["x"], name, { type: name.endsWith("png") ? "image/png" : "" }));
            const init = { bubbles: true, cancelable: true };
            element.dispatchEvent(
              detail.type === "paste"
                ? new ClipboardEvent("paste", { ...init, clipboardData: data })
                : new DragEvent("drop", { ...init, dataTransfer: data }),
            );
          },
          { type, names },
        );
      await send("paste", ["a.png", "b.txt"]);
      await expect(example.getByRole("listitem")).toHaveCount(1);
      await expect(example.getByRole("alert")).toHaveText("1 file was not accepted.");
      await send("drop", ["b.png", "c.png", "d.png"]);
      await expect(example.getByRole("listitem")).toHaveCount(3);
      await expect(example.getByRole("alert")).toHaveText("Some files exceed the upload limit.");
      await expect(input).toHaveAccessibleDescription("Some files exceed the upload limit.");
    });

    test("FileUpload shows a thumbnail and removes it with its file", async ({ page }) => {
      const example = await openExample(page, "FileUpload/thumbnails", framework);
      const image = example.locator("img");
      await expect(image).toHaveAttribute("src", /^blob:/);
      await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBe(80);
      await example.getByRole("button", { name: "Remove logo.svg" }).click();
      await expect(image).toHaveCount(0);
    });

    for (const component of ["Form", "Fieldset", "ToggleGroup", "FileUpload"]) {
      for (const theme of ["light", "dark"] as const) {
        test(`@a11y ${component} has no axe violations in ${theme}`, async ({ page }) => {
          await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
          const example = await openExample(page, `${component}/basic`, framework);
          await example.evaluate((element) =>
            element.closest("[role='tabpanel']")!.setAttribute("data-axe", ""),
          );
          const { violations } = await new AxeBuilder({ page })
            .include("[data-axe]")
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(violations).toEqual([]);
        });
      }
    }
  });
}
