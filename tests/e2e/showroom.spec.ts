import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import componentGroups from "../../apps/showroom/src/data/components.json" with { type: "json" };

const accessibilityRoutes = [
  "/",
  "/components/",
  "/stickers/",
  "/stickers/animated-chris/",
  "/foundations/",
  "/helpers/",
  "/examples/",
  "/accessibility/",
  "/installation/",
  "/migration/",
];
const frameworkNames = ["Native", "React", "Svelte"] as const;
const componentRoutes = componentGroups.flatMap((group) =>
  group.components.map(
    (component) => `/components/${component.name.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}/`,
  ),
);

const docsFrameworks = { HTML: "native", React: "react", Svelte: "svelte" } as const;
const docsFrameworkNames = ["HTML", "React", "Svelte"] as const;

// The tests must not depend on the media host, so each sticker file is a local image or video.
test.beforeEach(({ page }) =>
  page.route("https://sticks.cfb.wtf/**", async (route) => {
    const extension = route.request().url().endsWith(".webm") ? "webm" : "webp";
    const file = await readFile(`tests/e2e/fixtures/heart.${extension}`);
    const contentType = extension === "webm" ? "video/webm" : "image/webp";
    // A video without ranges cannot seek.
    const range = /^bytes=(\d+)-(\d*)$/u.exec((await route.request().headerValue("range")) ?? "");
    if (!range) return route.fulfill({ body: file, contentType });
    const start = Number(range[1]);
    const end = Math.min(range[2] ? Number(range[2]) : Infinity, file.length - 1);
    return route.fulfill({
      status: 206,
      body: file.subarray(start, end + 1),
      contentType,
      headers: { "accept-ranges": "bytes", "content-range": `bytes ${start}-${end}/${file.length}` },
    });
  }),
);

/** Waits until the visible example islands are interactive. */
async function expectHydrated(page: Page) {
  await expect(page.locator("astro-island[ssr]:visible")).toHaveCount(0);
}

/** The page with the test fixture of a component. */
const previewRoute = (route: string) => route.replace("/components/", "/previews/");

test("pages expose generated social previews", async ({ page, request }) => {
  for (const route of ["/", "/foundations/", "/components/button/"]) {
    await page.goto(route);

    const canonicalUrl = new URL(route, "https://design.cofob.dev").href;
    const expectedImagePath = route === "/" ? "/og/index.png" : `/og${route.replace(/\/$/, "")}.png`;
    const imageUrl = new URL(expectedImagePath, "https://design.cofob.dev").href;

    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonicalUrl);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", imageUrl);
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

    const imageResponse = await request.get(expectedImagePath);
    expect(imageResponse.ok()).toBe(true);
    expect(imageResponse.headers()["content-type"]).toBe("image/png");
    expect((await imageResponse.body()).subarray(1, 4).toString()).toBe("PNG");
  }
});

const parityFixtures = [
  { slug: "heading", text: ["Release notes"] },
  {
    slug: "text",
    text: ["Readable body text for long-form content.", "Updated on 14 July"],
  },
  { slug: "link", text: ["Read the installation guide"] },
  {
    slug: "prose",
    text: [
      "How to install",
      "Headings, paragraphs, links, and inline code share a comfortable reading measure.",
    ],
  },
  { slug: "container", text: ["A centered, narrow content container."] },
  {
    slug: "section",
    text: ["Foundation", "Projects", "Text of the section.", "Section content follows its optional header."],
  },
  { slug: "stack", text: ["First", "Second", "Third"] },
  { slug: "inline", text: ["One", "Two", "Three"] },
  {
    slug: "field",
    text: ["Project name", "Use a short, recognizable name.", "Slug", "A slug is required."],
  },
  {
    slug: "textarea",
    text: ["Note", "13 characters", "Required summary", "A summary is required.", "Disabled"],
  },
  {
    slug: "select",
    text: [
      "Theme preference",
      "Choose how the interface resolves color.",
      "Invalid selection",
      "Choose an available option.",
      "Disabled",
    ],
  },
  {
    slug: "captcha",
    text: ["Verify you are human", "Verifying…", "Verification complete", "Verification failed"],
  },
  { slug: "tag", text: ["taxonomy", "design systems"] },
  {
    slug: "card",
    text: [
      "Default",
      "Text of the card.",
      "Elevated",
      "Raised context.",
      "Outlined",
      "Defined boundary.",
      "Interactive",
      "Linked surface.",
    ],
  },
  { slug: "empty-state", text: ["No posts yet", "Publish the first note", "Create a post"] },
  {
    slug: "code-block",
    text: ['const preference = "system";', "applyTheme(preference);", "typescript", "Copy"],
  },
  {
    slug: "terminal-code-block",
    text: [
      "Terminal",
      "npm install @cofob/design-system-css",
      "added 1 package in 842ms",
      "npm run build",
      "✓ 51 pages built",
      "Copy command",
    ],
  },
] as const;

function expectNoAxeViolations(context: string, violations: readonly unknown[]) {
  expect(violations, `${context}\n${JSON.stringify(violations, null, 2)}`).toEqual([]);
}

async function selectFramework(page: Page, framework: (typeof frameworkNames)[number]) {
  const adapter = framework.toLowerCase();
  const tab = page.locator(".astro-framework-tabs").getByRole("tab", { name: framework, exact: true });
  await tab.click();
  const panel = page.locator(`[data-framework-panel="${adapter}"]`);
  await expect(panel).toBeVisible();
  const island = panel.locator("astro-island");
  if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "");
  return panel;
}

async function visibleShowroomThemeToggle(page: Page) {
  const toggle = page.locator("[data-showroom-theme]");
  if (!(await toggle.isVisible())) {
    const menuToggle = page.locator("header [data-cf-navbar-trigger]");
    await menuToggle.click();
    await expect(toggle).toBeVisible();
  }
  return toggle;
}

async function previewSignature(panel: Locator) {
  return panel.evaluate((root) => {
    const normalize = (value: string | null | undefined) => value?.replaceAll(/\s+/g, " ").trim() ?? "";
    const visible = (element: Element) => {
      const node = element as HTMLElement;
      const style = getComputedStyle(node);
      const bounds = node.getBoundingClientRect();
      return (
        style.display !== "none" && style.visibility !== "hidden" && bounds.width > 0 && bounds.height > 0
      );
    };
    const controls = Array.from(root.querySelectorAll("a, button, input, select, textarea, summary"))
      .filter(visible)
      .map((element) => {
        const control = element as HTMLInputElement;
        const summary = element instanceof HTMLElement && element.tagName === "SUMMARY";
        const tag = summary ? "button" : element.tagName.toLowerCase();
        const hasOwnVisibleName = tag === "a" || tag === "button";
        return {
          tag,
          type: summary ? "button" : control.type || "",
          name: hasOwnVisibleName
            ? normalize(
                element.getAttribute("aria-label") ??
                  element.getAttribute("title") ??
                  (element as HTMLElement).innerText,
              )
            : "",
          placeholder: "placeholder" in control ? control.placeholder : "",
          value: "value" in control ? control.value : "",
          checked: "checked" in control ? control.checked : false,
          disabled: "disabled" in control ? control.disabled : false,
          expanded: summary
            ? String(Boolean(element.closest("details")?.open))
            : (element.getAttribute("aria-expanded") ?? ""),
        };
      });
    const images = Array.from(root.querySelectorAll("img"))
      .filter(visible)
      .map((image) => ({ alt: image.alt, width: image.width, height: image.height }));

    return { text: normalize((root as HTMLElement).innerText), controls, images };
  });
}

async function selectEveryOverviewFramework(
  page: Page,
  framework: Exclude<(typeof frameworkNames)[number], "Native">,
) {
  const cards = page.locator("[data-preview]");
  await expect(cards).toHaveCount(componentRoutes.length);

  for (let index = 0; index < componentRoutes.length; index += 1) {
    const card = cards.nth(index);
    await card.locator(".astro-framework-tabs").getByRole("tab", { name: framework, exact: true }).click();
    const panel = card.locator(`[data-framework-panel="${framework.toLowerCase()}"]`);
    await expect(panel).toBeVisible();
    await expect(panel.locator("astro-island")).not.toHaveAttribute("ssr", "");
  }

  await page.mouse.move(0, 0);
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.waitForTimeout(250);
}

test("component list links to every component and filters by name and description", async ({ page }) => {
  await page.goto("/components/");
  const links = page.locator(".astro-component-list a");
  await expect(links).toHaveCount(componentRoutes.length);
  expect(await links.evaluateAll((items) => items.map((item) => item.getAttribute("href")))).toEqual(
    componentRoutes,
  );

  const search = page.getByRole("searchbox", { name: "Search" });
  await search.fill("dialog");
  await expect(page.getByRole("link", { name: "Dialog", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Badge", exact: true })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Foundation and layout" })).toBeHidden();
  await expect(page.getByRole("status")).toHaveText(/^\d+ components? found$/u);

  await search.fill("no such component");
  await expect(page.getByText("No components match this search.")).toBeVisible();
  await search.fill("");
  await expect(page.locator(".astro-component-list a:visible")).toHaveCount(componentRoutes.length);
});

for (const route of componentRoutes) {
  test(`${route} shows live examples, their code, and the parameters of each framework`, async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    await page.goto(route);
    const titles: string[][] = [];
    for (const framework of docsFrameworkNames) {
      await page.getByRole("tab", { name: framework, exact: true }).first().click();
      await expectHydrated(page);
      const view = page.locator(`[data-framework-view="${docsFrameworks[framework]}"]`);
      await expect(view).toBeVisible();
      const examples = view.locator("[data-example]");
      titles.push(await examples.locator(":scope > h2").allTextContents());
      await expect(examples.locator(":scope > .astro-code-block .cf-code-copy")).toHaveCount(
        await examples.count(),
      );
      if (framework !== "HTML")
        await expect(view.getByRole("heading", { name: "Props", exact: true })).toBeVisible();
      const repeatedIds = await page.evaluate(() => {
        // asciinema-player repeats the IDs of its own icons.
        const ids = [...document.querySelectorAll("[id]")]
          .filter((element) => !element.closest(".cf-asciinema-player svg"))
          .map(({ id }) => id);
        return ids.filter((id, index) => ids.indexOf(id) !== index);
      });
      expect(repeatedIds, `${framework} repeats IDs`).toEqual([]);
    }
    expect(titles[0]?.length).toBeGreaterThan(0);
    expect(titles[1]).toEqual(titles[0]);
    expect(titles[2]).toEqual(titles[0]);
    expect(problems).toEqual([]);
  });
}

test("examples keep their state when the reader changes the framework", async ({ page }) => {
  await page.goto("/components/button/");
  await page.getByRole("tab", { name: "React", exact: true }).click();
  await expectHydrated(page);
  const email = page.locator('[data-example="Button/form"]').getByRole("textbox", { name: "Email" });
  await email.fill("me@example.com");
  await page.getByRole("tab", { name: "Svelte", exact: true }).click();
  await expect(email).toHaveValue("");
  await page.getByRole("tab", { name: "React", exact: true }).click();
  await expect(email).toHaveValue("me@example.com");
});

test("the selected framework stays selected on the next component page", async ({ page }) => {
  await page.goto("/components/button/");
  await page.getByRole("tab", { name: "Svelte", exact: true }).click();
  await page.goto("/components/badge/");
  await expect(page.getByRole("tab", { name: "Svelte", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator('[data-framework-view="svelte"]')).toBeVisible();
  await expect(page.locator('[data-framework-view="native"]')).toBeHidden();
});

test("SkipLink is the first keyboard stop and moves focus to main content", async ({ page }) => {
  await page.goto("/");
  const skipLink = page.getByRole("link", { name: "Skip to content", exact: true });
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
});

test("tablet and mobile navigation expands from an accessible toggle", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Toggle navigation menu" });
  const navbar = page.getByRole("navigation", { name: "Primary navigation" });
  const navigation = navbar.locator("[data-cf-navbar-panel]");
  const headerPadding = await navbar.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      blockStart: Number.parseFloat(style.paddingBlockStart),
      blockEnd: Number.parseFloat(style.paddingBlockEnd),
    };
  });
  const pageWidth = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(headerPadding.blockStart).toBeGreaterThan(0);
  expect(headerPadding.blockEnd).toBeGreaterThan(0);
  expect(pageWidth.scroll).toBeLessThanOrEqual(pageWidth.client);
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(navigation).toBeHidden();

  const contentTop = (await page.locator("#content").boundingBox())?.y;
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(navigation).toBeVisible();
  expect((await page.locator("#content").boundingBox())?.y).toBe(contentTop);

  await page.mouse.click(8, 850);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(navigation).toBeHidden();

  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(navigation).toBeHidden();

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(toggle).toBeHidden();
  await expect(navigation).toBeVisible();
});

test("documentation pages share the showroom alignment and highlighted code treatment", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/accessibility/");
  const referenceX = (await page.locator(".astro-main").boundingBox())?.x;

  for (const route of ["/installation/", "/migration/"]) {
    await page.goto(route);
    expect((await page.locator(".astro-main").boundingBox())?.x).toBe(referenceX);
  }

  await page.goto("/installation/");
  const code = page.locator(".astro-code").first();
  await expect(code).toBeVisible();
  expect(await code.locator("span[style]").count()).toBeGreaterThan(2);
});

test("each preview switches between Native, React, and Svelte independently", async ({ page }) => {
  await page.goto("/previews/");
  const themeCard = page.locator("#theme-provider");
  const buttonCard = page.locator("#button");

  await expect(themeCard.locator('[data-framework-panel="native"]')).toBeVisible();
  await themeCard.getByRole("tab", { name: "React", exact: true }).click();
  await expect(themeCard.locator('[data-framework-panel="react"]')).toBeVisible();
  await expect(themeCard.locator('[data-framework-panel="react"] astro-island')).not.toHaveAttribute(
    "ssr",
    "",
  );

  await themeCard.getByRole("tab", { name: "Svelte", exact: true }).click();
  await expect(themeCard.locator('[data-framework-panel="svelte"]')).toBeVisible();
  await expect(themeCard.locator('[data-framework-panel="svelte"] astro-island')).not.toHaveAttribute(
    "ssr",
    "",
  );

  await expect(buttonCard.getByRole("tab", { name: "Native", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(buttonCard.locator('[data-framework-panel="native"]')).toBeVisible();
});

test("previews keep the component typography across adapters", async ({ page }) => {
  await page.goto("/previews/");

  const cases = [
    { card: "blue-line", selector: ".cf-heading", tag: "H3" },
    { card: "post-card", selector: ".cf-post-card__title", tag: "H2" },
    { card: "latest-post-card", selector: ".cf-latest-post-card__title", tag: "H2" },
    { card: "search-result-card", selector: ".cf-search-result-card__title", tag: "H2" },
  ] as const;

  for (const item of cases) {
    const card = page.locator(`#${item.card}`);
    const styles: Array<{ fontSize: string; lineHeight: string; tag: string }> = [];
    for (const framework of frameworkNames) {
      await card.getByRole("tab", { name: framework, exact: true }).click();
      const panel = card.locator(`[data-framework-panel="${framework.toLowerCase()}"]`);
      await expect(panel).toBeVisible();
      const island = panel.locator("astro-island");
      if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "");
      styles.push(
        await panel
          .locator(item.selector)
          .first()
          .evaluate((element) => ({
            fontSize: getComputedStyle(element).fontSize,
            lineHeight: getComputedStyle(element).lineHeight,
            tag: element.tagName,
          })),
      );
    }

    expect(new Set(styles.map((style) => style.fontSize)).size).toBe(1);
    expect(new Set(styles.map((style) => style.lineHeight)).size).toBe(1);
    expect(styles.map((style) => style.tag)).toEqual([item.tag, item.tag, item.tag]);
  }
});

test("form states remain visible in every implementation", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("cf-theme", "light"));
  await page.goto("/previews/text-field/");
  const sveltePanel = await selectFramework(page, "Svelte");
  const svelteFields = sveltePanel.locator(".cf-input");
  await expect(svelteFields).toHaveCount(3);
  await expect(svelteFields.nth(1)).toHaveCSS("border-color", "rgb(185, 28, 28)");
  await expect(svelteFields.nth(2)).toHaveCSS("opacity", "0.7");
  await expect(svelteFields.nth(2).locator("input")).toBeDisabled();

  await page.goto("/previews/select/");
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const arrows = await panel
      .locator("select")
      .evaluateAll((selects) => selects.map((select) => getComputedStyle(select).backgroundImage));
    expect(arrows).toHaveLength(3);
    expect(arrows.every((background) => background !== "none")).toBe(true);
  }
});

test("ChatThread keeps its background dots visible in the light theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cf-theme", "light"));
  await page.goto("/previews/chat-thread/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const background = await panel.locator(".cf-chat-thread").evaluate((element) => {
      // Resolve the tokens to computed colors: the minified build writes them in a different notation.
      const resolveColor = (token: string) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${token})`;
        element.append(probe);
        const { color } = getComputedStyle(probe);
        probe.remove();
        return color;
      };
      return {
        image: getComputedStyle(element).backgroundImage,
        dot: resolveColor("--cf-color-chat-dot"),
        softDot: resolveColor("--cf-color-chat-dot-soft"),
      };
    });
    expect(background.image).toContain("radial-gradient");
    expect(background.dot).toBe("rgba(3, 105, 161, 0.18)");
    expect(background.softDot).toBe("rgba(3, 105, 161, 0.12)");
  }
});

test("ChatThread groups consecutive messages from the same sender", async ({ page }) => {
  await page.goto("/previews/chat-thread/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const rows = panel.locator(".cf-chat__row");
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toHaveAttribute("data-group-start", "true");
    await expect(rows.nth(0)).not.toHaveAttribute("data-group-end");
    await expect(rows.nth(1)).not.toHaveAttribute("data-group-start");
    await expect(rows.nth(1)).toHaveAttribute("data-group-end", "true");
    await expect(rows.nth(2)).toHaveAttribute("data-group-start", "true");
    await expect(rows.nth(2)).not.toHaveAttribute("data-group-end");
    await expect(rows.nth(3)).not.toHaveAttribute("data-group-start");
    await expect(rows.nth(3)).toHaveAttribute("data-group-end", "true");
    await expect(panel.locator(".cf-chat__author")).toHaveCount(2);
    await expect(panel.locator(".cf-chat__bubble > .cf-chat__author")).toHaveCount(2);
    await expect(rows.nth(0).locator(".cf-chat__bubble > :first-child")).toHaveClass("cf-chat__author");
    await expect(rows.nth(2).locator(".cf-chat__bubble > :first-child")).toHaveClass("cf-chat__author");
    await expect(panel.locator(".cf-chat__timestamp")).toHaveCount(4);

    const avatarVisibility = await rows.evaluateAll((items) =>
      items.map((row) => getComputedStyle(row.querySelector(".cf-chat__avatar") as Element).visibility),
    );
    expect(avatarVisibility).toEqual(["hidden", "visible", "hidden", "visible"]);
    const avatarBorders = await rows.evaluateAll((items) =>
      items.map((row) => getComputedStyle(row.querySelector(".cf-chat__avatar") as Element).borderTopWidth),
    );
    expect(avatarBorders).toEqual(["0px", "0px", "0px", "0px"]);
  }
});

test("Post cards use their full surfaces as their only links", async ({ page }) => {
  const cases = [
    {
      path: "/previews/post-card/",
      selector: "a.cf-post-card",
      clickTarget: ".cf-post-card__excerpt",
    },
    {
      path: "/previews/latest-post-card/",
      selector: "a.cf-latest-post-card",
      clickTarget: ".cf-latest-post-card__description",
    },
    {
      path: "/previews/search-result-card/",
      selector: "a.cf-search-result-card",
      clickTarget: ".cf-search-result-card__description",
    },
  ] as const;

  for (const item of cases) {
    await page.goto(item.path);
    for (const framework of frameworkNames) {
      const panel = await selectFramework(page, framework);
      const card = panel.locator(item.selector);
      await expect(card).toHaveCount(1);
      await expect(card).toHaveAttribute("href", "#post");
      await expect(card).toHaveAttribute("aria-label", "How to set up WireGuard");
      await expect(card.locator("a")).toHaveCount(0);
      await card.locator(item.clickTarget).click();
      await expect(page).toHaveURL(/#post$/);
      await page.evaluate(() => history.replaceState(null, "", location.pathname));
    }

    const card = page.locator(`[data-framework-panel="svelte"] ${item.selector}`);
    await card.focus();
    await expect(card).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#post$/);
  }
});

test("Avatar component surfaces are borderless", async ({ page }) => {
  await page.goto("/previews/avatar/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const borders = await panel
      .locator(".cf-avatar")
      .evaluateAll((avatars) => avatars.map((avatar) => getComputedStyle(avatar).borderTopWidth));
    expect(borders.length).toBeGreaterThan(0);
    expect(borders.every((width) => width === "0px")).toBe(true);
  }
});

test("Footer keeps horizontal padding on narrow viewports", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/previews/footer/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const padding = await panel.locator(".cf-footer").evaluate((footer) => {
      const style = getComputedStyle(footer);
      return { left: style.paddingLeft, right: style.paddingRight };
    });
    expect(padding).toEqual({ left: "16px", right: "16px" });
  }
});

test("Prose exposes a wider default content measure", async ({ page }) => {
  await page.goto("/previews/prose/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const prose = panel.locator(".cf-prose");
    await expect(prose).toHaveAttribute("data-size", "default");
    await expect(prose).toHaveCSS("max-inline-size", "1024px");
  }
});

test("large Section spacing contracts at the tablet navbar breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.goto("/previews/section/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const section = panel.locator(".cf-section");
    await section.evaluate((element) => element.setAttribute("data-spacing", "lg"));
    await expect(section).toHaveCSS("margin-top", "40px");
    await expect(section).toHaveCSS("margin-bottom", "40px");
  }

  await page.setViewportSize({ width: 1100, height: 800 });
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    await expect(panel.locator('.cf-section[data-spacing="lg"]')).toHaveCSS("margin-top", "64px");
  }
});

test("CodeBlock and TerminalCodeBlock copy only their explicit sources", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText(value: string) {
          (window as typeof window & { __cfCopiedText?: string }).__cfCopiedText = value;
          return Promise.resolve();
        },
      },
    });
  });

  await page.goto("/previews/code-block/");
  await page.evaluate(() => localStorage.setItem("cf-theme", "light"));
  await page.reload();
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    await expect(panel.locator(".cf-code-block__language")).toHaveText("typescript");
    await panel.getByRole("button", { name: "Copy typescript code", exact: true }).click();
    await expect(panel.locator(".cf-code-copy")).toHaveAttribute("data-copy-state", "copied");
    expect(
      await page.evaluate(() => (window as typeof window & { __cfCopiedText?: string }).__cfCopiedText),
    ).toBe('const preference = "system";\napplyTheme(preference);');
  }

  await page.goto("/previews/terminal-code-block/");
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const firstEntry = panel.locator(".cf-terminal-code-block__entry").first();
    const command = firstEntry.locator(".cf-terminal-code-block__command");
    const commandDimensions = await command.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    }));
    expect(commandDimensions.scrollWidth).toBeLessThanOrEqual(commandDimensions.clientWidth + 1);
    expect(await command.evaluate((element) => element.textContent)).toBe(
      "npm install @cofob/design-system-css",
    );
    await expect(command.locator('[data-token="command"]')).toHaveText("npm");
    await expect(firstEntry.locator(".cf-terminal-code-block__output .cf-syntax-token")).toHaveCount(0);
    const outputTokens = firstEntry.locator(".cf-terminal-output__token");
    await expect(outputTokens).toHaveCount(2);
    await expect(outputTokens.first()).toHaveAttribute("data-bold", "true");
    await expect(outputTokens.first()).toHaveCSS("color", "rgb(22, 101, 52)");
    await expect(outputTokens.nth(1)).toHaveCSS("text-decoration-color", "rgb(255, 135, 0)");
    expect(
      await firstEntry.locator(".cf-terminal-code-block__output").evaluate((element) => element.textContent),
    ).toBe("added 1 package in 842ms");
    expect(
      await firstEntry
        .locator(".cf-terminal-code-block__output")
        .evaluate((element) => element.textContent?.includes("\u001b")),
    ).toBe(false);
    await firstEntry.getByRole("button", { name: "Copy command 1", exact: true }).click();
    await expect(firstEntry.locator(".cf-code-copy")).toHaveAttribute("data-copy-state", "copied");
    expect(
      await page.evaluate(() => (window as typeof window & { __cfCopiedText?: string }).__cfCopiedText),
    ).toBe("npm install @cofob/design-system-css");
    await expect(firstEntry.locator(".cf-terminal-code-block__output")).toContainText(
      "added 1 package in 842ms",
    );

    const secondEntry = panel.locator(".cf-terminal-code-block__entry").nth(1);
    const truecolor = secondEntry.locator(".cf-terminal-output__token").first();
    const underline = secondEntry.locator('[data-underline="curly"]');
    await expect(truecolor).toHaveCSS("text-decoration-color", "rgb(125, 211, 252)");
    await expect(underline).toHaveCSS("text-decoration-style", "wavy");
    const reportLink = secondEntry.getByRole("link", { name: "design.cofob.dev" });
    await expect(reportLink).toHaveAttribute("href", "https://design.cofob.dev");
    await expect(reportLink).toHaveAttribute("target", "_blank");
    await expect(reportLink).toHaveAttribute("rel", "noopener noreferrer");
    await reportLink.focus();
    await expect(reportLink).toBeFocused();
  }

  await page.evaluate(() => localStorage.setItem("cf-theme", "dark"));
  await page.reload();
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    await expect(panel.locator(".cf-terminal-output__token").first()).toHaveCSS(
      "color",
      "rgb(134, 239, 172)",
    );
  }
});

test("AsciinemaPlayer mounts and supports keyboard playback in every adapter", async ({ page, request }) => {
  const recording = await request.get("/asciinema/design-system-demo.cast");
  expect(recording.ok()).toBe(true);
  expect(await recording.text()).toContain('"version":2');

  await page.addInitScript(() => localStorage.setItem("cf-theme", "light"));
  await page.goto("/previews/asciinema-player/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const root = panel.getByRole("figure", {
      name: "cofob design system terminal demonstration",
    });
    await expect(root).toHaveAttribute("data-state", "ready");
    await expect(root.locator(".asciinema-player-theme-cofob")).toHaveCount(1);
    await expect(root.locator(".ap-term-text")).toContainText("cofob design system");
    await expect(root.locator(".ap-overlay-start .ap-play-button svg")).toHaveCSS("display", "none");

    const controls = root.locator(".ap-control-bar");
    await root.locator(".ap-player").hover();
    await expect(controls).toHaveCSS("opacity", "1");
    await expect(controls).toHaveCSS("padding", "8px");
    await expect(controls).toHaveCSS("border-radius", "12px");

    const playback = root.getByRole("button", { name: "Play", exact: true });
    await playback.focus();
    await expect(playback).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(root.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(root.getByRole("button", { name: "Play", exact: true })).toBeVisible();

    const shortcuts = root.getByRole("button", { name: "Show keyboard shortcuts", exact: true });
    await shortcuts.focus();
    await page.keyboard.press("Enter");
    await expect(root.getByText("Keyboard shortcuts", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(root.getByText("Keyboard shortcuts", { exact: true })).toBeHidden();
  }

  const nativePanel = await selectFramework(page, "Native");
  const player = nativePanel.locator(".asciinema-player-theme-cofob");
  const lightBackground = await player.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--term-color-background").trim(),
  );
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });
  const darkBackground = await player.evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--term-color-background").trim(),
  );
  expect(darkBackground).not.toBe(lightBackground);
});

for (const fixture of parityFixtures) {
  test(`Native, React, and Svelte ${fixture.slug} fixtures present the same content`, async ({ page }) => {
    await page.goto(`/previews/${fixture.slug}/`);
    for (const framework of frameworkNames) {
      const panel = await selectFramework(page, framework);
      for (const text of fixture.text) {
        await expect(panel.getByText(text, { exact: false }).first()).toBeVisible();
      }
      if (fixture.slug === "select") {
        await expect(panel.getByLabel("Invalid selection")).toHaveValue("");
      }
    }
  });
}

for (const route of componentRoutes) {
  test(`${route} examples expose the same visible fixture contract in every adapter`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
    await page.addInitScript(() => localStorage.setItem("cf-theme", "system"));
    await page.goto(previewRoute(route));

    const native = await previewSignature(await selectFramework(page, "Native"));
    for (const framework of ["React", "Svelte"] as const) {
      const actual = await previewSignature(await selectFramework(page, framework));
      expect.soft(actual, `${framework} differs from Native`).toEqual(native);
    }
  });
}

test("Captcha exposes identical controlled visual states in every adapter", async ({ page }) => {
  await page.goto("/previews/captcha/");
  const signatures: Awaited<ReturnType<typeof previewSignature>>[] = [];

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const captchas = panel.locator(".cf-captcha");
    await expect(captchas).toHaveCount(5);
    await expect(captchas.nth(0)).toHaveAttribute("data-state", "idle");
    await expect(captchas.nth(1)).toHaveAttribute("data-state", "verifying");
    await expect(captchas.nth(2)).toHaveAttribute("data-state", "success");
    await expect(captchas.nth(3)).toHaveAttribute("data-state", "error");
    await expect(captchas.nth(4)).toBeDisabled();
    await expect(panel.locator(".cf-captcha__brand")).toHaveCount(0);
    signatures.push(await previewSignature(panel));
  }

  expect(signatures[1]).toEqual(signatures[0]);
  expect(signatures[2]).toEqual(signatures[0]);
});

test("Captcha showroom simulation ignores repeated starts and supports success, error, and retry", async ({
  page,
}) => {
  await page.goto("/previews/captcha/");
  const demo = page.locator("[data-captcha-interactive]");
  const captcha = demo.locator(".cf-captcha");
  const liveStatus = captcha.locator(":scope > .cf-visually-hidden");

  const runSimulation = async (randomValue: number, expectedState: "success" | "error") => {
    await page.evaluate((value) => {
      Math.random = () => value;
    }, randomValue);
    await captcha.dispatchEvent("click");
    await expect(captcha).toHaveAttribute("data-state", "verifying");
    await expect(captcha).toHaveAttribute("aria-busy", "true");

    await captcha.dispatchEvent("click");
    await expect(captcha).toHaveAttribute("data-state", "verifying");

    await expect.poll(() => captcha.getAttribute("data-state"), { timeout: 5_000 }).toBe(expectedState);
    await expect(captcha).not.toHaveAttribute("aria-busy", "true");
    await expect(liveStatus).toHaveText(
      expectedState === "success" ? "Verification complete" : "Verification failed",
    );
  };

  await expect(captcha).toHaveAttribute("data-state", "idle");
  await runSimulation(0.25, "success");
  await runSimulation(0.75, "error");
});

test("native loading button uses the shared spinner and label contract", async ({ page }) => {
  await page.goto("/previews/button/");
  const panel = await selectFramework(page, "Native");
  const loadingButton = panel.getByRole("button", { name: "Loading", exact: true });

  await expect(loadingButton.locator(".cf-button__spinner")).toHaveCount(1);
  await expect(loadingButton.locator(".cf-button__label")).toHaveText("Loading");
  await expect(loadingButton).toHaveAttribute("aria-busy", "true");
});

test("Sticker includes the attributed cofob.dev image example in every adapter", async ({ page }) => {
  await page.goto("/previews/sticker/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const image = panel.getByRole("img", {
      name: "A fox looking pleased with itself beneath the Russian caption ‘Как же я хорош’",
    });
    await expect(image).toHaveAttribute("src", "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp");
    await expect(image).toHaveAttribute("width", "192");
    await expect(image).toHaveAttribute("height", "192");
    await expect(image.locator("xpath=..")).toHaveAttribute("data-image", "true");

    const attribution = panel.getByRole("link", { name: "PhSilver sticker pack", exact: true });
    await expect(attribution).toHaveAttribute("href", "https://t.me/addstickers/PhSilver");
    await expect(attribution).toHaveAttribute("target", "_blank");
    await expect(attribution).toHaveAttribute("rel", "noopener noreferrer");
  }
});

test("AnimatedSticker lazy-loads WebM, removes its SVG, and pauses outside the viewport", async ({
  page,
}) => {
  const stickerRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().startsWith("https://sticks.cfb.wtf/animated-chris/"))
      stickerRequests.push(request.url());
  });
  await page.addInitScript(() => {
    type Record = {
      callback: IntersectionObserverCallback;
      observer: IntersectionObserver;
      target: Element;
    };
    const records: Record[] = [];
    class ControlledIntersectionObserver {
      readonly root = null;
      readonly rootMargin = "0px";
      readonly thresholds = [0];
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        records.push({ callback: this.callback, observer: this as unknown as IntersectionObserver, target });
      }
      unobserve(target: Element) {
        const index = records.findIndex((record) => record.target === target);
        if (index >= 0) records.splice(index, 1);
      }
      disconnect() {
        for (let index = records.length - 1; index >= 0; index -= 1) {
          if (records[index]?.observer === (this as unknown as IntersectionObserver))
            records.splice(index, 1);
        }
      }
      takeRecords() {
        return [];
      }
    }
    Object.defineProperty(window, "IntersectionObserver", {
      configurable: true,
      value: ControlledIntersectionObserver,
    });
    Object.defineProperties(HTMLMediaElement.prototype, {
      play: {
        configurable: true,
        value(this: HTMLMediaElement) {
          this.dataset.playCalls = String(Number(this.dataset.playCalls ?? "0") + 1);
          this.dispatchEvent(new Event("playing"));
          return Promise.resolve();
        },
      },
      pause: {
        configurable: true,
        value(this: HTMLMediaElement) {
          this.dataset.pauseCalls = String(Number(this.dataset.pauseCalls ?? "0") + 1);
        },
      },
    });
    (
      window as typeof window & {
        __intersectAnimatedSticker: (target: Element, isIntersecting?: boolean) => void;
      }
    ).__intersectAnimatedSticker = (target, isIntersecting = true) => {
      const record = records.find((candidate) => candidate.target === target);
      record?.callback([{ isIntersecting, target } as IntersectionObserverEntry], record.observer);
    };
  });

  const response = await page.goto("/previews/animated-sticker/", { waitUntil: "domcontentloaded" });
  if (!response) throw new Error("AnimatedSticker page did not return an HTTP response.");
  const html = await response.text();
  expect(html.match(/cf-animated-sticker__skeleton/gu)?.length).toBeGreaterThanOrEqual(3);
  expect(html.match(/<svg\b/gu)?.length).toBeGreaterThanOrEqual(3);
  expect(html).not.toContain("poster=");
  expect(stickerRequests).toEqual([]);

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const root = panel.getByRole("img", {
      name: "Animated cartoon rat Chris from the ‘Крис анимированный’ Telegram sticker pack.",
    });
    const video = root.locator("video");
    await expect(root.locator(".cf-animated-sticker__skeleton > svg")).toHaveCount(1);
    await expect(root.locator("img")).toHaveCount(0);
    await expect(video).not.toHaveAttribute("src", /.+/u);
    await expect(video).not.toHaveAttribute("poster", /.+/u);
    await root.evaluate((element) => {
      (
        window as typeof window & {
          __intersectAnimatedSticker: (target: Element, isIntersecting?: boolean) => void;
        }
      ).__intersectAnimatedSticker(element);
    });
    await expect(video).toHaveAttribute(
      "src",
      /^https:\/\/sticks\.cfb\.wtf\/animated-chris\/001\.[a-f0-9]{12}\.webm$/u,
    );
    await expect(video).toHaveAttribute("data-play-calls", "1");
    await expect(root).toHaveAttribute("data-state", "playing");
    await expect(root.locator(".cf-animated-sticker__skeleton")).toHaveCount(0);
    await root.evaluate((element) => {
      (
        window as typeof window & {
          __intersectAnimatedSticker: (target: Element, isIntersecting?: boolean) => void;
        }
      ).__intersectAnimatedSticker(element, false);
    });
    await expect(root).toHaveAttribute("data-state", "paused");
    await expect(video).toHaveAttribute("data-pause-calls", "1");
    await expect(root.locator(".cf-animated-sticker__skeleton")).toHaveCount(0);
    await root.evaluate((element) => {
      (
        window as typeof window & {
          __intersectAnimatedSticker: (target: Element, isIntersecting?: boolean) => void;
        }
      ).__intersectAnimatedSticker(element);
    });
    await expect(video).toHaveAttribute("data-play-calls", "2");
    await expect(root).toHaveAttribute("data-state", "playing");
    await expect(root.locator(".cf-animated-sticker__skeleton")).toHaveCount(0);
    const attribution = panel.getByRole("link", { name: "Крис анимированный", exact: true });
    await expect(attribution).toHaveAttribute("href", "https://t.me/addstickers/animated_chris");

    const staticRoot = panel.getByRole("img", {
      name: "Static first frame of animated cartoon rat Chris.",
    });
    await expect(staticRoot).toHaveAttribute("data-playback", "static");
    await expect(staticRoot).toHaveAttribute("data-state", "static");
    await expect(staticRoot.locator(".cf-animated-sticker__skeleton > svg")).toHaveCount(1);
    await expect(staticRoot.locator("video")).toHaveCount(0);
  }

  await page.evaluate(() => {
    document.documentElement.dataset.cfAnimatedStickers = "disabled";
  });
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const root = panel.getByRole("img", {
      name: "Animated cartoon rat Chris from the ‘Крис анимированный’ Telegram sticker pack.",
    });
    await expect(root).toHaveAttribute("data-state", "disabled");
    await expect(root.locator("video")).not.toHaveAttribute("src", /.+/u);
    await expect(root.locator(".cf-animated-sticker__skeleton > svg")).toHaveCount(1);
    await expect(
      panel.getByRole("img", { name: "Static first frame of animated cartoon rat Chris." }).locator("svg"),
    ).toHaveCount(1);
  }

  expect(stickerRequests.some((url) => url.endsWith(".webm"))).toBe(true);
  expect(stickerRequests.some((url) => url.endsWith(".svg") || url.endsWith(".manifest.json"))).toBe(false);
});

test("AnimatedStickerToggle synchronizes the global flag across adapters", async ({ page }) => {
  await page.goto("/previews/animated-sticker-toggle/");

  const nativePanel = await selectFramework(page, "Native");
  const nativeToggle = nativePanel.getByRole("switch", { name: "Animated stickers" });
  await expect(nativeToggle).toBeChecked();
  await nativeToggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-cf-animated-stickers", "disabled");

  const reactPanel = await selectFramework(page, "React");
  const reactToggle = reactPanel.getByRole("switch", { name: "Animated stickers" });
  await expect(reactToggle).not.toBeChecked();
  await reactToggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-cf-animated-stickers", "enabled");

  const sveltePanel = await selectFramework(page, "Svelte");
  const svelteToggle = sveltePanel.getByRole("switch", { name: "Animated stickers" });
  await expect(svelteToggle).toBeChecked();
  await svelteToggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-cf-animated-stickers", "disabled");

  await selectFramework(page, "Native");
  await expect(nativeToggle).not.toBeChecked();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-cf-animated-stickers", "disabled");
  const reloadedNativePanel = await selectFramework(page, "Native");
  await expect(reloadedNativePanel.getByRole("switch", { name: "Animated stickers" })).not.toBeChecked();
});

test("AnimatedEmoji plays at the size of the text in every adapter", async ({ page }) => {
  await page.goto("/previews/animated-emoji/");
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const emoji = panel.getByRole("img", { name: "heart" });
    await expect(emoji).toHaveAttribute("data-state", "playing");
    await expect(emoji.locator("video")).toHaveAttribute(
      "src",
      "https://sticks.cfb.wtf/telegram-emoji/2764.1186b5d3ffc9.webm",
    );
    const { width, height, fontSize } = await emoji.evaluate((element) => ({
      ...element.getBoundingClientRect().toJSON(),
      fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
    }));
    expect(width).toBeCloseTo(fontSize * 1.25, 0);
    expect(height).toBeCloseTo(width, 0);
  }

  await page.evaluate(() => {
    document.documentElement.dataset.cfAnimatedStickers = "disabled";
  });
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const emoji = panel.getByRole("img", { name: "heart" });
    await expect(emoji).toHaveAttribute("data-state", "disabled");
    await expect(emoji.locator("video")).not.toHaveAttribute("src", /.+/u);
    await expect(emoji.locator(".cf-animated-sticker__skeleton > img")).toBeVisible();
  }
});

test("AnimatedEmoji keeps its first frame with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/previews/animated-emoji/");
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const emoji = panel.getByRole("img", { name: "heart" });
    await expect(emoji).toHaveAttribute("data-state", "reduced-motion");
    await expect(emoji.locator("video")).not.toHaveAttribute("src", /.+/u);
  }
});

for (const name of ["animated-emoji", "inline-emoji"]) {
  test(`${name} takes the text color in both themes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const colors = new Set<string>();
    await page.goto(`/components/${name}/`);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((selectedTheme) => localStorage.setItem("cf-theme", selectedTheme), theme);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const emoji = page.locator('.cf-link [data-repaint="true"]').first();
      const { color, filter } = await emoji.evaluate((element) => ({
        color: getComputedStyle(element.closest("a")!).color,
        filter: getComputedStyle(element.firstElementChild!).filter,
      }));
      expect(filter).toContain(`drop-shadow(${color} `);
      colors.add(color);
    }
    expect(colors.size).toBe(2);
  });
}

const firstFrameSource = /^https:\/\/sticks\.cfb\.wtf\/.+\.first-frame\.[a-f0-9]{12}\.webp$/u;
const firstFrameImages =
  /class="cf-animated-sticker__skeleton"[^>]*>\s*<img\b[^>]*\ssrc="https:\/\/sticks\.cfb\.wtf\/[^"]+\.first-frame\.[a-f0-9]{12}\.webp"/gu;

test("sticker gallery shards packs, lazy-loads WebM, and copies names", async ({ page }) => {
  const externalSkeletonRequests: string[] = [];
  page.on("request", (request) => {
    if (/\.(?:json|svg)(?:$|\?)/u.test(request.url())) externalSkeletonRequests.push(request.url());
  });
  await page.addInitScript(() => {
    const copied: string[] = [];
    (window as typeof window & { __copiedStickerText: string[] }).__copiedStickerText = copied;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText(value: string) {
          copied.push(value);
          return Promise.resolve();
        },
      },
    });
  });

  await page.goto("/stickers/");
  const summary = await page
    .locator(".astro-page-header, header")
    .filter({ hasText: "stickers in" })
    .innerText();
  const packCounts = [...summary.matchAll(/ in (\d+) packs/gu)].map((match) => Number(match[1]));
  expect(packCounts).toHaveLength(2);
  await expect(page.locator(".astro-sticker-pack-card")).toHaveCount(packCounts[0]! + packCounts[1]!);

  const response = await page.goto("/stickers/animated-chris/", { waitUntil: "domcontentloaded" });
  if (!response) throw new Error("Animated Chris gallery did not return an HTTP response.");
  const html = await response.text();
  expect(html.match(/class="astro-sticker-card"/gu)).toHaveLength(36);
  expect(html.match(/class="cf-animated-sticker__skeleton"[^>]*>[\s\S]*?<svg\b/gu)).toHaveLength(35);
  expect(html.match(firstFrameImages)).toHaveLength(1);
  const videoTags = html.match(/<video\b[^>]*>/gu) ?? [];
  expect(videoTags).toHaveLength(36);
  expect(videoTags.every((tag) => !/\ssrc=/u.test(tag))).toBe(true);

  const firstCard = page.locator(".astro-sticker-card").first();
  const nameButton = firstCard.getByRole("button", { name: "Copy component name AnimatedChris001" });
  await nameButton.click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as typeof window & { __copiedStickerText: string[] }).__copiedStickerText.at(-1),
      ),
    )
    .toBe("AnimatedChris001");

  const lastAnimated = page.locator('.astro-sticker-card[data-sticker-kind="animated"]').last();
  const deferredVideo = lastAnimated.locator("video");
  await expect(deferredVideo).not.toHaveAttribute("src", /.+/u);
  await lastAnimated.scrollIntoViewIfNeeded();
  await expect(deferredVideo).toHaveAttribute("src", /\.webm$/u);
  expect(externalSkeletonRequests).toEqual([]);

  const videoResponse = await page.goto("/stickers/vibe-flag/", { waitUntil: "domcontentloaded" });
  if (!videoResponse) throw new Error("Vibe Flag gallery did not return an HTTP response.");
  const videoHtml = await videoResponse.text();
  expect(videoHtml.match(firstFrameImages)).toHaveLength(48);
  expect(videoHtml.match(/class="cf-animated-sticker__skeleton"[^>]*>[\s\S]*?<img\b/gu)).toHaveLength(48);
  // The first cards can already play, and a playing video removes its first frame.
  const waitingCard = page.locator('.astro-sticker-card[data-sticker-kind="animated"]').last();
  await expect(waitingCard.locator(".cf-animated-sticker__skeleton > img")).toHaveAttribute(
    "src",
    firstFrameSource,
  );
});

test("BlueLine preserves the original marker geometry and motion in every adapter", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cf-theme", "light"));
  await page.goto("/previews/blue-line/");
  const sizes: Array<{ width: number; height: number }> = [];

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const line = panel.locator(".cf-blue-line").first();
    await expect(line.locator(".cf-blue-line__content")).toHaveText("cofob.dev.");
    const inlineLayout = await panel.locator(".astro-blue-line-preview").evaluate((heading) => {
      const line = heading.querySelector<HTMLElement>(".cf-blue-line");
      const leadingText = [...heading.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.includes("Hello"),
      );
      if (!line || !leadingText) throw new Error("Expected inline marker example content");
      const range = document.createRange();
      range.selectNodeContents(leadingText);
      return {
        text: heading.textContent?.replaceAll(/\s+/g, " ").trim(),
        leadingTop: range.getBoundingClientRect().top,
        markerTop: line.getBoundingClientRect().top,
      };
    });
    expect(inlineLayout.text).toBe("Hello, cofob.dev.");
    expect(Math.abs(inlineLayout.leadingTop - inlineLayout.markerTop)).toBeLessThan(8);
    const metrics = await line.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const marker = getComputedStyle(element, "::before");
      return {
        width: bounds.width,
        height: bounds.height,
        fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
        markerWidth: Number.parseFloat(marker.width),
        markerHeight: Number.parseFloat(marker.height),
        right: Number.parseFloat(marker.right),
        bottom: Number.parseFloat(marker.bottom),
        background: marker.backgroundColor,
        animation: marker.animationName,
        transformOriginX: Number.parseFloat(marker.transformOrigin),
        marginInlineEnd: Number.parseFloat(getComputedStyle(element).marginInlineEnd),
        whiteSpace: getComputedStyle(element).whiteSpace,
      };
    });
    expect(metrics.markerWidth / metrics.width).toBeCloseTo(0.75, 1);
    expect(metrics.markerHeight / metrics.height).toBeCloseTo(0.5, 1);
    expect(metrics.right).toBeCloseTo(-4, 1);
    expect(metrics.bottom).toBeCloseTo(Math.max(2, metrics.fontSize * 0.08), 1);
    expect(metrics.background).toBe("rgb(125, 211, 252)");
    expect(metrics.animation).toContain("cf-blue-line-show");
    expect(metrics.transformOriginX).toBeCloseTo(metrics.markerWidth, 1);
    expect(metrics.marginInlineEnd).toBeCloseTo(4, 1);
    expect(metrics.whiteSpace).toBe("nowrap");
    sizes.push({ width: metrics.width, height: metrics.height });
  }

  expect(sizes[1]?.width).toBeCloseTo(sizes[0]?.width ?? 0, 0);
  expect(sizes[2]?.width).toBeCloseTo(sizes[0]?.width ?? 0, 0);
  expect(sizes[1]?.height).toBeCloseTo(sizes[0]?.height ?? 0, 0);
  expect(sizes[2]?.height).toBeCloseTo(sizes[0]?.height ?? 0, 0);

  await page.goto("/previews/animated-sticker-toggle/");
  const extremeMetrics = await page.locator(".astro-hero .cf-blue-line").evaluate((element) => ({
    contentWidth: element.getBoundingClientRect().width,
    markerWidth: Number.parseFloat(getComputedStyle(element, "::before").width),
    rootFontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  }));
  expect(extremeMetrics.contentWidth).toBeGreaterThan(extremeMetrics.markerWidth);
  expect(extremeMetrics.markerWidth).toBeLessThanOrEqual(extremeMetrics.rootFontSize * 18 + 1);
});

test("BlueLine reserves its overhang and uses the dark semantic marker", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cf-theme", "dark"));
  await page.goto("/");

  const geometry = await page.locator(".astro-brand").evaluate((brand) => {
    const line = brand.querySelector<HTMLElement>(".cf-blue-line");
    const trailingText = [...brand.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.includes("design system"),
    );
    if (!line || !trailingText) throw new Error("Expected brand line and trailing text");

    const marker = getComputedStyle(line, "::before");
    const lineBounds = line.getBoundingClientRect();
    const textRange = document.createRange();
    textRange.selectNodeContents(trailingText);
    const textBounds = textRange.getBoundingClientRect();

    return {
      markerBackground: marker.backgroundColor,
      markerBottom: Number.parseFloat(marker.bottom),
      markerWidth: Number.parseFloat(marker.width),
      transformOriginX: Number.parseFloat(marker.transformOrigin),
      markerRight: lineBounds.right - Number.parseFloat(marker.right),
      trailingTextLeft: textBounds.left,
    };
  });

  expect(geometry.markerBackground).toBe("rgb(3, 105, 161)");
  expect(geometry.markerBottom).toBeCloseTo(2, 1);
  expect(geometry.transformOriginX).toBeCloseTo(geometry.markerWidth / 2, 1);
  expect(geometry.trailingTextLeft).toBeGreaterThanOrEqual(geometry.markerRight);

  const largeMarkerBottom = await page
    .locator(".astro-hero .cf-blue-line")
    .evaluate((line) => Number.parseFloat(getComputedStyle(line, "::before").bottom));
  expect(largeMarkerBottom).toBeGreaterThan(2);
});

test("Tooltip waits one second on hover, toggles on click, stays tethered, and never shifts its trigger", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "Hover geometry is a desktop interaction.");
  test.setTimeout(30_000);

  for (const framework of frameworkNames) {
    await page.goto("/previews/tooltip/");
    const panel = await selectFramework(page, framework);
    const trigger = panel.getByRole("button", { name: "More information", exact: true });
    const tooltip = panel.getByRole("tooltip");
    const before = await trigger.boundingBox();
    await expect(tooltip).toBeHidden();
    await trigger.hover();
    await page.waitForTimeout(850);
    await expect(tooltip).toBeHidden();
    await expect(tooltip).toBeVisible({ timeout: 500 });

    const triggerBounds = await trigger.boundingBox();
    const tooltipBounds = await tooltip.boundingBox();
    expect(triggerBounds).toEqual(before);
    expect(tooltipBounds).not.toBeNull();
    expect(triggerBounds).not.toBeNull();
    if (triggerBounds && tooltipBounds) {
      const gap = triggerBounds.y - (tooltipBounds.y + tooltipBounds.height);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(16);
    }

    await page.mouse.move(0, 0);
    await expect(tooltip).toBeHidden();
    await trigger.click();
    await expect(tooltip).toBeVisible();
    await trigger.click();
    await expect(tooltip).toBeHidden();
    expect(await trigger.boundingBox()).toEqual(before);
  }
});

test("Dialog examples render the same platform surface and entrance motion", async ({ page }) => {
  const states: Array<{ text: string; width: number; height: number }> = [];

  for (const framework of frameworkNames) {
    await page.goto("/previews/dialog/");
    const panel = await selectFramework(page, framework);
    const trigger = panel.getByRole("button", { name: "Open dialog", exact: true });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close dialog", exact: true })).toBeVisible();
    const state = await dialog.evaluate((element) => {
      return {
        text: (element as HTMLElement).innerText.replaceAll(/\s+/g, " ").trim(),
        width: element.clientWidth,
        height: element.clientHeight,
        animation: getComputedStyle(element).animationName,
      };
    });
    expect(state.animation).toContain("cf-dialog-enter");
    states.push(state);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }

  expect(states[1]).toEqual(states[0]);
  expect(states[2]).toEqual(states[0]);
});

test("Accordion switches equal-height examples without moving following page content", async ({ page }) => {
  for (const framework of frameworkNames) {
    await page.goto("/previews/accordion/");
    const panel = await selectFramework(page, framework);
    const next = page.locator(".cf-footer");
    const before = await next.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const toggle = panel.locator("summary", { hasText: "Which frameworks?" });
    await toggle.click();
    await page.waitForTimeout(400);
    const after = await next.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    expect(after).toBeCloseTo(before, 0);
  }
});

test("ResponsiveImage swaps to the dark artwork for an explicit dark theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cf-theme", "light"));
  await page.goto("/previews/responsive-image/");
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const light = panel.locator(".cf-responsive-image__light");
    const dark = panel.locator(".cf-responsive-image__dark");
    await expect(light).toBeVisible();
    await expect(dark).toBeHidden();
    await page.locator("html").evaluate((root) => {
      root.dataset.theme = "dark";
      root.dataset.themePreference = "dark";
    });
    await expect(light).toBeHidden();
    await expect(dark).toBeVisible();
    await page.locator("html").evaluate((root) => {
      root.dataset.theme = "light";
      root.dataset.themePreference = "light";
    });
  }
});

test("ResponsiveImage keeps its only artwork visible in a dark theme", async ({ page }) => {
  await page.goto("/previews/responsive-image/");
  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const image = panel.locator(".cf-responsive-image__light");
    await panel.locator(".cf-responsive-image").evaluate((figure) => {
      figure.removeAttribute("data-has-dark-image");
      figure.querySelector(".cf-responsive-image__dark")?.remove();
    });
    await page.locator("html").evaluate((root) => {
      root.dataset.theme = "dark";
      root.dataset.themePreference = "dark";
    });
    await expect(image).toBeVisible();
    await page.locator("html").evaluate((root) => {
      root.dataset.theme = "light";
      root.dataset.themePreference = "light";
    });
  }
});

test("ToastProvider and ToastViewport create one matching bottom-right notification that expires", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "chromium-desktop",
    "Viewport placement is covered once at desktop size.",
  );
  test.setTimeout(45_000);
  const borders: string[] = [];

  for (const slug of ["toast-provider", "toast-viewport"] as const) {
    for (const framework of frameworkNames) {
      await page.goto(`/previews/${slug}/`);
      const panel = await selectFramework(page, framework);
      await panel.getByRole("button", { name: "Show toast", exact: true }).click();
      const toast = page.locator(".cf-toast", { hasText: "Saved" });
      await expect(toast).toHaveCount(1);
      await expect(toast).toContainText("Your preferences are up to date.");
      await page.waitForTimeout(350);
      const state = await toast.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          right: window.innerWidth - bounds.right,
          bottom: window.innerHeight - bounds.bottom,
          border: style.borderColor,
          animation: style.animationName,
        };
      });
      expect(state.right).toBeGreaterThanOrEqual(0);
      expect(state.right).toBeLessThanOrEqual(32);
      expect(state.bottom).toBeGreaterThanOrEqual(0);
      expect(state.bottom).toBeLessThanOrEqual(32);
      expect(state.animation).toContain("cf-toast-enter");
      borders.push(state.border);
      await expect(toast).toHaveCount(0, { timeout: 6000 });
    }
  }

  expect(new Set(borders).size).toBe(1);
});

test("theme choice persists and updates the resolved theme", async ({ page }) => {
  await page.goto("/");
  const toggle = await visibleShowroomThemeToggle(page);
  await expect(toggle).toHaveAttribute("data-preference", "dark");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  await expect(toggle).toHaveAttribute("data-preference", "system");
});

test("hydrated component previews never overwrite the saved page theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cf-theme", "dark"));
  await page.goto("/previews/");

  const themeIslands = page.locator("#theme-provider astro-island, #theme-toggle astro-island");
  await expect(themeIslands).toHaveCount(4);
  await expect
    .poll(() => themeIslands.evaluateAll((islands) => islands.every((island) => !island.hasAttribute("ssr"))))
    .toBe(true);

  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("cf-theme"))).toBe("dark");
});

test("system theme follows live prefers-color-scheme changes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("cf-theme", "system"));
  await page.goto("/");

  const root = page.locator("html");
  const toggle = page.locator("[data-showroom-theme]");
  await expect(root).toHaveAttribute("data-theme-preference", "system");
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect(toggle).toHaveAttribute("data-preference", "system");

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(toggle).toHaveAttribute("data-preference", "system");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "light");
});

test("ThemeScript resolves system preference before hydration", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("cf-theme", "system"));

  let blockedScriptRequests = 0;
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") {
      blockedScriptRequests += 1;
      await route.abort();
      return;
    }
    await route.continue();
  });

  const response = await page.goto("/", { waitUntil: "domcontentloaded" });
  if (!response) throw new Error("The showroom document did not return an HTTP response.");
  const html = await response.text();
  const themeCodeIndex = html.indexOf("localStorage.getItem");
  const themeScriptIndex = html.lastIndexOf("<script", themeCodeIndex);
  const headCloseIndex = html.toLowerCase().indexOf("</head>");

  expect(themeCodeIndex).toBeGreaterThan(themeScriptIndex);
  expect(themeScriptIndex).toBeGreaterThan(-1);
  expect(themeScriptIndex).toBeLessThan(headCloseIndex);
  expect(blockedScriptRequests).toBeGreaterThan(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(9, 9, 11)");
  await expect(page.locator("[data-showroom-theme]")).toHaveAttribute("data-preference", "system");
});

test("saved explicit theme label is correct before external scripts run", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cf-theme", "dark"));
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") await route.abort();
    else await route.continue();
  });

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const visibleLabel = await page
    .locator("[data-cf-theme-label]")
    .first()
    .evaluate((element) => getComputedStyle(element, "::before").content.replaceAll('"', ""));
  expect(visibleLabel).toBe("Dark");
});

test("theme toggle active feedback never changes document geometry", async ({ page }) => {
  await page.goto("/");
  const toggle = await visibleShowroomThemeToggle(page);
  const before = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }));
  const box = await toggle.boundingBox();
  if (!box) throw new Error("Theme toggle has no layout box.");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const active = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }));
  await page.mouse.up();
  expect(active).toEqual(before);
  expect(active.width).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
});

test("native Checkbox and Switch use the visual control contract and toggle natively", async ({ page }) => {
  await page.goto("/previews/checkbox/");
  let panel = page.locator('[data-framework-panel="native"]');
  const checkbox = panel.locator('.cf-checkbox input[type="checkbox"]').first();
  const checkboxControl = panel.locator(".cf-checkbox__control").first();
  await expect(checkbox).toBeChecked();
  await expect(checkboxControl).toBeVisible();
  await panel.locator(".cf-checkbox").first().click();
  await expect(checkbox).not.toBeChecked();

  await page.goto("/previews/switch/");
  panel = page.locator('[data-framework-panel="native"]');
  const switchInput = panel.locator('.cf-switch input[role="switch"]').first();
  const switchTrack = panel.locator(".cf-switch__track").first();
  await expect(switchInput).toBeChecked();
  await expect(switchTrack).toBeVisible();
  await panel.locator(".cf-switch").first().click();
  await expect(switchInput).not.toBeChecked();
});

test.describe("CSS-only showroom theme", () => {
  test.use({ javaScriptEnabled: false });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`the original dark design remains active without JavaScript in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");

      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "dark");
      await expect(page.locator("body")).toHaveCSS("background-color", "rgb(9, 9, 11)");
    });
  }
});

test("native dialog controller opens and closes the platform dialog", async ({ page }) => {
  await page.goto("/previews/dialog/");
  await page.getByRole("button", { name: "Open dialog" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).not.toBeVisible();
});

test("native menu supports roving focus, typeahead, Escape, and focus return", async ({ page }) => {
  await page.goto("/previews/dropdown-menu/");
  const trigger = page.getByRole("button", { name: "Actions" });
  await trigger.focus();
  await trigger.press("ArrowDown");
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Archive" })).toBeFocused();
  await page.keyboard.press("d");
  await expect(page.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("native tabs and accordion expose complete keyboard flows", async ({ page }) => {
  await page.goto("/previews/tabs/");
  const nativePanel = page.locator('[data-framework-panel="native"]');
  const reactTab = nativePanel.getByRole("tab", { name: "React" });
  await reactTab.focus();
  await reactTab.press("ArrowRight");
  await expect(nativePanel.getByRole("tab", { name: "Svelte" })).toHaveAttribute("aria-selected", "true");
  await expect(nativePanel.getByRole("tabpanel", { name: "Svelte" })).toBeVisible();

  await page.goto("/previews/accordion/");
  const accordionNativePanel = page.locator('[data-framework-panel="native"]');
  const first = accordionNativePanel.locator("summary", { hasText: "What is shared?" });
  const second = accordionNativePanel.locator("summary", { hasText: "Which frameworks?" });
  await first.focus();
  await first.press("End");
  await expect(second).toBeFocused();
  await second.press("Enter");
  await expect(second.locator("..")).toHaveAttribute("open", "");
  await expect(first.locator("..")).not.toHaveAttribute("open", "");
});

test("native tooltip and toast remain keyboard operable", async ({ page }) => {
  await page.goto("/previews/tooltip/");
  const tooltipPanel = await selectFramework(page, "Native");
  const trigger = tooltipPanel.getByRole("button", { name: "More information", exact: true });
  await trigger.focus();
  await expect(tooltipPanel.getByRole("tooltip")).toBeVisible({ timeout: 1_000 });
  await trigger.press("Escape");
  await expect(tooltipPanel.getByRole("tooltip")).not.toBeVisible();

  await page.goto("/previews/toast-provider/");
  const toastPanel = await selectFramework(page, "Native");
  await toastPanel.getByRole("button", { name: "Show toast", exact: true }).click();
  const toast = page.getByRole("status");
  await expect(toast).toContainText("Saved");
  await page.getByRole("button", { name: "Dismiss notification", exact: true }).click();
  await expect(toast).not.toBeVisible();
});

test("reduced motion and forced colors preserve usable feedback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  await page.goto("/previews/button/");
  const button = page.getByRole("button", { name: "Primary" });
  await button.focus();
  const presentation = await button.evaluate((element) => {
    const styles = getComputedStyle(element);
    const duration = styles.transitionDuration.endsWith("ms")
      ? Number.parseFloat(styles.transitionDuration)
      : Number.parseFloat(styles.transitionDuration) * 1000;
    return {
      duration,
      outlineStyle: styles.outlineStyle,
      outlineWidth: Number.parseFloat(styles.outlineWidth),
    };
  });
  expect(presentation.duration).toBeLessThanOrEqual(0.01);
  expect(presentation.outlineStyle).not.toBe("none");
  expect(presentation.outlineWidth).toBeGreaterThanOrEqual(3);

  await page.goto("/previews/terminal-code-block/");
  const terminalPanel = await selectFramework(page, "Native");
  const styledOutput = terminalPanel.locator(".cf-terminal-output__token").nth(1);
  const forcedPresentation = await styledOutput.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      color: styles.color,
      decorationColor: styles.textDecorationColor,
      backgroundColor: styles.backgroundColor,
    };
  });
  expect(forcedPresentation.decorationColor).toBe(forcedPresentation.color);
  expect(forcedPresentation.backgroundColor).toMatch(/^rgba\(.+, 0\)$/);
  const terminalLink = terminalPanel.getByRole("link", { name: "design.cofob.dev" });
  await terminalLink.focus();
  await expect(terminalLink).toBeFocused();
  expect(
    Number.parseFloat(await terminalLink.evaluate((element) => getComputedStyle(element).outlineWidth)),
  ).toBe(3);
});

for (const framework of frameworkNames) {
  test(`${framework} adapter passes the core interactive keyboard flows`, async ({ page }) => {
    await page.goto("/previews/dialog/");
    let panel = await selectFramework(page, framework);
    await panel.getByRole("button", { name: "Open dialog" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();

    await page.goto("/previews/dropdown-menu/");
    panel = await selectFramework(page, framework);
    const menuTrigger = panel.locator("button").first();
    await menuTrigger.focus();
    await menuTrigger.press("ArrowDown");
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(page.getByRole("menuitem").first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(
      panel.locator('[role="menuitem"]:not([disabled]):not([aria-disabled="true"])').last(),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menuTrigger).toBeFocused();

    await page.goto("/previews/tabs/");
    panel = await selectFramework(page, framework);
    const tabs = panel.getByRole("tab");
    await tabs.first().focus();
    await tabs.first().press("ArrowRight");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");

    await page.goto("/previews/accordion/");
    panel = await selectFramework(page, framework);
    const summaries = panel.locator("summary");
    await summaries.first().focus();
    await summaries.first().press("End");
    await expect(summaries.last()).toBeFocused();

    await page.goto("/previews/tooltip/");
    panel = await selectFramework(page, framework);
    const tooltipTrigger = panel.locator("button").first();
    await tooltipTrigger.focus();
    await expect(page.getByRole("tooltip")).toBeVisible({ timeout: 1_000 });
    await tooltipTrigger.press("Escape");
    await expect(page.getByRole("tooltip")).not.toBeVisible();

    await page.goto("/previews/toast-provider/");
    panel = await selectFramework(page, framework);
    await panel.locator("button").first().click();
    await expect(page.getByRole("status").or(page.getByRole("alert"))).toBeVisible();

    await page.goto("/previews/combobox/");
    panel = await selectFramework(page, framework);
    const combobox = panel.getByRole("combobox", { name: "Framework" });
    await combobox.fill("svelte");
    await combobox.press("ArrowDown");
    const activeOption = panel.getByRole("option", { name: /Svelte/ });
    const activeOptionId = await activeOption.getAttribute("id");
    if (!activeOptionId) throw new Error(`${framework} combobox active option has no id.`);
    await expect(combobox).toHaveAttribute("aria-activedescendant", activeOptionId);
    await combobox.press("Enter");
    await expect(combobox).toHaveValue("Svelte");
    await expect(combobox).toHaveAttribute("aria-expanded", "false");
    await expect(panel.locator('input[type="hidden"][name="framework"]')).toHaveValue("svelte");

    await page.goto("/previews/drawer/");
    panel = await selectFramework(page, framework);
    const drawerTrigger = panel.getByRole("button", { name: "Open filters" });
    await drawerTrigger.click();
    await expect(page.getByRole("dialog", { name: "Filter components" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Filter components" })).not.toBeVisible();
    await expect(drawerTrigger).toBeFocused();

    for (const mediaComponent of ["audio-player", "video-player"] as const) {
      await page.goto(`/previews/${mediaComponent}/`);
      panel = await selectFramework(page, framework);
      if (mediaComponent === "video-player") {
        const player = panel.locator(".cf-video-player");
        const start = player.locator(".cf-video-player__start");
        await expect(player).toHaveAttribute("data-started", "false");
        await expect(start).toBeVisible();
        await expect(player.locator(".cf-video-player__controls")).toBeHidden();
        await start.click();
        await expect(player).toHaveAttribute("data-started", "true");
        await expect(start).toBeHidden();
        const controls = player.locator(".cf-video-player__controls");
        await expect(controls).toBeVisible();
        await page.mouse.move(0, 0);
        await expect(controls).toHaveCSS("opacity", "0");
        await player.hover();
        await expect(controls).toHaveCSS("opacity", "1");
      }
      const timeline = panel.getByRole("slider", { name: "Playback position" });
      await timeline.focus();
      await timeline.press("ArrowRight");
      await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(0);
    }
  });
}

test("CircularProgress loops smoothly across its animation boundary", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "Animation timing only needs one viewport.");
  await page.goto("/previews/circular-progress/");

  const graphic = page
    .locator('.cf-circular-progress[data-animated="true"] .cf-circular-progress__graphic')
    .first();
  const boundaryDelta = await graphic.evaluate((element) => {
    const animation = element.getAnimations()[0];
    if (!animation) throw new Error("CircularProgress has no animation.");
    animation.pause();

    const angleAt = (time: number) => {
      animation.currentTime = time;
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
    };

    const before = angleAt(899);
    const after = angleAt(901);
    return ((after - before + 540) % 360) - 180;
  });

  expect(Math.abs(boundaryDelta)).toBeLessThan(2);
});

test("VideoPlayer fullscreen fills the viewport and supports keyboard shortcuts", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "Fullscreen is verified in a desktop browser.");
  await page.goto("/previews/video-player/");

  for (const framework of frameworkNames) {
    const panel = await selectFramework(page, framework);
    const player = panel.locator(".cf-video-player");
    const start = player.locator(".cf-video-player__start");
    await expect(player).toHaveAttribute("data-started", "false");
    await expect(start).toBeVisible();
    await expect(player.locator(".cf-video-player__controls")).toBeHidden();
    await start.click();
    await expect(player).toHaveAttribute("data-started", "true");
    await expect(start).toBeHidden();
    await expect(player.locator(".cf-video-player__controls")).toBeVisible();
    await player.getByRole("button", { name: "Pause video" }).click();
    const fullscreenButton = panel.getByRole("button", { name: "Enter fullscreen" });
    await fullscreenButton.focus();
    await fullscreenButton.press("Enter");
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);

    const fullscreenPlayer = page.locator(".cf-video-player:fullscreen");
    await expect(fullscreenPlayer).toBeFocused();
    await expect(fullscreenPlayer.locator(".cf-video-player__caption")).toBeHidden();
    const coverage = await fullscreenPlayer.locator(".cf-video-player__frame").evaluate((frame) => {
      const rect = frame.getBoundingClientRect();
      const rootRect = frame.closest(".cf-video-player")?.getBoundingClientRect();
      return {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        rootLeft: rootRect?.left,
        rootTop: rootRect?.top,
        rootRight: rootRect?.right,
        rootBottom: rootRect?.bottom,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        documentOverflow: getComputedStyle(document.documentElement).overflow,
        scrollbarGutter: getComputedStyle(document.documentElement).scrollbarGutter,
      };
    });
    expect(coverage).toEqual({
      left: 0,
      top: 0,
      right: coverage.viewportWidth,
      bottom: coverage.viewportHeight,
      rootLeft: 0,
      rootTop: 0,
      rootRight: coverage.viewportWidth,
      rootBottom: coverage.viewportHeight,
      viewportWidth: coverage.viewportWidth,
      viewportHeight: coverage.viewportHeight,
      documentOverflow: "hidden",
      scrollbarGutter: "auto",
    });

    await page.keyboard.press("Space");
    await expect(fullscreenPlayer).toHaveAttribute("data-state", "playing");
    await page.keyboard.press("Space");
    await expect(fullscreenPlayer).toHaveAttribute("data-state", "paused");
    await page.keyboard.press("k");
    await expect(fullscreenPlayer).toHaveAttribute("data-state", "playing");
    await page.keyboard.press("k");
    await expect(fullscreenPlayer).toHaveAttribute("data-state", "paused");

    const timeline = fullscreenPlayer.getByRole("slider", { name: "Playback position" });
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => Number(await timeline.inputValue())).toBeGreaterThan(0);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(async () => Number(await timeline.inputValue())).toBe(0);

    const muted = await fullscreenPlayer.getAttribute("data-muted");
    await page.keyboard.press("m");
    await expect(fullscreenPlayer).not.toHaveAttribute("data-muted", muted ?? "");
    const volume = fullscreenPlayer.getByRole("slider", { name: "Volume" });
    const initialVolume = Number(await volume.inputValue());
    await page.keyboard.press("ArrowDown");
    await expect.poll(async () => Number(await volume.inputValue())).toBeLessThan(initialVolume);
    await page.keyboard.press("ArrowUp");
    await expect.poll(async () => Number(await volume.inputValue())).toBe(initialVolume);

    await page.keyboard.press("f");
    await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
    await expect(fullscreenButton).toBeFocused();
  }
});

for (const route of accessibilityRoutes) {
  for (const theme of ["light", "dark"] as const) {
    test(`@a11y ${route} has no axe violations in ${theme}`, async ({ page }) => {
      await page.addInitScript((selectedTheme) => localStorage.setItem("cf-theme", selectedTheme), theme);
      await page.goto(route);
      const results = await new AxeBuilder({ page }).exclude("iframe").analyze();
      expectNoAxeViolations(`${route} in ${theme}`, results.violations);
    });
  }
}

// DOM semantics only need one browser viewport. The mobile project leaves out tests with this tag.
test.describe("component detail accessibility", { tag: "@desktop-only" }, () => {
  test("@a11y covers at least one component", () => {
    expect(componentRoutes.length).toBeGreaterThan(0);
  });

  for (const route of componentRoutes) {
    test(`@a11y ${route} includes violation-free HTML, React, and Svelte panels`, async ({ page }) => {
      // One page has three frameworks to check.
      test.slow();
      // Without motion, a color cannot be in the middle of a transition.
      await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await page.addInitScript(() => localStorage.setItem("cf-theme", "system"));
      await page.goto(route);

      const failures: Array<{ framework: string; violations: unknown[] }> = [];
      for (const framework of docsFrameworkNames) {
        await page.getByRole("tab", { name: framework, exact: true }).first().click();
        await expectHydrated(page);
        // The toolbar of an editor is faded until the editor is ready.
        await expect(page.locator('.cf-rich-text-editor:not([data-state="ready"]):visible')).toHaveCount(0);
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
        const results = await new AxeBuilder({ page })
          .include(`[data-framework-view="${docsFrameworks[framework]}"]`)
          .analyze();
        if (results.violations.length > 0) failures.push({ framework, violations: results.violations });
      }
      expectNoAxeViolations(`${route} accessibility failures`, failures);
    });
  }
});

// The first full-page screenshot can change the page height by one pixel. Playwright then needs more attempts
// to get two equal screenshots, and each attempt on a long page takes seconds on a CI runner.
const fullPageScreenshot = { fullPage: true, timeout: 30_000 };

test("@visual component overview remains stable in explicit and system themes", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/previews/");
  await page.evaluate(() => localStorage.setItem("cf-theme", "light"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "light");
  await expect(page).toHaveScreenshot("components-light.png", fullPageScreenshot);
  await page.evaluate(() => localStorage.setItem("cf-theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "dark");
  await expect(page).toHaveScreenshot("components-dark.png", fullPageScreenshot);

  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => localStorage.setItem("cf-theme", "system"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page).toHaveScreenshot("components-system-dark.png", fullPageScreenshot);
});

test("@visual sticker pack gallery remains stable in both themes", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/stickers/");
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((selectedTheme) => localStorage.setItem("cf-theme", selectedTheme), theme);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", theme);
    // The page has all packs, so a picture of the complete page would change with each new pack.
    await expect(page).toHaveScreenshot(`stickers-${theme}.png`);
  }
});

test("@visual sticker copy card remains stable", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("cf-theme", "system"));
  await page.goto("/stickers/animated-chris/");
  const card = page.locator(".astro-sticker-card").first();
  await expect(card).toHaveScreenshot("sticker-copy-card.png");
});

test("@visual AnimatedSticker preserves its first frame under reduced motion", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("cf-theme", "light"));
  await page.goto("/previews/animated-sticker/");
  const panel = page.locator('[data-framework-panel="native"]');
  const root = panel.getByRole("img", {
    name: "Animated cartoon rat Chris from the ‘Крис анимированный’ Telegram sticker pack.",
  });
  await expect(root).toHaveAttribute("data-state", "reduced-motion");
  await expect(root.locator("video")).not.toHaveAttribute("src", /.+/u);
  await expect(panel).toHaveScreenshot("animated-sticker-reduced-motion.png");
});

test("@visual AsciinemaPlayer remains stable across themes and media preferences", async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("cf-theme") === null) localStorage.setItem("cf-theme", "light");
  });
  await page.goto("/previews/asciinema-player/");

  const preview = page.locator("[data-framework-preview]");
  const player = preview.locator('[data-framework-panel="native"] [data-cf-asciinema-player]');
  await expect(player).toHaveAttribute("data-state", "ready");
  await expect(player.locator(".ap-term-text")).toContainText("cofob design system");
  await page.getByRole("tab", { name: "Native", exact: true }).hover();
  await expect(preview).toHaveScreenshot("asciinema-player-light.png");
  await player.locator(".ap-player").hover();
  await expect(player.locator(".ap-control-bar")).toHaveCSS("opacity", "1");
  await expect(preview).toHaveScreenshot("asciinema-player-controls-light.png");

  await page.evaluate(() => localStorage.setItem("cf-theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(player).toHaveAttribute("data-state", "ready");
  await expect(player.locator(".ap-term-text")).toContainText("cofob design system");
  await page.getByRole("tab", { name: "Native", exact: true }).hover();
  await expect(preview).toHaveScreenshot("asciinema-player-dark.png");
  await player.locator(".ap-player").hover();
  await expect(player.locator(".ap-control-bar")).toHaveCSS("opacity", "1");
  await expect(preview).toHaveScreenshot("asciinema-player-controls-dark.png");

  await page.getByRole("tab", { name: "Native", exact: true }).hover();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(preview).toHaveScreenshot("asciinema-player-reduced-motion.png");

  await page.emulateMedia({ forcedColors: "active", reducedMotion: "no-preference" });
  await player.locator(".ap-player").hover();
  await expect(player.locator(".ap-control-bar")).toHaveCSS("opacity", "1");
  await expect(preview).toHaveScreenshot("asciinema-player-forced-colors.png", {
    maxDiffPixelRatio: 0,
  });
});

test("@visual React and Svelte representative states remain stable", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("cf-theme", "system"));

  for (const framework of ["React", "Svelte"] as const) {
    const adapter = framework.toLowerCase();

    await page.goto("/previews/button/");
    let panel = await selectFramework(page, framework);
    await expect(panel).toHaveScreenshot(`${adapter}-button-states.png`);

    await page.goto("/previews/text-field/");
    panel = await selectFramework(page, framework);
    await expect(panel).toHaveScreenshot(`${adapter}-text-field-error-states.png`);

    await page.goto("/previews/dialog/");
    panel = await selectFramework(page, framework);
    await panel.getByRole("button", { name: "Open dialog" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveScreenshot(`${adapter}-dialog-open.png`);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  }
});

for (const framework of ["React", "Svelte"] as const) {
  test(`@visual every ${framework} component remains stable in both themes`, async ({ page }) => {
    // The page has all components, and each one needs a click.
    test.setTimeout(300_000);
    const adapter = framework.toLowerCase();
    await page.goto("/previews/");
    await page.evaluate(() => localStorage.setItem("cf-theme", "light"));
    await page.reload();
    await selectEveryOverviewFramework(page, framework);
    await expect(page).toHaveScreenshot(`components-${adapter}-light.png`, fullPageScreenshot);

    await page.evaluate(() => {
      localStorage.setItem("cf-theme", "dark");
      document.documentElement.dataset.theme = "dark";
      document.documentElement.dataset.themePreference = "dark";
      document.documentElement.style.colorScheme = "dark";
    });
    await expect(page).toHaveScreenshot(`components-${adapter}-dark.png`, fullPageScreenshot);
  });
}

for (const saved of ["native", "react"]) {
  test(`scripts of HTML examples run when the page opens with ${saved}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), saved);
    await page.goto("/components/tabs/");
    await page.getByRole("tab", { name: "HTML", exact: true }).click();
    const tabs = page.locator('[data-example="Tabs/vertical"]').getByRole("tab");
    await expect(tabs.nth(1)).toHaveAttribute("tabindex", "-1");
    await tabs.nth(0).focus();
    await page.keyboard.press("ArrowDown");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    expect(errors).toEqual([]);
  });
}

test("the home page shows working components with links to their pages", async ({ page }) => {
  await page.goto("/");
  const samples = page.getByRole("list", { name: "Components" }).locator(":scope > li");
  await expect(samples).toHaveCount(10);
  for (const href of await samples
    .locator(":scope > a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href"))))
    expect(componentRoutes).toContain(href);
  await page.getByRole("tab", { name: "Logs" }).click();
  await expect(page.getByRole("tabpanel", { name: "Logs" })).toBeVisible();
  await page.getByRole("button", { name: "Increase Guests" }).click();
  await expect(page.getByRole("spinbutton", { name: "Guests" })).toHaveValue("3");
  const ids = await page.locator("[id]").evaluateAll((elements) => elements.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
});
