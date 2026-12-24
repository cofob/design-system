import { readdirSync, readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect as baseExpect, test, type Locator, type Page } from "@playwright/test";

// The first run of an example loads a compiler.
const expect = baseExpect.configure({ timeout: 15_000 });

const examplesRoot = new URL("../../apps/showroom/src/examples/", import.meta.url);
const components = readdirSync(examplesRoot).sort();
const frameworks = ["native", "react", "svelte"] as const;
type Framework = (typeof frameworks)[number];

const slugOf = (component: string) => component.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

async function expectHydrated(page: Page): Promise<void> {
  await expect(page.locator("[data-framework-view]:visible astro-island[ssr]")).toHaveCount(0);
}

async function openPage(page: Page, component: string, framework: Framework): Promise<void> {
  await page.addInitScript((value) => {
    if (!localStorage.getItem("cf-showroom-framework")) localStorage.setItem("cf-showroom-framework", value);
  }, framework);
  await page.goto(`/components/${slugOf(component)}/`);
  // The islands of React and Svelte start when the browser is idle.
  await expectHydrated(page);
}

/**
 * Reads the previews without generated IDs. The wrapper of the preview and the comments of the frameworks do
 * not count.
 */
async function readPreviews(page: Page): Promise<Record<string, string>> {
  return page.locator("[data-framework-view]:visible [data-example]").evaluateAll((sections) => {
    const read = (preview: Element): string => {
      const root = preview.querySelector("astro-island, .astro-live-host") ?? preview;
      const ids = new Map([...root.querySelectorAll("[id]")].map(({ id }, index) => [id, `id-${index}`]));
      const lines: string[] = [];
      const readAttributes = (element: HTMLElement): string[] => {
        // The server writes these as attributes, and a client sets the properties.
        const names = ["checked", "indeterminate", "muted", "selected", "value"];
        const attributes = [...element.attributes]
          .filter(({ name }) => !names.includes(name))
          // The current section and the size of the recording change with the scroll position and the time.
          .filter(({ value }) => value !== "location")
          .filter(({ name }) => name !== "style" || !element.closest(".cf-asciinema-player"))
          .map(({ name, value }) => {
            const text = name === "style" ? element.style.cssText : value;
            const known = text
              .replaceAll(/anchor-\d+/g, "anchor")
              .replace(/^blob:.*/, "blob:")
              .replace(/^(?:cf-[a-z-]+-)?(?:_r\w*_|s\d+-s\d+|c\d+)$/, "generated")
              .split(" ")
              .map((part) => ids.get(part) ?? (part.startsWith("#") ? `#${ids.get(part.slice(1))}` : part));
            return `${name}="${known.join(" ")}"`;
          });
        if (element.matches("input, select, textarea")) {
          const properties = element as HTMLElement & Record<string, unknown>;
          for (const name of names) attributes.push(`${name}=${String(properties[name] ?? false)}`);
        }
        return attributes.sort();
      };
      const visit = (parent: Element, depth: number) => {
        let text = "";
        const endText = () => {
          const line = text.replaceAll(/\s+/g, " ").trim();
          if (line) lines.push(" ".repeat(depth) + line);
          text = "";
        };
        for (const node of parent.childNodes) {
          if (node instanceof Text) text += node.data;
          // Only a server renders the content of noscript.
          else if (node instanceof Element && node.localName !== "noscript") {
            endText();
            lines.push(
              `${" ".repeat(depth)}<${[node.localName, ...readAttributes(node as HTMLElement)].join(" ")}>`,
            );
            visit(node, depth + 1);
          }
        }
        endText();
      };
      visit(root, 0);
      return lines.join("\n");
    };
    return Object.fromEntries(
      sections.flatMap((section) => {
        const preview = section.querySelector("[data-live-preview]");
        return preview ? [[(section as HTMLElement).dataset.example!, read(preview)]] : [];
      }),
    );
  });
}

/** Names the first line that differs in each example. */
function differences(before: Record<string, string>, after: Record<string, string>): string[] {
  return Object.entries(before).flatMap(([key, html]) => {
    if (html === after[key]) return [];
    const old = html.split("\n");
    const lines = (after[key] ?? "").split("\n");
    const index = old.findIndex((line, position) => line !== lines[position]);
    const at = index === -1 ? old.length : index;
    return [`${key}, line ${at}\n  static: ${old[at]?.trim()}\n  live:   ${lines[at]?.trim()}`];
  });
}

test.describe("unchanged code gives the static preview", { tag: "@desktop-only" }, () => {
  for (const component of components) {
    const list = JSON.parse(readFileSync(new URL(`${component}/examples.json`, examplesRoot), "utf8")) as {
      live?: boolean;
    }[];
    if (list.every(({ live }) => live === false)) continue;
    for (const framework of frameworks) {
      test(`${component} in ${framework}`, async ({ page }) => {
        const failures: string[] = [];
        page.on("pageerror", (error) => failures.push(error.message));
        await openPage(page, component, framework);
        // Scripts, media, and recordings need a moment to load.
        await page.waitForLoadState("networkidle");
        let before = await readPreviews(page);
        await expect
          .poll(async () => {
            const last = before;
            await page.waitForTimeout(150);
            before = await readPreviews(page);
            return differences(last, before);
          })
          .toEqual([]);

        const editors = page.locator("[data-framework-view]:visible [data-live-code] textarea");
        const count = await editors.count();
        expect(count).toBe(Object.keys(before).length);
        for (let index = 0; index < count; index += 1) await editors.nth(index).dispatchEvent("input");
        const blocks = page.locator("[data-framework-view]:visible [data-live-code]");
        await expect
          .poll(() =>
            blocks.evaluateAll((all) => all.map((block) => (block as HTMLElement).dataset.liveState)),
          )
          .toEqual(Array.from({ length: count }, () => "ready"));
        await expect.poll(async () => differences(before, await readPreviews(page))).toEqual([]);
        expect(failures).toEqual([]);
      });
    }
  }
});

const example = (page: Page, key: string) => {
  const section = page.locator(`[data-framework-view]:visible [data-example="${key}"]`);
  return {
    section,
    editor: section.locator("[data-live-code] textarea"),
    code: section.locator("[data-live-code] pre code"),
    preview: section.locator("[data-live-preview]"),
    error: section.locator("[data-live-error]"),
    reset: section.getByRole("button", { name: /^Reset / }),
    copy: section
      .locator("[data-live-code] > .cf-code-block__toolbar")
      .getByRole("button", { name: /^Copy / }),
  };
};

async function replaceCode(editor: Locator, from: string, to: string): Promise<void> {
  const code = await editor.inputValue();
  expect(code).toContain(from);
  await editor.fill(code.replace(from, to));
}

const syntaxErrors: Record<Framework, { from: string; to: string; error: RegExp }> = {
  native: {
    from: "</script>",
    to: "  const broken = ;\n</script>",
    error: /^Line \d+: .+/,
  },
  react: { from: "useState(", to: "useState((", error: /^Line \d+: .+/ },
  svelte: { from: "$state(", to: "$state((", error: /^Line \d+: .+/ },
};

for (const framework of frameworks) {
  test.describe(`editing ${framework}`, () => {
    test("applies a change, resets, and copies the changed code", async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) },
        });
      });
      await openPage(page, "Button", framework);
      const { editor, code, preview, reset, copy } = example(page, "Button/basic");
      const before = await editor.inputValue();
      const text = (await preview.locator("button").first().innerText()).trim();
      await expect(reset).toBeHidden();

      await replaceCode(editor, text, "Send it now");
      await expect(preview.getByRole("button", { name: "Send it now" })).toBeVisible();
      await expect(code).toHaveText((await editor.inputValue()).trim(), { useInnerText: false });
      await copy.click();
      expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(
        await editor.inputValue(),
      );

      await reset.click();
      await expect(editor).toBeFocused();
      await expect(editor).toHaveValue(before);
      await expect(reset).toBeHidden();
      await expect(preview.getByRole("button", { name: text }).first()).toBeVisible();
      await expect(preview.getByRole("button", { name: "Send it now" })).toHaveCount(0);
    });

    test("keeps the preview during an error and shows the line", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await openPage(page, "Select", framework);
      const { editor, preview, error } = example(page, "Select/controlled");
      const { from, to, error: message } = syntaxErrors[framework];
      const before = await editor.inputValue();
      await preview.getByRole("combobox").selectOption("oldest");
      await editor.fill(before.replace(from, to));
      await expect(error).toHaveText(message);
      const line = Number(/\d+/.exec(await error.innerText())![0]);
      expect(before.replace(from, to).split("\n").length).toBeGreaterThanOrEqual(line);
      await expect(editor).toHaveAttribute("aria-invalid", "true");
      await expect(preview.getByRole("combobox")).toHaveValue("oldest");

      await editor.fill(before);
      await expect(error).toBeEmpty();
      await expect(editor).toHaveAttribute("aria-invalid", "false");
      await expect(preview.getByRole("combobox")).not.toHaveValue("oldest");
      expect(pageErrors).toEqual([]);
    });
  });
}

const runtime = {
  native: {
    now: '<p>New</p>\n<script type="module">\n  missing();\n</script>',
    later:
      '<button class="cf-button" id="fail">Fail</button>\n<script type="module">\n  document.querySelector("#fail").addEventListener("click", () => {\n    missing();\n  });\n</script>',
  },
  react: {
    now: "export function Example() {\n  return <p>{missing}</p>;\n}",
    later:
      'import { useState } from "react";\nexport function Example() {\n  const [failed, setFailed] = useState(false);\n  if (failed)\n    missing();\n  return <button onClick={() => setFailed(true)}>Fail</button>;\n}',
  },
  svelte: {
    now: "<script>\n  const text = missing;\n</script>\n<p>{text}</p>",
    later:
      '<script>\n  import { onMount } from "svelte";\n  onMount(() => {});\n  function fail() {\n    missing();\n  }\n</script>\n<button onclick={fail}>Fail</button>',
  },
};
const laterLine = { native: 4, react: 5, svelte: 5 };

for (const framework of frameworks) {
  test(`a runtime error in ${framework} does not break the page`, async ({ page }) => {
    await openPage(page, "Button", framework);
    const { editor, preview, error } = example(page, "Button/basic");
    const button = preview.locator("button").first();
    const name = (await button.innerText()).trim();
    await editor.fill(runtime[framework].now);
    await expect(error).toHaveText(
      "Line 2: missing is not defined".replace("2", framework === "native" ? "3" : "2"),
    );
    await expect(button).toHaveText(name);
    await expect(preview.getByText("New")).toHaveCount(0);

    await editor.fill(runtime[framework].later);
    await expect(preview.getByRole("button", { name: "Fail" })).toBeVisible();
    await expect(error).toBeEmpty();
    // React shows the content again after an error, but not in a loop.
    await page.waitForTimeout(1100);
    await preview.getByRole("button", { name: "Fail" }).click();
    await expect(error).toHaveText(`Line ${laterLine[framework]}: missing is not defined`);
    await expect(preview.getByRole("button", { name: "Fail" })).toBeVisible();
    // The other examples still work.
    await expect(page.locator("[data-example-preview]:visible").nth(1)).toBeVisible();
  });
}

for (const framework of frameworks) {
  test(`a link in ${framework} to a page that does not exist keeps the page`, async ({ page }) => {
    await openPage(page, "TabNav", framework);
    const { preview } = example(page, "TabNav/basic");
    const link = preview.getByRole("link", { name: "Issues" });
    await expect(link).toHaveAttribute("href", "/project/issues/");
    await link.click();
    await page.waitForLoadState();
    await expect(page).toHaveURL(/\/components\/tab-nav\/$/);
  });

  test(`a form in ${framework} keeps the page and the changes`, async ({ page }) => {
    await openPage(page, "Button", framework);
    const { editor, preview } = example(page, "Button/form");
    await replaceCode(editor, "Subscribe", "Join");
    await expect(preview.getByRole("button", { name: "Join" })).toBeVisible();
    await preview.getByRole("textbox", { name: "Email" }).fill("ada@example.com");
    await preview.getByRole("button", { name: "Join" }).click();
    await page.waitForLoadState();
    await expect(page).toHaveURL(/\/components\/button\/$/);
    await expect(preview.getByRole("button", { name: "Join" })).toBeVisible();
  });
}

test("a script reads the JSON of an HTML example", async ({ page }) => {
  await openPage(page, "Button", "native");
  const { editor, preview, error } = example(page, "Button/basic");
  await editor.fill(
    '<p id="name"></p>\n<script id="data" type="application/json">\n  { "name": "Ada" }\n</script>\n<script data-type="main">\n  const data = JSON.parse(document.querySelector("#data").textContent);\n  document.querySelector("#name").textContent = data.name;\n</script>',
  );
  await expect(preview.locator("#name")).toHaveText("Ada");
  await expect(error).toBeEmpty();
});

test("unknown imports name the module or the export", async ({ page }) => {
  await openPage(page, "Button", "react");
  const { editor, error } = example(page, "Button/basic");
  await editor.fill('import { chunk } from "lodash";\nexport const Example = () => <p>{chunk}</p>;');
  await expect(error).toHaveText('Line 1: "lodash" is not available here');
  await editor.fill(
    'import { Buton } from "@cofob/design-system-react";\nexport const Example = () => <Buton />;',
  );
  await expect(error).toHaveText('Line 2: "@cofob/design-system-react" has no export "Buton"');
});

test("each framework keeps its changes", async ({ page }) => {
  await openPage(page, "Button", "native");
  for (const framework of frameworks) {
    const tab = page.locator(`[data-framework-tab="${framework}"]`);
    await tab.click();
    const { editor, preview } = example(page, "Button/basic");
    const text = (await preview.locator("button").first().innerText()).trim();
    await replaceCode(editor, text, `From ${framework}`);
    // The switch can come before the debounce ends.
    if (framework !== "react") await expect(preview.getByRole("button")).toContainText([`From ${framework}`]);
  }
  for (const framework of frameworks) {
    await page.locator(`[data-framework-tab="${framework}"]`).click();
    const { editor, preview, reset } = example(page, "Button/basic");
    await expect(editor).toHaveValue(new RegExp(`From ${framework}`));
    await expect(preview.getByRole("button")).toContainText([`From ${framework}`]);
    await expect(reset).toBeVisible();
  }
  await page.reload();
  await expect(example(page, "Button/basic").editor).not.toHaveValue(/From /);
});

test("an edit ends the old example", async ({ page }) => {
  await openPage(page, "CommandPalette", "native");
  const palette = example(page, "CommandPalette/basic");
  for (const name of ["First", "Second"]) {
    await palette.editor.fill(`${await palette.editor.inputValue()}\n<p>${name}</p>`);
    await expect(palette.preview.getByText(name)).toBeVisible();
  }
  await page.locator("h1").click();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);

  for (const framework of frameworks) {
    await page.goto("/components/toast-provider/");
    await page.locator(`[data-framework-tab="${framework}"]`).click();
    await expectHydrated(page);
    // The scripts of the HTML examples load after the page.
    await page.waitForLoadState("networkidle");
    const { section, editor, preview } = example(page, "ToastProvider/basic");
    const toast = page.locator(".cf-toast-viewport").getByText("The new version is live.");
    for (const label of ["Save changes", "Save again"]) {
      await preview.getByRole("button", { name: label }).click();
      await expect(toast).toHaveCount(1);
      await editor.fill((await editor.inputValue()).replace(/Save (?:changes|again)/, "Save again"));
      await editor.press("End");
      await editor.press("Space");
      await expect(section.locator("[data-live-code]")).toHaveAttribute("data-live-state", "ready");
      // The toast would end by itself after five seconds.
      await expect(toast).toHaveCount(0, { timeout: 1000 });
      await expect(preview.getByRole("button", { name: "Save again" })).toBeVisible();
    }
  }
});

test("the keyboard enters and leaves the editor", async ({ page }) => {
  await openPage(page, "Button", "react");
  const { editor, copy } = example(page, "Button/basic");
  await copy.focus();
  await page.keyboard.press("Tab");
  await expect(editor).toBeFocused();
  await expect(editor).toHaveAccessibleName("Basic code");
  await expect(editor).toHaveAccessibleDescription("Changes apply to the preview.");
  // Enter keeps the indentation, and undo returns the old code.
  const before = await editor.inputValue();
  const position = before.search(/\n +\S.*\n/) + 1;
  const end = before.indexOf("\n", position);
  const indent = /^ */.exec(before.slice(position))![0];
  await editor.evaluate((element: HTMLTextAreaElement, at) => element.setSelectionRange(at, at), end);
  await page.keyboard.press("Enter");
  await expect(editor).toHaveValue(`${before.slice(0, end)}\n${indent}${before.slice(end)}`);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(editor).toHaveValue(before);
  await page.keyboard.press("Tab");
  await expect(editor).not.toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(editor).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(editor).not.toBeFocused();
});

test("editor and compilers load after the first focus, and only for the framework", async ({ page }) => {
  const scripts: string[] = [];
  page.on("response", async (response) => {
    if (!response.url().endsWith(".js")) return;
    const body = await response.text().catch(() => "");
    if (body.includes("Error transforming")) scripts.push("sucrase");
    if (body.includes("https://svelte.dev/e/") && body.includes("css_expected_identifier"))
      scripts.push("svelte");
    if (body.includes("source.tsx")) scripts.push("highlighter");
  });
  await openPage(page, "Button", "react");
  await page.waitForLoadState("networkidle");
  expect(scripts).toEqual([]);
  await example(page, "Button/basic").editor.focus();
  await expect.poll(() => [...new Set(scripts)].sort()).toEqual(["highlighter", "sucrase"]);
  await page.locator('[data-framework-tab="svelte"]').click();
  await page.waitForLoadState("networkidle");
  expect(scripts).not.toContain("svelte");
  await example(page, "Button/basic").editor.focus();
  await expect.poll(() => scripts).toContain("svelte");
});

test("the editor covers the code and does not move the page", async ({ page }) => {
  await openPage(page, "Button", "react");
  const { editor, code, reset } = example(page, "Button/basic");
  const box = () =>
    code.evaluate((element) => element.closest("[data-example]")!.getBoundingClientRect().height);
  const height = await box();
  const html = await code.innerHTML();
  await editor.click({ position: { x: 60, y: 24 } });
  expect(await editor.evaluate((element: HTMLTextAreaElement) => element.selectionStart)).toBeGreaterThan(0);
  await page.keyboard.press("x");
  await expect(reset).toBeVisible();
  // The other lines have the colors of the server.
  const changedLines = async () => {
    const old = html.split("\n");
    const lines = (await code.innerHTML()).split("\n");
    return lines.filter((line, index) => line !== old[index]).length;
  };
  await expect.poll(changedLines).toBe(1);
  await expect(code.locator(".line").first().locator("span[style]").first()).toBeVisible();
  expect(await box()).toBe(height);
  await page.keyboard.press("Backspace");
  await expect(reset).toBeHidden();
  expect(await code.innerHTML()).toBe(html);
  const scroll = await editor.evaluate((element) => [
    element.scrollWidth - element.clientWidth,
    element.scrollHeight - element.clientHeight,
  ]);
  expect(scroll).toEqual([0, 0]);
});

for (const framework of frameworks) {
  test(`edited ${framework} is accessible and fits 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPage(page, "Button", framework);
    const { editor, preview, error, reset } = example(page, "Button/basic");
    const text = (await preview.locator("button").first().innerText()).trim();
    await replaceCode(editor, text, "Changed");
    await expect(preview.getByRole("button", { name: "Changed" })).toBeVisible();
    await editor.fill("<script>\n  const broken = ;\n</script>");
    await expect(error).not.toBeEmpty();
    await expect(reset).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    ).toBeLessThanOrEqual(0);
    for (const colorScheme of ["light", "dark"] as const) {
      await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), colorScheme);
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.waitForTimeout(100);
      const { violations } = await new AxeBuilder({ page })
        .include("[data-framework-view]:not([hidden])")
        .analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
    }
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the preview and the code stay", async ({ page }) => {
    await page.goto("/components/button/");
    const section = page.locator('[data-example="Button/basic"]').first();
    await expect(section.locator("[data-live-preview] button").first()).toBeVisible();
    await expect(section.getByRole("region", { name: "Basic code" })).toBeVisible();
    await expect(section.locator("textarea, [data-live-reset]:visible")).toHaveCount(0);
  });
});
