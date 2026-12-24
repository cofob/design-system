import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const modifier = "ControlOrMeta";

function text(editor: Locator): Locator {
  return editor.getByRole("textbox");
}

function source(editor: Locator): Locator {
  return editor.locator("textarea");
}

async function paste(target: Locator, data: Record<string, string>): Promise<void> {
  await target.evaluate((element, entries) => {
    const clipboardData = new DataTransfer();
    for (const [type, value] of Object.entries(entries)) clipboardData.setData(type, value);
    element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }));
  }, data);
}

async function openExamples(page: Page, framework: "native" | "react" | "svelte"): Promise<void> {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto("/components/rich-text-editor/");
}

function example(page: Page, id: string): Locator {
  return page.locator(`[data-framework-view]:not([hidden]) [data-example="RichTextEditor/${id}"]`);
}

async function editorOf(page: Page, id: string): Promise<Locator> {
  const editor = example(page, id).locator("[data-cf-rich-text-editor]").first();
  await editor.scrollIntoViewIfNeeded();
  await expect(editor).toHaveAttribute("data-state", "ready");
  return editor;
}

for (const framework of ["native", "react", "svelte"] as const) {
  test.describe(`${framework} RichTextEditor`, () => {
    test.beforeEach(({ page }) => openExamples(page, framework));

    test("converts Markdown syntax while typing", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      await editor.getByText("Note", { exact: true }).click();
      await expect(text(editor)).toBeFocused();
      await expect(text(editor).locator("[data-placeholder]")).toHaveAttribute(
        "data-placeholder",
        "Write a note",
      );
      await page.keyboard.type("## Plan");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Read the **guide** and `npm test`");
      await page.keyboard.press("Enter");
      await page.keyboard.type("- One");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      await page.keyboard.type("Two");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
      await page.keyboard.type("[ ] Task");
      await expect(source(editor)).toHaveValue(
        "## Plan\n\nRead the **guide** and `npm test`\n\n- One\n  - Two\n\n* [ ] Task",
      );
      await expect(editor.getByRole("heading", { name: "Plan", level: 2 })).toBeVisible();
    });

    // ProseMirror does not read the Enter key on Android.
    test("checks a task with the keyboard @desktop-only", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      await text(editor).click();
      await page.keyboard.type("[ ] Task");
      await page.keyboard.press(`${modifier}+Enter`);
      await expect(editor.getByRole("checkbox", { name: "Task" })).toBeChecked();
    });

    test("formats, undoes, and redoes with the keyboard", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      await text(editor).click();
      await page.keyboard.type("word");
      await page.keyboard.press(`${modifier}+a`);
      await page.keyboard.press(`${modifier}+b`);
      await expect(source(editor)).toHaveValue("**word**");
      await expect(editor.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press(`${modifier}+z`);
      await expect(source(editor)).toHaveValue("word");
      await page.keyboard.press(`${modifier}+Shift+z`);
      await expect(source(editor)).toHaveValue("**word**");
    });

    test("moves in the toolbar with arrow keys", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      const toolbar = editor.getByRole("toolbar", { name: "Formatting" });
      await expect(toolbar.locator('[tabindex="0"]')).toHaveCount(1);
      await text(editor).click();
      await page.keyboard.type("word");
      await page.keyboard.press("Shift+Home");
      await page.keyboard.press("Alt+F10");
      await expect(toolbar.getByRole("button", { name: "Undo" })).toBeFocused();
      await page.keyboard.press("End");
      await expect(toolbar.getByRole("button", { name: "Separator" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(toolbar.getByRole("button", { name: "Undo" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await expect(toolbar.getByRole("button", { name: /^Text style/ })).toBeFocused();
      await page.keyboard.press("Enter");
      const menu = editor.getByRole("menu");
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("menuitemradio", { name: "Text", exact: true })).toBeChecked();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(menu).toBeHidden();
      await expect(source(editor)).toHaveValue("# word");
      await expect(toolbar.getByRole("button", { name: "Text style: Heading 1" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(text(editor)).toBeFocused();
    });

    test("lets Tab leave the editor", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      await text(editor).click();
      await page.keyboard.type("Text");
      await page.keyboard.press("Shift+Tab");
      await expect(editor.getByRole("toolbar").locator(":focus")).toHaveCount(1);
      await page.keyboard.press("Tab");
      await expect(text(editor)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(text(editor)).not.toBeFocused();

      await text(editor).click();
      await page.keyboard.press("Enter");
      await page.keyboard.type("- One");
      await page.keyboard.press("Tab");
      await expect(text(editor)).toBeFocused();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Tab");
      await expect(text(editor)).not.toBeFocused();
    });

    test("adds, changes, and removes a link", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      const url = editor.getByRole("textbox", { name: "URL" });
      const content = editor.getByRole("textbox", { name: "Note" });
      await content.click();
      await page.keyboard.type("guide");
      await page.keyboard.press("Shift+Home");
      await page.keyboard.press(`${modifier}+k`);
      await expect(url).toBeFocused();
      await page.keyboard.type("javascript:alert(1)");
      await page.keyboard.press("Enter");
      await expect(editor.getByText("Enter a valid URL.")).toBeVisible();
      await expect(url).toHaveAttribute("aria-invalid", "true");
      await url.fill("example.com");
      await page.keyboard.press("Enter");
      await expect(url).toBeHidden();
      await expect(content).toBeFocused();
      await expect(source(editor)).toHaveValue("[guide](https://example.com)");

      await editor.getByRole("button", { name: "Link" }).click();
      await expect(url).toHaveValue("https://example.com");
      await page.keyboard.press("Escape");
      await expect(content).toBeFocused();
      await page.keyboard.press(`${modifier}+k`);
      await editor.getByRole("button", { name: "Remove" }).click();
      await expect(source(editor)).toHaveValue("guide");
      await expect(content).toBeFocused();
    });

    test("edits a table", async ({ page }) => {
      const editor = await editorOf(page, "basic");
      await text(editor).click();
      await editor.getByRole("button", { name: "Table" }).click();
      await page.getByRole("menuitem", { name: "Insert table" }).click();
      await expect(text(editor)).toBeFocused();
      await page.keyboard.type("a");
      await page.keyboard.press("Tab");
      await page.keyboard.type("b");
      await editor.getByRole("button", { name: "Table" }).click();
      await page.getByRole("menuitem", { name: "Delete column" }).click();
      await expect(editor.getByRole("columnheader")).toHaveCount(2);
      await expect(source(editor)).toHaveValue(/^\| a \| {2}\|\n\| --- \| --- \|/);
    });

    test("cleans pasted content", async ({ page }) => {
      const editor = await editorOf(page, "comment");
      await text(editor).click();
      await paste(text(editor), {
        "text/html":
          '<h2 style="color:red">Title</h2><p onclick="x()"><b>Bold</b> <a href="javascript:x()">link</a></p><img src="x" onerror="x()"><script>x()</script>',
      });
      await expect(source(editor)).toHaveValue("Title\n\n**Bold** link");
      await page.keyboard.press(`${modifier}+a`);
      await paste(text(editor), { "text/plain": "**a**" });
      await expect(source(editor)).toHaveValue("\\*\\*a\\*\\*");

      const all = await editorOf(page, "basic");
      await text(all).click();
      await paste(text(all), { "text/plain": "# Title\n\n1. **a**" });
      await expect(source(all)).toHaveValue("# Title\n\n1. **a**");
    });

    test("validates, submits, and resets with the form", async ({ page }) => {
      const editor = await editorOf(page, "form");
      const form = example(page, "form");
      await form.getByRole("button", { name: "Send" }).click();
      await expect(text(editor)).toBeFocused();
      await expect(text(editor)).toHaveAttribute("aria-invalid", "true");
      await expect(editor.locator(".cf-rich-text-editor__footer [role=alert]")).not.toBeEmpty();
      await page.keyboard.type("Too short");
      await form.getByRole("button", { name: "Send" }).click();
      await expect(form.getByRole("alert").filter({ hasText: "The report is too short." })).toBeVisible();
      await text(editor).click();
      await page.keyboard.press("End");
      await page.keyboard.type(", so I add more text");
      await expect(form.getByRole("alert").filter({ hasText: "The report is too short." })).toBeHidden();
      await expect(editor.getByText("29 of 500 characters")).toBeVisible();
      await form.getByRole("button", { name: "Send" }).click();
      await expect(form.getByText("Sent 29 characters")).toBeVisible();
      await form.getByRole("button", { name: "Reset" }).click();
      await expect(text(editor)).toHaveText("");
      await expect(source(editor)).toHaveValue("");
    });

    test("shows the current Markdown", async ({ page }) => {
      const editor = await editorOf(page, "markdown");
      const output = example(page, "markdown")
        .locator("[data-example-preview] > .cf-stack > pre, pre")
        .first();
      await editor.getByRole("checkbox", { name: "Publish the package" }).click();
      await expect(output).toContainText("- [x] Publish the package");
      await editor.getByRole("heading", { name: "Release plan" }).click();
      // ProseMirror reads the selection shortly after the editor gets focus.
      await page.waitForTimeout(300);
      await page.keyboard.press("Home");
      await page.keyboard.type("New ");
      await page.keyboard.type("release: ");
      await expect(output).toContainText("## New release: Release plan");
      await page.keyboard.press(`${modifier}+z`);
      await expect(output).toContainText("## Release plan");
    });

    test("a small editor stays large enough for touch", async ({ page, isMobile }) => {
      const editor = await editorOf(page, "sizes");
      await expect(editor).toHaveAttribute("data-size", "sm");
      await expect(text(editor)).toHaveCSS("font-size", isMobile ? "16px" : "14px");
    });

    test("runs a custom button and its shortcut", async ({ page }) => {
      const editor = await editorOf(page, "custom-button");
      await text(editor).click();
      await page.keyboard.press(`${modifier}+Shift+d`);
      await expect(source(editor)).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
      await editor.getByRole("button", { name: "Code block" }).click();
      await expect(editor.getByRole("button", { name: "Insert date" })).toBeDisabled();
    });

    test("uploads an image", async ({ page }) => {
      const editor = await editorOf(page, "image-upload");
      await text(editor).click();
      await page.keyboard.type("Photo: ");
      await editor.getByRole("button", { name: "Image" }).click();
      const chooser = page.waitForEvent("filechooser");
      await editor.getByRole("button", { name: "Upload" }).click();
      await (
        await chooser
      ).setFiles({
        name: "photo.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"/>'),
      });
      await expect(editor.getByText("Uploading photo.svg").first()).toBeVisible();
      await expect(editor.getByRole("img", { name: "photo.svg" })).toBeVisible();
      await expect(source(editor)).toHaveValue(/^Photo: !\[photo\.svg\]\(blob:/);
    });

    test("does not edit read-only and disabled text", async ({ page }) => {
      const readOnly = await editorOf(page, "read-only");
      await expect(readOnly.getByRole("toolbar")).toBeHidden();
      await text(readOnly).click();
      await page.keyboard.type("x");
      await expect(text(readOnly)).toHaveAttribute("aria-readonly", "true");
      await expect(source(readOnly)).toHaveValue(/^Read the \*\*terms\*\*/);
      const disabled = await editorOf(page, "disabled");
      await expect(text(disabled)).toHaveAttribute("contenteditable", "false");
      await expect(disabled.getByRole("button", { name: "Bold" })).toBeDisabled();
    });

    test("has no accessibility violations", async ({ page }) => {
      // Two themes with many nodes take more than half of the usual time on a busy computer.
      test.slow();
      const editor = await editorOf(page, "markdown");
      await editorOf(page, "labels");
      await editorOf(page, "markdown");
      await editor.getByRole("button", { name: /^Text style/ }).click();
      await expect(editor.getByRole("menu")).toBeVisible();
      for (const theme of ["light", "dark"]) {
        await page.evaluate((value) => (document.documentElement.dataset.theme = value), theme);
        await page.waitForTimeout(400);
        const { violations } = await new AxeBuilder({ page })
          .include("[data-framework-view]:not([hidden])")
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
      }
    });
  });
}

test("a textarea works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL: baseURL!, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/components/rich-text-editor/");
  const note = page.getByLabel("Note").first();
  await note.fill("**a**");
  await expect(note).toHaveValue("**a**");
  await context.close();
});
