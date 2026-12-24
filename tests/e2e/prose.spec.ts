import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;
type Framework = (typeof frameworks)[number];
type Theme = "light" | "dark";
const themes: Theme[] = ["light", "dark"];

async function openExample(page: Page, framework: Framework, path: string, example: string) {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(path);
  await expect(page.locator("astro-island[ssr]:visible")).toHaveCount(0);
  return page.locator(`[data-example="${example}"]:visible [data-example-preview]`);
}

async function openTheme(page: Page, path: string, theme: Theme) {
  await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

/** Adds an article to the page and returns it. */
async function addProse(page: Page, html: string) {
  await page.locator("main").evaluate((main, content) => {
    const article = document.createElement("article");
    article.className = "cf-prose";
    article.id = "test-prose";
    article.innerHTML = content;
    main.prepend(article);
  }, html);
  return page.locator("#test-prose");
}

/** Contrast of two token values as the browser resolves them. */
function contrasts(page: Page, pairs: ReadonlyArray<readonly [string, string]>) {
  return page.evaluate((tokens) => {
    const probe = document.body.appendChild(document.createElement("span"));
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const luminance = (token: string) => {
      probe.style.color = "";
      probe.style.color = `var(--cf-${token})`;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(probe).color;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
    };
    const result = tokens.map(([color, background]) => {
      const [first, second] = [luminance(color), luminance(background)];
      return {
        pair: `${color} on ${background}`,
        ratio: (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05),
      };
    });
    probe.remove();
    return result;
  }, pairs);
}

const pairs = (colors: string[], backgrounds: string[]) =>
  colors.flatMap((color) =>
    backgrounds.map((background) => [`color-${color}`, `color-${background}`] as const),
  );

for (const framework of frameworks) {
  test(`CodeBlock files work with the keyboard and copy the open file in ${framework}`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText(value: string) {
            document.documentElement.dataset.copied = value;
            return Promise.resolve();
          },
        },
      });
    });
    const example = await openExample(page, framework, "/components/code-block/", "CodeBlock/files");
    const first = example.getByRole("tab", { name: "relay.yaml" });
    const second = example.getByRole("tab", { name: "compose.yaml" });
    const copied = page.locator("html");
    await expect(example.getByRole("tablist", { name: "Files" })).toBeVisible();

    await first.focus();
    await page.keyboard.press("ArrowRight");
    await expect(second).toBeFocused();
    await expect(second).toHaveAttribute("aria-selected", "true");
    await expect(first).toHaveAttribute("tabindex", "-1");
    await expect(example.getByRole("tabpanel", { name: "compose.yaml" })).toBeVisible();
    await expect(example.getByRole("tabpanel", { name: "relay.yaml" })).toBeHidden();
    await example.getByRole("button", { name: "Copy code" }).click();
    await expect(copied).toHaveAttribute("data-copied", 'services:\n  relay:\n    ports: ["8080:8080"]');

    await second.focus();
    await page.keyboard.press("ArrowRight");
    await expect(first).toBeFocused();
    await page.keyboard.press("End");
    await expect(second).toBeFocused();
    await page.keyboard.press("Home");
    await expect(first).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(example.locator("[data-cf-copy-button]")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(copied).toHaveAttribute("data-copied", "server:\n  port: 8080");
    await page.keyboard.press("Tab");
    await expect(example.getByRole("tabpanel", { name: "relay.yaml" })).toBeFocused();
  });

  test(`CodeBlock line numbers are not part of the text in ${framework}`, async ({ page }) => {
    const example = await openExample(page, framework, "/components/code-block/", "CodeBlock/line-numbers");
    const code = example.locator("code");
    await expect(code.locator(".cf-code-block__line")).toHaveCount(5);
    const text = "server:\n  port: 8080\n  host: 127.0.0.1\nlog:\n  level: info";
    expect(await code.evaluate((element) => element.textContent)).toBe(text);
    const selected = await code.evaluate((element) => {
      getSelection()!.selectAllChildren(element);
      return getSelection()!.toString();
    });
    expect(selected.replaceAll(/\n+/g, "\n").trim()).toBe(text);
    const heights = await code
      .locator(".cf-code-block__line")
      .evaluateAll((lines) => lines.map((line) => Math.round(line.getBoundingClientRect().height)));
    expect(new Set(heights).size).toBe(1);
  });

  test(`Highlight keeps the width of the text in ${framework}`, async ({ page }) => {
    const example = await openExample(page, framework, "/components/highlight/", "Highlight/basic");
    const widths = await example.locator(".cf-highlight").evaluate((element) => {
      element.style.whiteSpace = "nowrap";
      const plain = element.cloneNode() as HTMLElement;
      plain.textContent = element.textContent;
      element.after(plain);
      return [element, plain].map((item) => item.getBoundingClientRect().width);
    });
    expect(widths[0]).toBeCloseTo(widths[1]!, 0);
  });

  for (const mode of ["click", "button", "hover"] as const) {
    test(`Code copies its text in the ${mode} mode in ${framework}`, async ({ page, context, isMobile }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const example = await openExample(page, framework, "/components/code/", `Code/${mode}`);
      const scope = example.locator(".cf-code-copyable").first();
      const text = (await scope.locator("code").textContent())!.trim();
      const button = scope.getByRole("button");
      await expect(button).toHaveAccessibleName(new RegExp(`${text}`));
      const line = () => example.evaluate((element) => element.getBoundingClientRect().height);
      const height = await line();
      if (mode === "hover") {
        await page.mouse.move(0, 0);
        await expect(button).toHaveCSS("opacity", isMobile ? "1" : "0");
        if (!isMobile) await scope.hover();
        await expect(button).toHaveCSS("opacity", "1");
        await page.mouse.move(0, 0);
      }
      await button.focus();
      await expect(button).toHaveCSS("opacity", "1");
      await page.keyboard.press("Enter");
      await expect(button).toHaveAttribute("data-copy-state", "copied");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
      expect(await line()).toBe(height);
      await expect(button).toHaveAttribute("data-copy-state", "idle");
    });
  }

  test(`Highlight follows the search text in ${framework}`, async ({ page }) => {
    const example = await openExample(page, framework, "/components/highlight/", "Highlight/search");
    const marks = example.locator("mark");
    await expect(marks).toHaveText(["log", "log"]);
    await example.getByRole("searchbox").fill("OUTPUT.");
    await expect(marks).toHaveText(["output."]);
    await example.getByRole("searchbox").fill("");
    await expect(marks).toHaveCount(0);
    await expect(example.locator(".cf-highlight")).toHaveText(/^The relay writes its log/);
  });
}

test("Prose keeps wide content inside a 320px page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/components/prose/");
  const cells = Array.from({ length: 12 }, (_, index) => `<td>configuration-${index}</td>`).join("");
  const prose = await addProse(
    page,
    `<table><tbody><tr>${cells}</tr></tbody></table>
     <pre><code>${"wide ".repeat(60)}</code></pre>
     <p><code>${"a".repeat(200)}</code></p>
     <iframe title="Video" width="560" height="315"></iframe>
     <iframe title="Map"></iframe>
     <video width="640" height="360"></video>`,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);
  const table = await prose
    .locator("table")
    .evaluate((element) => ({ client: element.clientWidth, scroll: element.scrollWidth }));
  expect(table.scroll).toBeGreaterThan(table.client);
  const map = (await prose.locator("iframe").last().boundingBox())!;
  expect(map.width / map.height).toBeCloseTo(16 / 9, 1);
});

test("Prose sizes headings in order and aligns task lists", async ({ page }) => {
  await page.goto("/components/prose/");
  const prose = await addProse(
    page,
    `${[1, 2, 3, 4, 5, 6].map((level) => `<h${level}>Title</h${level}>`).join("")}
     <ul class="contains-task-list"><li><input type="checkbox" disabled> <span>One</span></li>
     <li><p><input type="checkbox" disabled> <span>Two</span></p></li></ul>`,
  );
  const sizes = await prose
    .locator("h1, h2, h3, h4, h5, h6")
    .evaluateAll((items) => items.map((item) => parseFloat(getComputedStyle(item).fontSize)));
  expect(sizes).toEqual([...new Set(sizes)].sort((left, right) => right - left));
  const items = await prose
    .locator("li")
    .evaluateAll((list) => list.map((item) => getComputedStyle(item).listStyleType));
  expect(items).toEqual(["none", "none"]);
  const left = await prose
    .locator("input")
    .first()
    .evaluate((input) => input.getBoundingClientRect().left);
  expect(left).toBeCloseTo((await prose.boundingBox())!.x, 0);
});

test("data-not-prose turns the Prose styles off", async ({ page }) => {
  await page.goto("/components/prose/");
  const html = `<h2>Title</h2><p>Text <a href="/">link</a> <code>code</code></p>
    <ul><li>Item</li></ul><dl><dt>Term</dt><dd>Value</dd></dl><table><tbody><tr><td>Cell</td></tr></tbody></table>`;
  const prose = await addProse(page, `<div data-not-prose>${html}</div>`);
  const differences = await prose.evaluate((article, content) => {
    const plain = document.createElement("div");
    plain.innerHTML = content;
    article.after(plain);
    // Compare with the same inherited text styles.
    plain.style.cssText = "font-size: 1rem; line-height: 1.75; inline-size: 100%; max-inline-size: 42rem";
    const names = [
      "display",
      "margin",
      "padding",
      "color",
      "fontSize",
      "fontFamily",
      "backgroundColor",
    ] as const;
    const read = (root: Element) =>
      [...root.querySelectorAll("*")].map((element) => {
        const style = getComputedStyle(element);
        return [element.localName, ...names.map((name) => style[name])].join(" ");
      });
    const expected = read(plain);
    return read(article.firstElementChild!).filter((value, index) => value !== expected[index]);
  }, html);
  expect(differences).toEqual([]);
});

for (const theme of themes) {
  test(`Prose elements have no axe violations in the ${theme} theme`, async ({ page }) => {
    await openTheme(page, "/components/prose/", theme);
    await addProse(
      page,
      `<h2>Title</h2><h6>Small title</h6><p><mark>Marked</mark> <kbd>Esc</kbd> <code>code</code></p>
       <table><thead><tr><th scope="col">Name</th></tr></thead><tbody><tr><td>Value</td></tr></tbody></table>`,
    );
    const { violations } = await new AxeBuilder({ page })
      .include("#test-prose")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations).toEqual([]);
  });

  test(`syntax colors meet AA in the ${theme} theme`, async ({ page }) => {
    await openTheme(page, "/foundations/", theme);
    const names = ["text", "comment", "keyword", "function", "string", "constant", "variable"];
    const measured = await contrasts(
      page,
      names.flatMap((name) =>
        ["canvas", "surface", "surface-muted", "accent-soft"].map(
          (background) => [`syntax-${name}`, `color-${background}`] as const,
        ),
      ),
    );
    expect(measured.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
  });

  test(`the documented theme example meets the documented contrast in the ${theme} theme`, async ({
    page,
  }) => {
    await openTheme(page, "/foundations/", theme);
    const example = page.getByRole("region", { name: "Theme example" }).locator("code");
    await page.addStyleTag({ content: (await example.textContent())! });
    expect(
      await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.color = "var(--cf-color-accent)";
        return getComputedStyle(probe).color;
      }),
    ).toBe(theme === "light" ? "rgb(109, 40, 217)" : "rgb(167, 139, 250)");

    const surfaces = ["canvas", "surface", "surface-raised", "surface-muted"];
    const accents = ["accent", "accent-hover", "accent-active"];
    const text = await contrasts(page, [
      ...pairs(accents, [...surfaces, "accent-soft"]),
      ...pairs(["accent-contrast"], accents),
      ...pairs(["text"], ["accent-soft", "accent-soft-hover"]),
      ...pairs(["marker-contrast"], ["marker"]),
    ]);
    expect(text.filter(({ ratio }) => ratio < 4.5)).toEqual([]);
    const focus = await contrasts(page, pairs(["focus"], surfaces));
    expect(focus.filter(({ ratio }) => ratio < 3)).toEqual([]);
  });
}

test("the colors follow the system when no theme is set", async ({ page }) => {
  await page.goto("/foundations/");
  await page.locator("html").evaluate((html) => {
    html.removeAttribute("data-theme");
    html.removeAttribute("style");
  });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.locator("html").evaluate((html) => html.removeAttribute("data-theme"));
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(9, 9, 11)");
  await page.emulateMedia({ colorScheme: "dark", media: "print" });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("print uses the light colors and leaves out the controls", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await openTheme(page, "/components/code-block/", "dark");
  const prose = await addProse(
    page,
    `<pre><code>${"wide ".repeat(60)}</code></pre><figure><p>Figure</p></figure>
     <table><tbody><tr><td>Cell</td></tr></tbody></table>`,
  );
  await page.locator("main").evaluate((main) => {
    main.insertAdjacentHTML("beforeend", '<div class="cf-toast-viewport"><p>Saved</p></div>');
  });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(9, 9, 11)");

  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(prose).toHaveCSS("color", "rgb(39, 39, 42)");
  for (const selector of [".cf-navbar", ".cf-toast-viewport", ".cf-code-copy"]) {
    const visible = await page
      .locator(selector)
      .evaluateAll((items) => items.filter((item) => item.checkVisibility()).length);
    expect(visible, selector).toBe(0);
  }
  for (const selector of ["pre", "figure", "table"]) {
    await expect(prose.locator(selector)).toHaveCSS("break-inside", "avoid");
  }
  await expect(page.locator(".cf-code-block").first()).toHaveCSS("break-inside", "avoid");
  await expect(prose.locator("pre")).toHaveCSS("white-space", "pre-wrap");
  const pre = await prose
    .locator("pre")
    .evaluate((element) => ({ client: element.clientWidth, scroll: element.scrollWidth }));
  expect(pre.scroll).toBeLessThanOrEqual(pre.client);
});
