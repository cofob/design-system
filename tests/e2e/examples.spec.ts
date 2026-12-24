import { readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Route } from "@playwright/test";
import { build } from "vite";

/**
 * Loads each HTML example in a minimal page with the built CSS and controllers. All requests are answered from
 * disk, so the examples run as a consumer runs them, without the showroom. Requires built packages.
 */
const root = new URL("../../", import.meta.url);
const examplesRoot = new URL("apps/showroom/src/examples/", root);
const exampleKeys = readdirSync(examplesRoot)
  .sort()
  .flatMap((name) => {
    const list = JSON.parse(readFileSync(new URL(`${name}/examples.json`, examplesRoot), "utf8")) as Array<{
      id: string;
    }>;
    return list.map(({ id }) => `${name}/${id}`);
  });
const origin = "https://examples.test";
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const importMap = {
  imports: {
    "@cofob/design-system-css": "/packages/design-system-css/dist/index.js",
    "@cofob/design-system-asciinema-player": "/packages/design-system-asciinema-player/dist/index.js",
    "asciinema-player": "/node_modules/asciinema-player/dist/index.js",
    "@cofob/design-system-markdown": "/bundles/design-system-markdown.js",
    "@cofob/design-system-editor": "/bundles/design-system-editor.js",
  },
};
/** Packages with many dependencies are bundled, as a consumer does. */
const bundles = new Map<string, Promise<string>>();

function bundlePackage(name: string): Promise<string> {
  let bundle = bundles.get(name);
  if (!bundle) {
    const entry = fileURLToPath(new URL(`packages/${name}/dist/index.js`, root));
    bundle = build({
      build: {
        lib: { entry, formats: ["es"] },
        rollupOptions: { external: ["@cofob/design-system-css"] },
        write: false,
      },
      configFile: false,
      logLevel: "error",
    }).then((result) => {
      const [output] = [result].flat();
      if (!output || !("output" in output)) throw new Error(`No bundle for ${name}`);
      return output.output[0].code;
    });
    bundles.set(name, bundle);
  }
  return bundle;
}
const packageFile = /^\/(?:packages\/design-system-[a-z-]+\/dist|node_modules\/asciinema-player\/dist)\//;
const contentTypes: Record<string, string> = {
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
};
const placeholderImage =
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#0ea5e9"/></svg>';

function createDocument(name: string, example: string): string {
  const isHeadScript = name.startsWith("ThemeScript/");
  // Only one main landmark is allowed.
  const body = isHeadScript ? "<h1>Field notes</h1>" : example;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>${name}</title>
    <link rel="icon" href="data:," />
    <script type="importmap">${JSON.stringify(importMap)}</script>
    ${isHeadScript ? example : ""}
    <link rel="stylesheet" href="/packages/design-system-css/dist/index.css" />
    <link rel="stylesheet" href="/packages/design-system-asciinema-player/dist/styles.css" />
    <link rel="stylesheet" href="/packages/design-system-markdown/dist/styles.css" />
    <link rel="stylesheet" href="/packages/design-system-editor/dist/styles.css" />
  </head>
  <body>
    ${body.includes("<main") ? body : `<main>${body}</main>`}
    ${
      isHeadScript
        ? ""
        : `<script type="module">
      import { initDesignSystem } from "@cofob/design-system-css";
      initDesignSystem();
      document.body.dataset.ready = "true";
    </script>`
    }
  </body>
</html>`;
}

async function fulfillFromDisk(route: Route, document: string): Promise<void> {
  const { pathname } = new URL(route.request().url());
  const extension = pathname.split(".").pop() ?? "";
  if (pathname === "/") return route.fulfill({ body: document, contentType: "text/html" });
  const bundle = /^\/bundles\/([a-z-]+)\.js$/.exec(pathname)?.[1];
  if (bundle) return route.fulfill({ body: await bundlePackage(bundle), contentType: contentTypes.js! });
  if (packageFile.test(pathname)) {
    return route.fulfill({
      body: await readFile(new URL(`.${pathname}`, root)),
      contentType: contentTypes[extension] ?? "application/octet-stream",
    });
  }
  // The media paths in the examples are placeholders, except the recording.
  if (extension === "webp") return route.fulfill({ body: placeholderImage, contentType: "image/svg+xml" });
  if (extension === "vtt") return route.fulfill({ body: "WEBVTT\n", contentType: "text/vtt" });
  if (["mp3", "mp4", "webm"].includes(extension)) {
    const video = "examples/workspace/static/files/anemometer.webm";
    return route.fulfill({ body: await readFile(new URL(video, root)), contentType: "video/webm" });
  }
  if (["cast", "wav"].includes(extension)) {
    return route.fulfill({
      body: await readFile(new URL(`apps/showroom/public${pathname}`, root)),
      contentType: extension === "wav" ? "audio/wav" : "text/plain",
    });
  }
  return route.fulfill({ status: 404 });
}

async function expectAccessible(page: Page, state: string): Promise<void> {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    // Reduced motion shortens the color transitions to one frame, but does not remove them.
    await page.evaluate(() => new Promise(requestAnimationFrame));
    // Transitions in the hidden content of a closed <details> never finish, so ignore them.
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition)
        .every(({ effect }) => !(effect as KeyframeEffect).target?.checkVisibility()),
    );
    const { violations } = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    const summary = violations.map(
      ({ id, nodes }) => `${id}: ${nodes.map(({ html, failureSummary }) => `${html} ${failureSummary}`)}`,
    );
    expect(summary, `${state}, ${colorScheme}`).toEqual([]);
  }
}

/** Uses the example as a reader does, and leaves overlays open for the second accessibility check. */
const interactions: Record<string, (page: Page) => Promise<void>> = {
  "ThemeProvider/basic": toggleTheme,
  async "ThemeProvider/controlled"(page) {
    await page.getByRole("button", { name: "System theme. Switch to Light theme." }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "light");
    await page.getByRole("button", { name: "Reset theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  },
  "ThemeToggle/basic": toggleTheme,
  async "ThemeToggle/cycle"(page) {
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(page.getByRole("button", { name: "Dark theme" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  },
  async "ThemeToggle/on-change"(page) {
    await page.getByRole("button").click();
    await expect(page.locator("output")).toHaveText("light");
  },
  async "SkipLink/basic"(page) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  },
  async "Select/basic"(page) {
    await page.getByLabel("Region").selectOption({ label: "Asia Pacific" });
    await expect(page.getByLabel("Region")).toHaveValue("ap");
  },
  async "Select/controlled"(page) {
    await page.getByLabel("Order").selectOption("oldest");
    await expect(page.locator("output")).toHaveText("oldest");
  },
  async "Checkbox/basic"(page) {
    await page.getByText("Include archived notes").click();
    await expect(page.getByRole("checkbox", { name: "Include archived notes" })).toBeChecked();
  },
  async "Checkbox/controlled"(page) {
    await page.getByText("I saved the recovery codes").click();
    await expect(page.getByRole("button", { name: "Continue" })).toBeEnabled();
  },
  async "Checkbox/select-all"(page) {
    const all = page.getByRole("checkbox", { name: "All folders" });
    await expect(all).toBeChecked({ indeterminate: true });
    await page.getByText("All folders").click();
    await expect(page.getByRole("checkbox", { name: "Projects" })).toBeChecked();
    await page.getByText("Inbox").click();
    await expect(all).toBeChecked({ indeterminate: true });
  },
  async "Switch/basic"(page) {
    await page.getByText("Build notifications").click();
    await expect(page.getByRole("switch")).toBeChecked();
  },
  async "Switch/controlled"(page) {
    await page.getByText("Show online status").click();
    await expect(page.locator("output")).toHaveText("Hidden");
  },
  async "Switch/saving"(page) {
    await page.getByText("Published").click();
    await expect(page.getByRole("switch", { name: "Saving" })).toBeDisabled();
    await expect(page.getByRole("switch", { name: "Published" })).toBeEnabled();
  },
  async "Radio/basic"(page) {
    await page.getByText("JSON").click();
    await expect(page.getByRole("radio", { name: "JSON" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "CSV" })).not.toBeChecked();
  },
  async "Radio/controlled"(page) {
    await page.getByText("Week").click();
    await expect(page.locator("output")).toHaveText("week");
  },
  async "RadioGroup/basic"(page) {
    await page.getByRole("radio", { name: "Pro" }).focus();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("radio", { name: "Starter" })).toBeChecked();
  },
  async "RadioGroup/controlled"(page) {
    await page.getByText("Hourly").click();
    await expect(page.locator("output")).toHaveText("hourly");
  },
  async "SegmentedControl/basic"(page) {
    await page.getByRole("radio", { name: "List" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Board" })).toBeChecked();
  },
  async "SegmentedControl/controlled"(page) {
    await page.getByRole("radio", { name: "Center" }).check();
    await expect(page.locator("output")).toHaveText("center");
  },
  async "SegmentedControl/filter"(page) {
    await page.getByRole("radio", { name: "Done" }).check();
    await expect(page.getByRole("listitem")).toHaveText("Order chairs");
  },
  async "CheckboxGroup/controlled"(page) {
    await page.getByText("Author", { exact: true }).click();
    await page.getByText("Size", { exact: true }).click();
    await expect(page.locator("output")).toHaveText("date, size");
  },
  async "CheckboxGroup/validation"(page) {
    await page.getByRole("button", { name: "Order" }).click();
    await expect(page.getByRole("group", { name: "Toppings" })).toHaveAccessibleDescription(
      "Select at least one topping.",
    );
  },
  async "NumberField/range"(page) {
    await page.getByRole("spinbutton").fill("80");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("spinbutton")).toHaveValue("1024");
  },
  async "NumberField/step"(page) {
    await page.getByRole("button", { name: "Increase Opacity" }).click();
    await expect(page.getByRole("spinbutton", { name: "Opacity" })).toHaveValue("0.6");
  },
  async "NumberField/controlled"(page) {
    await page.getByRole("button", { name: "Increase Nights" }).click();
    await expect(page.locator("output")).toHaveText("320");
  },
  async "NumberField/table-row"(page) {
    await page.getByRole("button", { name: "Remove one notebook" }).click();
    await expect(page.getByLabel("Notebook quantity")).toHaveValue("0");
  },
  async "CopyButton/labels"(page) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copy email" }).click();
    await expect(page.getByRole("button", { name: "Email copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello@example.com");
  },
  async "CopyButton/state"(page) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copy" }).click();
    await expect(page.locator("output")).toHaveText("copied");
  },
  async "TableOfContents/scroll-area"(page) {
    await page.getByRole("link", { name: "Warranty" }).click();
    await expect(page.locator("output")).toHaveText("warranty");
    await expect(page.getByRole("link", { name: "Warranty" })).toHaveAttribute("aria-current", "location");
  },
  async "CommandPalette/commands"(page) {
    await page.getByRole("button", { name: "Open commands" }).click();
    await page.getByRole("combobox").fill("color");
    await expect(page.getByRole("option")).toHaveText(["Foundations"]);
    await page.getByRole("combobox").fill("");
    await expect(page.getByRole("option")).toHaveCount(3);
  },
  async "CommandPalette/select"(page) {
    await page.getByRole("button", { name: "Change status" }).click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("output")).toHaveText("Done");
    await expect(page.getByRole("button", { name: "Change status" })).toBeFocused();
  },
  async "CommandPalette/shortcut"(page) {
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog")).toBeVisible();
  },
  async "CommandPalette/controlled"(page) {
    await page.getByRole("button", { name: "Change view" }).click();
    await expect(page.locator("#view-state")).toHaveText("Open");
    await page.keyboard.press("Escape");
    await expect(page.locator("#view-state")).toHaveText("Closed");
  },
  async "CommandPalette/labels"(page) {
    await page.getByRole("button", { name: "Assign" }).click();
    await page.getByRole("combobox", { name: "Search people" }).fill("x");
    await expect(page.getByRole("status")).toHaveText("No people found");
  },
  async "Combobox/basic"(page) {
    const input = page.getByRole("combobox", { name: "Framework" });
    await input.fill("sv");
    await expect(page.getByRole("option")).toHaveCount(1);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(input).toHaveValue("Svelte");
    await input.fill("");
    await expect(page.getByRole("listbox")).toBeVisible();
  },
  async "Combobox/form"(page) {
    await page.getByRole("combobox", { name: "Country" }).fill("fin");
    await page.getByRole("option", { name: "Finland" }).click();
    await expect(page.locator('input[name="country"]')).toHaveValue("fi");
  },
  async "Combobox/controlled"(page) {
    await expect(page.getByRole("combobox", { name: "Language" })).toHaveValue("English");
    await page.getByRole("combobox", { name: "Language" }).fill("finn");
    await page.getByRole("option", { name: "Finnish" }).click();
    await expect(page.locator("output")).toHaveText("fi");
  },
  async "Combobox/search"(page) {
    await page.getByRole("combobox", { name: "City" }).fill("ta");
    await expect(page.getByRole("option")).toHaveText(["Tallinn", "Tampere", "Tartu"]);
    await page.getByRole("option", { name: "Tartu" }).click();
    await expect(page.getByRole("combobox", { name: "City" })).toHaveValue("Tartu");
  },
  async "FileUpload/basic"(page) {
    await page.getByLabel("Attachment").setInputFiles({
      name: "notes.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
    await expect(page.getByLabel("Attachment")).toHaveValue(/notes\.pdf$/);
  },
  async "FileUpload/controlled"(page) {
    await page.getByLabel("Logs").setInputFiles([
      { name: "build.log", mimeType: "text/plain", buffer: Buffer.from("ok") },
      { name: "test.log", mimeType: "text/plain", buffer: Buffer.from("ok") },
    ]);
    await expect(page.locator("output")).toHaveText("2");
  },
  async "FileUpload/default-files"(page) {
    await page.getByRole("button", { name: "Delete contract.txt" }).click();
    await expect(page.getByText("contract.txt")).toBeHidden();
  },
  async "Slider/basic"(page) {
    await page.getByLabel("Volume").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("output")).toHaveText("41");
  },
  async "Slider/range"(page) {
    await page.getByLabel("Image quality").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("output")).toHaveText("90%");
  },
  async "Slider/controlled"(page) {
    await page.getByLabel("Font size").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#font-size-sample")).toHaveCSS("font-size", "17px");
  },
  async "VisuallyHidden/focusable"(page) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip filters" })).toBeFocused();
    expect((await page.getByRole("link").boundingBox())?.width).toBeGreaterThan(20);
  },
  async "IconButton/toggle"(page) {
    await page.getByRole("button", { name: "Pin note" }).click();
    await expect(page.getByRole("button", { name: "Pin note", pressed: true })).toBeVisible();
  },
  async "ButtonGroup/selection"(page) {
    await page.getByRole("button", { name: "Board" }).click();
    await expect(page.getByRole("button", { name: "Board", pressed: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "List", pressed: false })).toBeVisible();
  },
  async "ButtonGroup/menu"(page) {
    await page.getByRole("button", { name: "More" }).click();
    await expect(page.getByRole("menuitem", { name: "Schedule" })).toBeVisible();
  },
  async "Field/hint"(page) {
    await expect(page.getByLabel("Start time")).toHaveAccessibleDescription("In your time zone.");
  },
  async "Field/error"(page) {
    await expect(page.getByLabel("Guests")).toHaveAccessibleDescription("Enter a number from 1 to 8.");
  },
  async "TextField/hint"(page) {
    await expect(page.getByLabel("Email")).toHaveAccessibleDescription("We only use this for replies.");
  },
  async "TextField/controlled"(page) {
    await page.getByLabel("Address").fill("release-2");
    await expect(page.locator("output")).toHaveText("release-2");
  },
  async "TextField/validation"(page) {
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByRole("alert")).toHaveText("Enter the code from the email.");
    await expect(page.getByLabel("Code")).toHaveAttribute("aria-invalid", "true");
  },
  async "Textarea/counter"(page) {
    await page.getByLabel("Summary").fill("Menu");
    await expect(page.getByText("4/160")).toBeVisible();
    await page.getByLabel("Summary").fill("a".repeat(150));
    await expect(page.locator("[aria-live]")).toHaveText("Summary characters left: 10");
  },
  async "Captcha/form"(page) {
    await page.getByRole("button", { name: "Verify you are human" }).click();
    await expect(page.getByRole("button", { name: "Verification complete" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
  },
  async "Tag/removable"(page) {
    await page.getByRole("button", { name: "Remove layout" }).click();
    await expect(page.locator(".cf-tag")).toHaveText([/color/, /motion/]);
  },
  async "Tag/input"(page) {
    await page.getByLabel("Add a tag").fill("draft");
    await page.keyboard.press("Enter");
    await expect(page.locator(".cf-tag")).toHaveText([/release/, /draft/]);
    await page.getByRole("button", { name: "Remove release" }).click();
    await expect(page.locator(".cf-tag")).toHaveText([/draft/]);
  },
  async "Alert/dismissible"(page) {
    await page.getByRole("button", { name: "Dismiss saved message" }).click();
    await expect(page.getByRole("status")).toBeHidden();
    await page.getByRole("button", { name: "Show alert" }).click();
    await expect(page.getByRole("status")).toBeVisible();
  },
  async "Alert/form"(page) {
    await page.getByRole("button", { name: "Add domain" }).click();
    await page.getByRole("alert").getByRole("link").click();
    await expect(page.getByLabel("Domain")).toBeFocused();
  },
  async "EmptyState/search"(page) {
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByText("Reading list")).toBeVisible();
    await page.getByLabel("Search notes").fill("plan");
    await expect(page.getByText("Reading list")).toBeHidden();
    await page.getByLabel("Search notes").fill("tax");
    await expect(page.getByText("No note contains “tax”.")).toBeVisible();
  },
  async "CodeBlock/basic"(page) {
    await page.getByRole("button", { name: "Copy code" }).click();
    await expect(page.getByRole("button", { name: "Copied to clipboard" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npm install @cofob/design-system-css",
    );
  },
  async "CodeBlock/labels"(page) {
    await page.locator("[data-cf-copy-button]").click();
    await expect(page.locator("[data-cf-copy-label]")).toHaveText("Variable copied");
  },
  async "CodeBlock/tabs"(page) {
    await page.getByRole("tab", { name: "Svelte" }).click();
    await expect(page.getByText("npm install @cofob/design-system-svelte")).toBeVisible();
    await expect(page.getByText("npm install @cofob/design-system-react")).toBeHidden();
  },
  async "RichTextEditor/basic"(page) {
    const text = page.getByRole("textbox", { name: "Note" });
    await text.click();
    await page.keyboard.type("Read the **guide**");
    await expect(text.locator("strong")).toHaveText("guide");
    await expect(page.locator("#note")).toHaveValue("Read the **guide**");
  },
  async "RichTextEditor/markdown"(page) {
    await page.getByRole("checkbox", { name: "Publish the package" }).click();
    await expect(page.locator("[data-plan-markdown]")).toContainText("- [x] Publish the package");
  },
  async "RichTextEditor/form"(page) {
    const text = page.getByRole("textbox", { name: "Report" });
    await page.getByRole("button", { name: "Send" }).click();
    await expect(text).toBeFocused();
    await page.keyboard.type("Short");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("The report is too short.")).toBeVisible();
    await text.click();
    await page.keyboard.type(" text that is long enough");
    await expect(page.getByText("The report is too short.")).toBeHidden();
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Sent 30 characters")).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(text).toHaveText("");
  },
  async "RichTextEditor/custom-button"(page) {
    await page.getByRole("button", { name: "Insert date" }).click();
    await expect(page.getByRole("textbox", { name: "Journal" })).toHaveText(/^\d{4}-\d{2}-\d{2}$/);
  },
  async "RichTextEditor/image-upload"(page) {
    await page.getByRole("button", { name: "Image" }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Upload" }).click();
    await (
      await chooser
    ).setFiles({ name: "photo.svg", mimeType: "image/svg+xml", buffer: Buffer.from(placeholderImage) });
    await expect(page.getByText("Uploading photo.svg").first()).toBeVisible();
    await expect(page.getByRole("img", { name: "photo.svg" })).toBeVisible();
  },
  async "RichTextEditor/commands"(page) {
    await page.getByRole("button", { name: "Insert template" }).click();
    await expect(page.getByRole("heading", { name: "Result" })).toBeVisible();
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.getByRole("heading", { name: "Result" })).toBeHidden();
  },
  async "RichTextEditor/labels"(page) {
    await page.getByRole("button", { name: "Fett" }).click();
    await page.keyboard.type("Hallo");
    await expect(page.locator("#nachricht")).toHaveValue("**Hallo**");
  },
  async "Markdown/code"(page) {
    await page.getByRole("button", { name: "Copy js code" }).click();
    await expect(page.getByRole("button", { name: "Code copied to clipboard" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'const theme = "dark";\napplyTheme(theme);',
    );
  },
  async "Markdown/contents"(page) {
    await page.getByRole("navigation").getByRole("link", { name: "Configure" }).click();
    await expect(page).toHaveURL(/#guide-configure$/);
    const heading = page.getByRole("heading", { name: "Configure" });
    await expect(heading).toHaveAttribute("id", "guide-configure");
    await heading.hover();
    await expect(page.getByRole("link", { name: "Link to Configure" })).toHaveCSS("opacity", "1");
    await expect(page.locator("#markdown-contents p a")).toHaveAttribute("href", "#guide-install");
  },
  async "Markdown/streaming"(page) {
    await page.getByRole("button", { name: "Stream" }).click();
    await expect(page.locator("#markdown-streaming ol")).toHaveCount(0);
    await expect(page.locator("#markdown-streaming pre")).toContainText("npm run build:site");
  },
  async "Markdown/untrusted"(page) {
    await expect(page.locator("#markdown-untrusted img")).toHaveCount(0);
    await expect(page.locator("#markdown-untrusted a")).toHaveCount(1);
    await expect(page.locator("#markdown-untrusted a")).toHaveAttribute("rel", "nofollow ugc");
  },
  async "Markdown/labels"(page) {
    await expect(page.getByRole("img", { name: "Erledigt" })).toBeVisible();
    await page.getByRole("button", { name: "Kopieren" }).click();
    await expect(page.getByRole("button", { name: "Kopiert" })).toBeVisible();
  },
  async "TerminalCodeBlock/commands"(page) {
    await page.getByRole("button", { name: "Copy command 3" }).click();
    await expect(page.getByRole("button", { name: "Copied to clipboard" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'npm run build -- --mode "production"',
    );
  },
  async "AsciinemaPlayer/basic"(page) {
    await expect(page.locator("#checks-recording")).toHaveAttribute("data-state", "ready");
  },
  async "AsciinemaPlayer/data"(page) {
    await expect(page.locator("#tests-recording")).toContainText("214 tests passed");
  },
  async "AsciinemaPlayer/control"(page) {
    await expect(page.locator("#controlled-recording")).toHaveAttribute("data-state", "ready");
    await page.getByRole("button", { name: "Skip to the end" }).click();
    await expect(page.locator("#controlled-recording")).toContainText("All checks passed.");
  },
  async "AsciinemaPlayer/loading"(page) {
    await expect(page.getByText("Player: Ready")).toBeVisible();
    await expect(page.getByRole("link", { name: "Download the recording" })).toBeHidden();
  },
  async "Table/sort"(page) {
    await page.getByRole("button", { name: "Size" }).click();
    await expect(page.getByRole("columnheader", { name: "Size" })).toHaveAttribute("aria-sort", "descending");
    await expect(page.getByRole("rowheader")).toHaveText(["photo.jpg", "report.pdf", "notes.md"]);
  },
  async "Progress/controlled"(page) {
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByText("Step 2 of 5")).toBeVisible();
    await expect(page.locator("progress")).toHaveJSProperty("value", 2);
  },
  async "Spinner/loading"(page) {
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await expect(page.getByText("Total: 214 notes")).toBeVisible();
  },
  async "Skeleton/loading"(page) {
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect(page.locator(".cf-skeleton")).toBeVisible();
    await expect(page.getByText("Last sync: 2 minutes ago")).toBeVisible();
  },
  async "AudioPlayer/basic"(page) {
    await page.getByRole("button", { name: "Play audio" }).click();
    await expect(page.getByRole("button", { name: "Pause audio" })).toBeVisible();
    await page.getByRole("button", { name: "Pause audio" }).click();
    await page.getByRole("button", { name: "Mute audio" }).click();
    await expect(page.getByRole("button", { name: "Unmute audio" })).toBeVisible();
  },
  async "AudioPlayer/events"(page) {
    await page.getByRole("button", { name: "Play audio" }).click();
    await expect(page.getByText("Finished")).toBeVisible();
  },
  async "AudioPlayer/labels"(page) {
    await page.getByRole("button", { name: "Stummschalten" }).click();
    await expect(page.getByRole("button", { name: "Ton einschalten" })).toBeVisible();
  },
  async "VideoPlayer/basic"(page) {
    await page.locator("[data-cf-video-start]").click();
    await expect(page.locator(".cf-video-player")).toHaveAttribute("data-started", "true");
    await expect(page.locator("video")).not.toHaveAttribute("controls");
    await page.getByRole("button", { name: "Mute video" }).click();
    await expect(page.getByRole("button", { name: "Unmute video" })).toBeVisible();
  },
  async "VideoPlayer/loop"(page) {
    await expect(page.locator(".cf-video-player")).toHaveAttribute("data-muted", "true");
  },
  async "Dialog/confirm"(page) {
    const trigger = page.getByRole("button", { name: "Delete project" });
    const dialog = page.getByRole("dialog", { name: "Delete this project?" });
    await trigger.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(dialog).toBeVisible();
  },
  async "Drawer/footer"(page) {
    const trigger = page.getByRole("button", { name: "Open filters" });
    const drawer = page.getByRole("dialog", { name: "Filters" });
    await trigger.click();
    await drawer.getByRole("button", { name: "Show results" }).click();
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(drawer).toBeVisible();
  },
  async "Dialog/form"(page) {
    await page.getByRole("button", { name: "Rename" }).click();
    await page.getByRole("textbox", { name: "Name" }).fill("Trip notes");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByText("Name: Trip notes")).toBeVisible();
  },
  async "Dialog/menu"(page) {
    await page.getByRole("button", { name: "File actions" }).click();
    await page.getByRole("menuitem", { name: "Show details" }).click();
    await expect(page.getByRole("dialog", { name: "File details" })).toBeVisible();
    await expect(page.getByRole("menu")).toBeHidden();
  },
  async "Dialog/default-open"(page) {
    await page.getByRole("button", { name: "Close dialog" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  },
  async "Popover/basic"(page) {
    const trigger = page.getByRole("button", { name: "Storage details" });
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("link", { name: "Manage storage" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#storage-details")).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(page.locator("#storage-details")).toBeVisible();
  },
  async "Popover/controlled"(page) {
    await page.getByRole("button", { name: "Share" }).click();
    await expect(page.getByText("Open", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Closed", { exact: true })).toBeVisible();
  },
  async "Popover/default-open"(page) {
    await expect(page.locator("#search-tip")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#search-tip")).toBeHidden();
  },
  async "DropdownMenu/basic"(page) {
    await page.getByRole("button", { name: "Note actions" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
  },
  async "DropdownMenu/controlled"(page) {
    await page.getByRole("button", { name: "Sort" }).click();
    await page.getByRole("menuitem", { name: "Oldest" }).click();
    await expect(page.getByText("Closed, selected: oldest")).toBeVisible();
  },
  async "DropdownMenu/default-open"(page) {
    await expect(page.getByRole("menu", { name: "Language" })).toBeVisible();
  },
  async "Pagination/controlled"(page) {
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Page 3" }).click();
    await expect(page.getByText("Page 3 of 3")).toBeVisible();
    await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  },
  async "Stepper/controlled"(page) {
    await page.getByRole("button", { name: "Payment" }).click();
    await expect(page.getByText("Current step: payment")).toBeVisible();
    await expect(page.getByRole("button", { name: "Payment" })).toHaveAttribute("aria-current", "step");
  },
  async "Tabs/basic"(page) {
    await page.getByRole("tab", { name: "Summary" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Logs" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel", { name: "Logs" })).toBeVisible();
    await expect(page.locator("#summary")).toBeHidden();
  },
  async "Tabs/default-value"(page) {
    await expect(page.getByRole("tab", { name: "Yearly" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel", { name: "Yearly" })).toBeVisible();
  },
  async "Tabs/controlled"(page) {
    await page.getByRole("tab", { name: "Week" }).click();
    await expect(page.getByText("Selected: week")).toBeVisible();
  },
  async "Tabs/manual"(page) {
    await page.getByRole("tab", { name: "Traffic" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Errors" })).toHaveAttribute("aria-selected", "false");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tabpanel", { name: "Errors" })).toBeVisible();
  },
  async "Tabs/vertical"(page) {
    await page.getByRole("tab", { name: "Profile" }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("tab", { name: "Security" })).toHaveAttribute("aria-selected", "true");
  },
  async "Accordion/multiple"(page) {
    await page.getByText("Removed", { exact: true }).click();
    await expect(page.locator("details[open]")).toHaveCount(3);
  },
  async "Accordion/controlled"(page) {
    await page.getByText("Returns", { exact: true }).click();
    await expect(page.getByText("Open: returns")).toBeVisible();
  },
  async "Accordion/basic"(page) {
    await page.getByText("Can I export my notes?").click();
    await expect(page.getByText("Yes, as Markdown or HTML.")).toBeVisible();
  },
  async "Tooltip/basic"(page) {
    await page.getByRole("button", { name: "Archive note" }).focus();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await expect(page.getByRole("button")).toHaveAccessibleDescription("Archived notes stay searchable");
  },
  async "Tooltip/delay"(page) {
    await page.getByRole("link", { name: "Status" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("Opens at once");
  },
  async "ToastProvider/tones"(page) {
    for (const name of ["Success", "Warning", "Danger"]) await page.getByRole("button", { name }).click();
    await expect(page.getByRole("alert")).toContainText("Backup failed");
  },
  async "ToastProvider/action"(page) {
    await page.getByRole("button", { name: "Archive note" }).click();
    await expect(page.getByText("Archived", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByText("Active", { exact: true })).toBeVisible();
  },
  async "ToastProvider/basic"(page) {
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status")).toContainText("The new version is live.");
  },
  async "ToastViewport/labels"(page) {
    await page.getByRole("button", { name: "Check connection" }).click();
    const viewport = page.getByRole("region", { name: "Connection messages" });
    await expect(viewport.getByRole("alert")).toContainText("Connection lost");
    await viewport.getByRole("button", { name: "Close message" }).click();
    await expect(viewport.getByRole("alert")).toHaveCount(0);
    await page.getByRole("button", { name: "Check connection" }).click();
  },
  async "Navbar/basic"(page) {
    await expect(page.getByRole("link", { name: "Projects" })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(page.getByRole("link", { name: "Projects" })).toBeHidden();
    await page.locator("[data-cf-navbar-trigger]").click();
    await expect(page.getByRole("link", { name: "Projects" })).toBeVisible();
  },
  async "Navbar/controlled"(page) {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.locator("[data-cf-navbar-trigger]").click();
    await expect(page.getByText("Small screen menu: open")).toBeVisible();
  },
  async "SearchResultCard/search"(page) {
    await page.getByLabel("Search").fill("back");
    await expect(page.getByRole("link", { name: "How I test backups" })).toBeVisible();
    await expect(page.getByRole("link", { name: "How to subset a font" })).toBeHidden();
    await expect(page.locator("mark").first()).toHaveText("back");
  },
  async "AnimatedSticker/basic"(page) {
    await expect(page.getByRole("img", { name: "A mouse straightens its tie" })).toHaveAttribute(
      "data-state",
      "reduced-motion",
    );
  },
  async "AnimatedEmoji/basic"(page) {
    await expect(page.getByRole("img", { name: "heart" })).toHaveAttribute("data-state", "reduced-motion");
  },
  async "AnimatedStickerToggle/controlled"(page) {
    await page.getByText("Sticker motion").click();
    await expect(page.getByText("Off", { exact: true })).toBeVisible();
  },
  async "AnimatedStickerToggle/default-off"(page) {
    await expect(page.getByRole("switch")).not.toBeChecked();
  },
  async "AnimatedStickerToggle/basic"(page) {
    await page.getByText("Animated stickers").click();
    await expect(page.getByRole("switch")).not.toBeChecked();
    await expect(page.locator("html")).toHaveAttribute("data-cf-animated-stickers", "disabled");
  },
  async "TextField/native-validation"(page) {
    await page.getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByLabel("Work email")).toHaveCSS("border-color", "rgb(252, 165, 165)");
  },
  async "DateField/controlled"(page) {
    await page.getByLabel("Check-in").fill("2026-08-20");
    await expect(page.getByLabel("Check-out")).toHaveValue("2026-08-20");
  },
  async "TimeField/controlled"(page) {
    await page.getByLabel("Reminder").fill("07:15");
    await expect(page.locator("output")).toHaveText("Every day at 07:15");
  },
  async "PasswordInput/label"(page) {
    await page.getByRole("button", { name: "Show API key" }).click();
    await expect(page.getByRole("textbox", { name: "API key" })).toHaveValue("cf-example-key");
  },
  async "SearchField/placeholder"(page) {
    await page.getByRole("button", { name: "Clear order search" }).click();
    await expect(page.getByRole("searchbox")).toHaveValue("");
    await expect(page.getByRole("searchbox")).toBeFocused();
  },
  async "SearchField/submit"(page) {
    await page.getByRole("searchbox").fill("tax");
    await page.keyboard.press("Enter");
    await expect(page.locator("output")).toHaveText("Results for tax");
  },
  async "SearchField/filter"(page) {
    await page.getByRole("searchbox").fill("li");
    await expect(page.getByRole("listitem")).toHaveText(["Berlin", "Lisbon"]);
  },
  async "Combobox/multiple"(page) {
    const input = page.getByRole("combobox", { name: "Channels" });
    await input.fill("sla");
    await input.press("Enter");
    await page.getByRole("button", { name: "Remove Email" }).click();
    await expect(page.getByRole("listitem")).toHaveText([/Push/, /Slack/]);
  },
  async "Combobox/multiple-controlled"(page) {
    await page.getByRole("combobox", { name: "Reviewers" }).fill("li");
    await page.getByRole("option", { name: "Linus" }).click();
    await expect(page.locator("output")).toHaveText("2");
  },
  async "Combobox/groups"(page) {
    await page.getByRole("combobox", { name: "Office" }).fill("e");
    await expect(page.getByRole("group", { name: "Asia" }).getByRole("option")).toHaveText(["Seoul"]);
  },
  async "Combobox/search-error"(page) {
    await page.getByRole("combobox", { name: "Person" }).fill("ada");
    await expect(page.getByRole("listbox")).toHaveText("Searching");
    await expect(page.getByRole("listbox")).toHaveText("Search is offline. Try again later.");
  },
  async "Combobox/clearable"(page) {
    await page.getByRole("button", { name: "Clear Size" }).click();
    await expect(page.getByRole("combobox", { name: "Size" })).toHaveValue("");
  },
  async "Combobox/labels"(page) {
    await page.getByRole("combobox", { name: "Farben" }).fill("e");
    await expect(page.locator("[aria-live]")).toHaveText("1 Treffer");
    await page.getByRole("button", { name: "Rot entfernen" }).click();
    await expect(page.locator("[aria-live]")).toHaveText("Rot entfernt");
  },
  async "TagsInput/form"(page) {
    await page.getByRole("textbox", { name: "Skills" }).fill("CSS,");
    await expect(page.getByRole("listitem")).toHaveCount(2);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByRole("listitem")).toHaveCount(1);
  },
  async "TagsInput/validation"(page) {
    await page.getByLabel("Invite people").fill("ada");
    await page.getByLabel("Invite people").press("Enter");
    await expect(page.getByRole("alert")).toHaveText("ada is not an email address.");
  },
  async "TagsInput/max"(page) {
    await page.getByRole("textbox", { name: "Hashtags" }).fill("a, b,");
    await expect(page.getByRole("alert")).toHaveText("Add no more than 3.");
  },
  async "TagsInput/controlled"(page) {
    await page.getByRole("button", { name: "Remove Flour" }).click();
    await expect(page.locator("output")).toHaveText("1");
  },
  async "TagsInput/labels"(page) {
    await page.getByRole("textbox", { name: "Genres" }).fill("Krimi,");
    await expect(page.locator("[aria-live]")).toHaveText("Krimi ist schon vorhanden");
  },
  async "Form/basic"(page) {
    const field = page.getByLabel("Project address");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(field).toBeFocused();
    await expect(field).toHaveAccessibleDescription("Remove the spaces.");
    await page.keyboard.type("notes");
    await expect(page.getByRole("alert")).toHaveCount(0);
  },
  async "Form/summary"(page) {
    await page.getByRole("link", { name: "Select a plan." }).click();
    await expect(page.getByLabel("Plan")).toBeFocused();
  },
  async "ToggleGroup/filter"(page) {
    await page.getByRole("button", { name: "Bugs" }).click();
    await expect(page.locator("#tags-result")).toHaveText("Install guide");
  },
  async "FileUpload/upload"(page) {
    await page.getByRole("button", { name: "Retry video.mp4" }).click();
    await expect(page.getByRole("progressbar", { name: "video.mp4" })).toHaveAttribute("value", "10");
  },
  async "Table/sort"(page) {
    await page.getByRole("button", { name: "Size" }).click();
    await expect(page.getByRole("rowheader")).toHaveText(["notes.md", "report.pdf", "photo.jpg"]);
    await page.getByRole("button", { name: "Size" }).click();
    await expect(page.getByRole("columnheader", { name: "Size" })).toHaveAttribute("aria-sort", "descending");
    await expect(page.getByRole("rowheader")).toHaveText(["photo.jpg", "report.pdf", "notes.md"]);
  },
  async "Table/sort-controlled"(page) {
    await page.getByRole("button", { name: "Minutes" }).click();
    await expect(page.getByRole("rowheader")).toHaveText(["Report", "Import", "Backup"]);
    await page.getByRole("button", { name: "Queue order" }).click();
    await expect(page.getByRole("rowheader")).toHaveText(["Import", "Backup", "Report"]);
    await expect(page.locator("[aria-sort]")).toHaveCount(0);
  },
  async "TableSortHeader/dates"(page) {
    await page.getByRole("button", { name: "Date" }).click();
    await expect(page.getByRole("rowheader")).toHaveText(["1.2", "1.9", "1.10"]);
  },
  async "TableSelection/basic"(page) {
    const all = page.getByRole("checkbox", { name: "Select all files" });
    await expect(all).toBeChecked({ indeterminate: true });
    await all.check();
    await expect(page.getByRole("status")).toHaveText("Rows selected: 3");
  },
  async "TableSelection/actions"(page) {
    await page.getByRole("checkbox", { name: "Select table" }).check();
    await expect(page.getByText("1 selected")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("rowheader")).toHaveText(["search", "upload"]);
    await expect(page.getByRole("status")).toHaveText("Branches selected: 0");
  },
  async "TableCheckbox/form"(page) {
    await page.getByRole("checkbox", { name: "Select all backups" }).check();
    await page.getByRole("button", { name: "Download" }).click();
    await expect(page.locator("#backups-submitted")).toHaveText("Monday, Tuesday");
  },
  async "TableSkeleton/load"(page) {
    await page.getByRole("button", { name: "Show data" }).click();
    await expect(page.getByRole("rowheader")).toHaveText(["June", "July"]);
  },
  async "UptimeBar/days"(page) {
    await page.getByRole("slider", { name: "Website" }).focus();
    await page.keyboard.press("Home");
    await expect(page.locator(".cf-uptime-bar__detail")).toHaveText("Sep 1, 2026: No data");
  },
  async "RelativeTime/locale"(page) {
    await expect(page.locator("time")).toHaveText(/^vor \d+ Jahren$/);
    await expect(page.locator("time")).toHaveAttribute("title", "14. März 2020, 10:26 MEZ");
  },
  async "List/actions"(page) {
    await page.getByRole("button", { name: "Remove Alan Turing" }).click();
    await expect(page.getByRole("listitem")).toHaveCount(1);
  },
  async "Disclosure/basic"(page) {
    await page.getByText("System requirements").click();
    await expect(page.getByText("Node.js 24 and 2 GB of memory.")).toBeVisible();
  },
  async "Disclosure/controlled"(page) {
    await page.getByRole("button", { name: "Show log" }).click();
    await expect(page.getByText("Built 42 pages in 3 seconds.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide log" })).toBeVisible();
  },
  async "Lightbox/captions"(page) {
    await page.getByRole("link", { name: "Fir trees in a row" }).click();
    await page.getByRole("button", { name: "Next image" }).click();
    await expect(page.getByRole("dialog").getByText("The ridge at sunset")).toBeVisible();
  },
  async "Lightbox/controlled"(page) {
    await page.getByRole("button", { name: "View photos" }).click();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByText("Open image: none")).toBeVisible();
    await page.getByRole("link", { name: "Green hills under a blue sky" }).click();
    await expect(page.getByText("Open image: 2")).toBeVisible();
  },
  async "Lightbox/labels"(page) {
    await page.getByRole("link", { name: "Tannen" }).click();
    await expect(page.getByRole("dialog", { name: "Bildansicht" })).toContainText("2 / 2");
  },
  async "Sidebar/collapsible"(page) {
    await page.getByText("Reference").click();
    await expect(page.getByRole("link", { name: "Tokens" })).toBeVisible();
  },
  async "Sidebar/labels"(page) {
    await page.setViewportSize({ width: 360, height: 700 });
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Settings" }).getByRole("link")).toHaveCount(2);
  },
  async "CommandPalette/pages"(page) {
    await page.getByRole("button", { name: "Preferences" }).click();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("option")).toHaveText(["Light", "Dark"]);
  },
  async "CommandPalette/search"(page) {
    await page.getByRole("button", { name: "Find people" }).click();
    await page.keyboard.type("anna");
    await expect(page.getByRole("option")).toHaveText(["Anna Berg"]);
  },
  async "ConfirmDialog/danger"(page) {
    await page.getByRole("button", { name: "Delete project" }).click();
    await expect(page.getByRole("button", { name: "Keep project" })).toBeFocused();
  },
  async "ConfirmDialog/error"(page) {
    await page.getByRole("button", { name: "Transfer project" }).click();
    await page.getByRole("button", { name: "Transfer", exact: true }).click();
    await expect(page.getByRole("alert")).toHaveText("The new owner has no account.");
  },
  async "ConfirmDialog/from-code"(page) {
    await page.getByRole("button", { name: "Discard draft" }).click();
    await page.getByRole("button", { name: "Discard", exact: true }).click();
    await expect(page.getByText("Draft discarded")).toBeVisible();
  },
  async "ConfirmDialog/controlled"(page) {
    await page.getByRole("button", { name: "Archive" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText("Archived")).toBeVisible();
  },
  async "ConfirmDialog/default-open"(page) {
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("alertdialog")).toBeHidden();
  },
  async "Dialog/long-content"(page) {
    await page.getByRole("button", { name: "Releases" }).click();
    await expect(page.getByRole("button", { name: "Done" })).toBeInViewport();
  },
  async "DropdownMenu/groups"(page) {
    await page.getByRole("button", { name: "File" }).click();
    await expect(page.getByRole("group", { name: "Export" })).toBeVisible();
  },
  async "DropdownMenu/checkbox"(page) {
    await page.getByRole("button", { name: "Columns" }).click();
    await page.getByRole("menuitemcheckbox", { name: "Owner" }).click();
    await expect(page.getByText("Visible columns: size, owner")).toBeVisible();
    await expect(page.getByRole("menu")).toBeVisible();
  },
  async "DropdownMenu/radio"(page) {
    await page.getByRole("button", { name: "View" }).click();
    await page.getByRole("menuitemradio", { name: "Comfortable" }).click();
    await expect(page.getByText("Density: comfortable")).toBeVisible();
  },
  async "ChatThread/status"(page) {
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(page.locator(".cf-chat__status").last()).toHaveAttribute("data-status", "sent");
  },
  async "ChatThread/scrollable"(page) {
    const thread = page.getByRole("list", { name: "Test run" });
    await thread.focus();
    await page.keyboard.press("Home");
    await expect.poll(() => thread.evaluate((element) => element.scrollTop)).toBe(0);
    await page.getByRole("button", { name: "Receive a message" }).click();
    await expect(page.getByRole("button", { name: "New messages 1" })).toBeVisible();
  },
  async "ChatThread/composer"(page) {
    await page.getByRole("textbox").fill("Order 12");
    await page.getByRole("textbox").press("Enter");
    await expect(page.getByText("Mira is typing")).toBeVisible();
    await expect(page.getByText("Thank you. I will check it.", { exact: true })).toBeVisible();
  },
  async "MessageComposer/basic"(page) {
    await page.getByRole("textbox").fill("Hi");
    await page.getByRole("textbox").press("Enter");
    await expect(page.locator("#basic-sent")).toHaveText("Hi");
    await expect(page.getByRole("textbox")).toHaveValue("");
  },
  async "MessageComposer/async"(page) {
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByRole("textbox")).toHaveValue("I will be late.");
  },
  async "MessageComposer/controlled"(page) {
    await page.getByRole("button", { name: "Use a template" }).click();
    await expect(page.locator("#answer-length")).toHaveText("16");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.locator("#answer-length")).toHaveText("0");
  },
  async "MessageComposer/actions"(page) {
    await page.getByRole("button", { name: "Add a smile" }).click();
    await expect(page.getByRole("textbox")).toHaveValue("🙂");
  },
  async "Alert/banner"(page) {
    await page.getByRole("button", { name: "Dismiss banner" }).click();
    await page.getByRole("button", { name: "Show banner" }).click();
    await expect(page.getByRole("status")).toBeVisible();
  },
  async "ToastProvider/promise"(page) {
    await page.getByRole("button", { name: "Publish site" }).click();
    await page.getByRole("button", { name: "Import notes" }).click();
    await expect(page.getByRole("status")).toHaveText([/Publishing the site/, /Importing notes/]);
    await expect(page.getByText("12 pages published")).toBeVisible();
    await expect(page.getByRole("alert")).toContainText("The file is empty.");
  },
  async "ToastProvider/update"(page) {
    await page.getByRole("button", { name: "Upload photos" }).click();
    await expect(page.getByRole("status")).toContainText("2 of 3");
    await expect(page.getByRole("status")).toHaveText(/^Photos uploaded/);
  },
  async "ChatThread/selection"(page) {
    await page.getByRole("checkbox", { name: "Select message: Jonas" }).check();
    await expect(page.getByRole("status")).toHaveText("2 selected");
  },
  async "ChatThread/long"(page) {
    const thread = page.locator("ol");
    await expect(page.getByText("Message 2000", { exact: true })).toBeInViewport();
    await thread.evaluate((element) => (element.scrollTop = 0));
    await expect(page.locator('[data-message-id="1881"]')).toBeAttached();
    await page.getByRole("button", { name: "Latest messages" }).click();
    await expect(page.getByText("Message 2000", { exact: true })).toBeInViewport();
    await expect(page.locator(".cf-chat__row")).toHaveCount(80);
  },
  async "MessageComposer/reply"(page) {
    await page.getByRole("button", { name: "Remove quote" }).click();
    await expect(page.getByText("Can you bring the map?")).toBeHidden();
  },
  async "MessageComposer/files"(page) {
    await page.getByRole("textbox").evaluate((element) => {
      const clipboardData = new DataTransfer();
      clipboardData.items.add(new File(["notes"], "Notes.txt"));
      element.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    });
    await expect(page.getByText("Notes.txt")).toBeVisible();
    await page.getByRole("button", { name: "Remove Route.pdf" }).click();
    await expect(page.getByRole("listitem")).toHaveCount(1);
  },
  async "MessageComposer/formatting"(page) {
    const input = page.getByRole("textbox");
    await input.selectText();
    await page.keyboard.press("ControlOrMeta+i");
    await expect(input).toHaveValue("*We start at **eleven**.*");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(input).toHaveValue("We start at **eleven**.");
  },
  async "MessageQuote/buttons"(page) {
    await page.getByRole("button", { name: "Ada Photo" }).click();
    await expect(page.getByRole("status")).toHaveText("Opened");
    await page.getByRole("button", { name: "Cancel the answer" }).click();
    await expect(page.getByRole("status")).toHaveText("Removed");
  },
  async "Reactions/basic"(page) {
    await page.getByRole("button", { name: "Thumbs up 3" }).click();
    await expect(page.getByRole("button", { name: "Thumbs up 2", pressed: false })).toBeVisible();
  },
  async "Reactions/add"(page) {
    await page.getByRole("button", { name: "Add a reaction" }).click();
    await page.getByRole("button", { name: "Party" }).click();
    await expect(page.getByRole("button", { name: "Party 1", pressed: true })).toBeVisible();
  },
  async "Poll/controlled"(page) {
    await page.getByRole("radio", { name: "Tee" }).check();
    await page.getByRole("button", { name: "Abstimmen" }).click();
    await expect(page.getByRole("status")).toHaveText("Vote: tee");
    await expect(page.getByText("Stimmen: 8")).toBeVisible();
    await page.getByRole("button", { name: "Stimme ändern" }).click();
    await expect(page.getByRole("radio", { name: "Tee" })).toBeEnabled();
  },
  async "AttachmentList/upload"(page) {
    await page.getByRole("button", { name: "Upload Minutes.docx again" }).click();
    await expect(page.getByRole("progressbar", { name: "Minutes.docx" })).toBeVisible();
    await page.getByRole("button", { name: "Do not send Plan.zip" }).click();
    await expect(page.getByRole("listitem")).toHaveCount(1);
  },
  async "EmojiPicker/basic"(page) {
    await page.getByRole("searchbox").fill("forest");
    await page.keyboard.press("Enter");
    await expect(page.locator("#people-chosen")).toHaveText("Tree");
  },
  async "VoiceRecorder/basic"(page) {
    await page.evaluate(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error("No microphone"));
    });
    await page.getByRole("button", { name: "Record" }).click();
    await expect(page.getByRole("status")).toHaveText("The microphone is not available.");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Record" })).toBeFocused();
  },
  async "LineChart/gaps"(page) {
    await page.getByRole("slider").focus();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("listitem")).toHaveText(/Bridge\s+No measurement/u);
  },
  async "FieldList/form"(page) {
    await page.getByRole("button", { name: "Add guest" }).click();
    await page.keyboard.type("Noor");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.locator("#guests-sent")).toContainText("guests.1.name=Noor");
  },
  async "Board/basic"(page) {
    await page.getByRole("button", { name: "Move Buy a tent" }).click();
    await page.getByRole("menuitem", { name: "To Done" }).click();
    await expect(page.getByRole("list", { name: "Done" })).toContainText("Buy a tent");
  },
  async "MessageComposer/suggestions"(page) {
    await page.getByRole("textbox").pressSequentially("@bo");
    await page.getByRole("option").click();
    await expect(page.getByRole("textbox")).toHaveValue("@Bo ");
  },
  async "Tree/move-menu"(page) {
    await page.getByRole("button", { name: "Move" }).click();
    await page.getByRole("menuitem", { name: "Move up" }).click();
    await expect(page.getByRole("treeitem").nth(1)).toHaveText("Song");
  },
  async "Log/new-lines"(page) {
    await page.getByRole("button", { name: "Copy a file" }).click();
    await expect(page.getByRole("listitem")).toHaveCount(13);
    await expect(page.getByText("Copied file 13", { exact: true })).toBeInViewport();
  },
  async "Calendar/content"(page) {
    await page.getByRole("button", { name: "Tuesday, July 14, 2026 1 h 45 min" }).click();
    await expect(page.locator("[data-date='2026-07-14']")).toHaveAttribute("aria-pressed", "true");
  },
  async "Calendar/controlled"(page) {
    await page.getByRole("button", { name: "Next month" }).click();
    await page.locator("[data-date='2026-08-05']").click();
    await expect(page.getByText("Day 2026-08-05, month 2026-08")).toBeVisible();
    await page.getByRole("button", { name: "Show 14 July" }).click();
    await expect(page.locator("[data-date='2026-07-14']")).toHaveAttribute("aria-pressed", "true");
  },
  async "Tabs/sync"(page) {
    await page.getByRole("tab", { name: "pnpm", exact: true }).first().click();
    await expect(page.getByRole("tab", { name: "pnpm", exact: true, selected: true })).toHaveCount(2);
  },
  async "NumberField/unit"(page) {
    await page.getByRole("button", { name: "Increase Angle" }).click();
    await expect(page.getByRole("spinbutton", { name: "Angle" })).toHaveAttribute("aria-valuetext", "60°");
  },
  async "NumberField/calculate"(page) {
    await page.getByRole("spinbutton").fill("960/7");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("spinbutton")).toHaveValue("137.14");
  },
  async "ColorField/form"(page) {
    await page.locator("#brand-color").fill("#0AF");
    await page.keyboard.press("Tab");
    await expect(page.locator("input[type=color]")).toHaveValue("#00aaff");
  },
  async "Tree/multiple"(page) {
    await page.getByRole("treeitem", { name: "Drafts" }).click();
    await expect(page.locator("#folders-selected")).toHaveText("drafts");
  },
  async "Tree/expanded"(page) {
    await page.getByRole("button", { name: "Open all" }).click();
    await expect(page.getByRole("treeitem", { name: "Tokyo" })).toBeVisible();
    await page.getByRole("button", { name: "Close all" }).click();
    await expect(page.getByRole("treeitem", { name: "Tokyo" })).toBeHidden();
  },
  async "Tree/actions"(page) {
    await page.getByRole("button", { name: "Show Wheels" }).click();
    await expect(page.getByRole("button", { name: "Hide Wheels" })).toBeVisible();
  },
  async "Listbox/history"(page) {
    await page.getByRole("option", { name: "Delete lamp" }).click();
    await expect(page.locator('[data-muted="true"]')).toHaveCount(0);
  },
  async "Splitter/saved"(page) {
    await page.getByRole("separator", { name: "Outline" }).press("ArrowRight");
    await expect(page.getByText("Saved:")).toHaveText('Saved: {"outline":156}');
  },
  async "Splitter/controlled"(page) {
    const line = page.getByRole("separator", { name: "Chats" });
    await line.press("ArrowRight");
    await expect(line).toHaveAttribute("aria-valuenow", "176");
    await page.getByRole("button", { name: "Reset sizes" }).click();
    await expect(line).toHaveAttribute("aria-valuenow", "160");
  },
  async "Panel/list"(page) {
    await page.getByRole("searchbox", { name: "Search pages" }).fill("OT");
    await expect(page.getByRole("listitem")).toHaveText("photos.md");
    await expect(page.getByRole("group", { name: "Status" })).toHaveText("1 pages");
  },
  async "ContextMenu/basic"(page) {
    await page.getByRole("button", { name: "report.pdf" }).click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  },
  async "ContextMenu/groups"(page) {
    await page.getByRole("button", { name: "Shopping list" }).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Move to" }).click();
    await expect(page.getByRole("menuitem", { name: "Home" })).toBeVisible();
  },
  async "ContextMenu/position"(page) {
    await page.getByRole("group", { name: "Map" }).click({ button: "right" });
    await expect(page.getByText("Open")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText("Closed")).toBeVisible();
    await page.getByRole("group", { name: "Map" }).click({ button: "right" });
  },
  async "ContextMenu/rows"(page) {
    await page.getByRole("link", { name: "budget.csv" }).click({ button: "right" });
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeDisabled();
    await page.getByRole("menuitem", { name: "Download budget.csv" }).click();
    await expect(page.locator("#row-status")).toHaveText("download: budget.csv");
  },
  async "DropdownMenu/submenu"(page) {
    await page.getByRole("button", { name: "Share" }).click();
    await page.getByRole("menuitem", { name: "Export" }).click();
    await expect(page.getByRole("menuitem", { name: "PDF" })).toBeVisible();
  },
  async "IconButton/tooltip"(page) {
    await page.getByRole("button", { name: "Duplicate" }).hover();
    await expect(page.locator(".cf-button-tooltip")).toHaveText("DuplicateCtrl+D");
  },
  async "MenuBar/basic"(page) {
    await page.getByRole("menuitem", { name: "File" }).click();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("menuitem", { name: "Undo" })).toBeFocused();
  },
  async "MenuBar/features"(page) {
    await page.getByRole("menuitem", { name: "View" }).click();
    await page.getByRole("menuitemcheckbox", { name: "Grid" }).click();
    await expect(page.getByRole("menuitemcheckbox", { name: "Grid", includeHidden: true })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await page.getByRole("menuitem", { name: "File" }).click();
    await page.getByRole("menuitem", { name: "Export" }).click();
    await expect(page.getByRole("menuitem", { name: "PNG" })).toBeVisible();
  },
};

async function toggleTheme(page: Page): Promise<void> {
  await page.getByRole("button", { name: "System theme. Switch to Light theme." }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "light");
  const next = page.getByRole("button", { name: "Light theme. Switch to Dark theme." });
  await next.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
}

test.describe("HTML examples", () => {
  test.skip(({ isMobile }) => isMobile, "The examples do not depend on the device.");

  for (const name of exampleKeys) {
    test(`${name} works outside the showroom`, async ({ context, page }) => {
      const example = await readFile(new URL(`${name}.html`, examplesRoot), "utf8");
      const problems: string[] = [];
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) problems.push(message.text());
      });
      page.on("pageerror", (error) => problems.push(error.message));
      await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
      await page.route("**/*", (route) => fulfillFromDisk(route, createDocument(name, example)));
      await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
      await page.goto(origin);
      if (name.startsWith("ThemeScript/")) {
        const preference = name === "ThemeScript/storage-key" ? "dark" : "system";
        await expect(page.locator("html")).toHaveAttribute("data-theme-preference", preference);
      } else {
        await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
      }

      await expectAccessible(page, "initial state");
      const interact = interactions[name];
      if (interact) {
        await interact(page);
        await expectAccessible(page, "after the interaction");
      }
      expect(problems).toEqual([]);
    });
  }
});
