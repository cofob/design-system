import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const components = [
  { slug: "grid", root: ".cf-grid", count: 1 },
  { slug: "button-group", root: ".cf-button-group", count: 4 },
  { slug: "kbd", root: ".cf-kbd", count: 4 },
  { slug: "description-list", root: ".cf-description-list", count: 2 },
  { slug: "stat", root: ".cf-stat", count: 4 },
  { slug: "timeline", root: ".cf-timeline", count: 1 },
  { slug: "visually-hidden", root: ".cf-visually-hidden", count: 2 },
  { slug: "figure", root: ".cf-figure", count: 2 },
] as const;
const adapters = ["native", "react", "svelte"] as const;
type Adapter = (typeof adapters)[number];

async function openAdapter(page: Page, adapter: Adapter) {
  const preview = page.locator("[data-framework-preview]");
  const tab = preview.locator(`[data-framework-tab="${adapter}"]`);
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 500 });
  }).toPass();
  const panel = preview.locator(`[data-framework-panel="${adapter}"]`);
  await expect(panel).toBeVisible();
  return panel;
}

for (const { slug, root, count } of components) {
  test(`${slug} has no axe violations in either theme and renders the same in every adapter`, async ({
    page,
  }) => {
    for (const theme of ["light", "dark"] as const) {
      await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
      await page.goto(`/previews/${slug}/`);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const results = [];
      for (const adapter of adapters) {
        const panel = await openAdapter(page, adapter);
        await expect(panel.locator(root)).toHaveCount(count);
        const axe = await new AxeBuilder({ page })
          .include(`[data-framework-panel="${adapter}"]`)
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(axe.violations, `${slug} ${adapter} ${theme}`).toEqual([]);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${slug} ${adapter} overflow`).toBeLessThanOrEqual(0);

        results.push({
          aria: await panel.locator(".astro-demo").ariaSnapshot(),
          nodes: await panel.locator(root).evaluateAll((nodes, rootClass) => {
            const describe = (element: Element) => {
              const { width, height } = element.getBoundingClientRect();
              const attributes = [...element.attributes]
                .filter(({ name }) => /^(?:role|datetime|aria-|data-(?!astro))/u.test(name))
                .map(({ name, value }) => `${name}=${value}`)
                .sort();
              return {
                tag: element.tagName,
                className: element.className,
                attributes,
                width: Math.round(width),
                height: Math.round(height),
              };
            };
            return nodes.flatMap((node) => [
              describe(node),
              ...[...node.querySelectorAll(`[class*="${rootClass.slice(1)}__"]`)].map(describe),
            ]);
          }, root),
        });
      }
      expect(results[1], `${slug} React ${theme}`).toEqual(results[0]);
      expect(results[2], `${slug} Svelte ${theme}`).toEqual(results[0]);
    }
  });
}

test("Grid drops columns by container width and never exceeds the requested count", async ({ page }) => {
  await page.goto("/previews/grid/");
  for (const adapter of adapters) {
    const panel = await openAdapter(page, adapter);
    const counts = await panel.locator(".cf-grid").evaluate((grid: HTMLElement) => {
      const columns = () =>
        getComputedStyle(grid)
          .gridTemplateColumns.split(" ")
          .filter((track) => track !== "0px").length;
      grid.parentElement!.style.inlineSize = "2000px";
      grid.style.maxInlineSize = "none";
      grid.style.justifySelf = "start";
      const measure = (width: string) => {
        grid.style.inlineSize = width;
        return columns();
      };
      const fixed = ["1200.33px", "448px", "447px", "296px", "295px", "120px"].map(measure);
      // Every fractional width must keep all three tracks: rounding must not drop one.
      let stable = true;
      for (let width = 500; width < 560; width += 0.37) stable &&= measure(`${width}px`) === 3;
      delete grid.dataset.columns;
      return { fixed, stable, auto: measure("1200px") };
    });
    // Three 9rem columns and two 0.5rem gaps need 448px, two columns need 296px.
    expect(counts, adapter).toEqual({ fixed: [3, 3, 2, 2, 1, 1], stable: true, auto: 3 });
  }
});

test("ButtonGroup joins neighbours and keeps the focused button above them", async ({ page }) => {
  await page.goto("/previews/button-group/");
  for (const adapter of adapters) {
    const panel = await openAdapter(page, adapter);
    const group = panel.getByRole("group", { name: "Range" });
    const [day, week] = [
      group.getByRole("button", { name: "Day" }),
      group.getByRole("button", { name: "Week" }),
    ];
    await day.focus();
    await page.keyboard.press("Tab");
    await expect(week, adapter).toBeFocused();
    await expect(week).toHaveCSS("z-index", "1");
    const [first, second] = [await day.boundingBox(), await week.boundingBox()];
    expect(second!.x, adapter).toBeCloseTo(first!.x + first!.width - 1, 1);
    await expect(day).toHaveCSS("border-radius", "8px 0px 0px 8px");
    await expect(week).toHaveCSS("border-radius", "0px");

    const order = panel.getByRole("group", { name: "Order" });
    await expect(order.getByRole("button").first()).toHaveCSS("border-radius", "8px 8px 0px 0px");
    await expect(order.getByRole("button").last()).toHaveCSS("border-radius", "0px 0px 8px 8px");
  }
});

test("DescriptionList stacks a side-by-side row in a narrow container", async ({ page }) => {
  await page.goto("/previews/description-list/");
  for (const adapter of adapters) {
    const panel = await openAdapter(page, adapter);
    const layouts = await panel
      .locator('.cf-description-list[data-layout="side-by-side"]')
      .evaluate((list: HTMLElement) => {
        list.parentElement!.style.maxInlineSize = "none";
        const row = list.querySelector("div")!;
        const extra = document.createElement("dd");
        extra.textContent = "Second value";
        row.append(extra);
        return [600, 280].map((width) => {
          list.style.inlineSize = `${width}px`;
          const [term, first, second] = [...row.children].map((child) => child.getBoundingClientRect());
          return {
            beside: first!.left > term!.right && first!.top < term!.bottom,
            aligned: Math.abs(first!.left - second!.left) < 0.5,
            below: second!.top >= first!.bottom - 0.5,
            fits: second!.right <= list.getBoundingClientRect().right + 0.5,
          };
        });
      });
    expect(layouts, adapter).toEqual([
      { beside: true, aligned: true, below: true, fits: true },
      { beside: false, aligned: true, below: true, fits: true },
    ]);
  }
});

test("VisuallyHidden shows its focusable content only while it has focus", async ({ page }) => {
  await page.goto("/previews/visually-hidden/");
  for (const adapter of adapters) {
    const panel = await openAdapter(page, adapter);
    await expect(panel.getByRole("link", { name: "Read more about the July release" })).toBeVisible();
    const wrapper = panel.locator('.cf-visually-hidden[data-focusable="true"]');
    expect((await wrapper.boundingBox())!.width, adapter).toBe(1);
    await panel.getByRole("link", { name: "Read more about the July release" }).focus();
    await page.keyboard.press("Tab");
    await expect(wrapper.getByRole("link")).toBeFocused();
    expect((await wrapper.boundingBox())!.width, adapter).toBeGreaterThan(100);
    await page.keyboard.press("Shift+Tab");
    expect((await wrapper.boundingBox())!.width, adapter).toBe(1);
  }
});

test("trend and status meaning survive forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/previews/stat/");
  for (const adapter of adapters) {
    const panel = await openAdapter(page, adapter);
    const trends = panel.locator(".cf-stat__trend");
    await expect(trends.nth(1)).toHaveText(/Down, favorable:\s*↓\s*0\.1 points\s*✓/u);
    await expect(trends.nth(2)).toHaveText(/Up, unfavorable:\s*↑\s*12 seconds\s*!/u);
    await expect(trends.nth(3)).toHaveText(/No change:\s*→\s*0/u);
  }
});

test("ButtonGroup rounds a trigger inside a menu root but not buttons inside its floating content", async ({
  page,
}) => {
  await page.goto("/previews/button-group/");
  const panel = await openAdapter(page, "native");
  const radii = await panel.getByRole("group", { name: "Range" }).evaluate((group) => {
    const root = document.createElement("div");
    root.className = "cf-popover-root";
    root.innerHTML =
      '<button class="cf-button" data-variant="secondary">More</button><div class="cf-popover"><button class="cf-button">Inside</button></div>';
    group.append(root);
    return [...root.querySelectorAll("button")].map((button) => getComputedStyle(button).borderRadius);
  });
  expect(radii).toEqual(["0px 8px 8px 0px", "8px"]);
});

test("ButtonGroup leaves dialogs and their buttons alone and joins buttons inside a popover", async ({
  page,
}) => {
  await page.goto("/previews/button-group/");
  const panel = await openAdapter(page, "native");
  const result = await panel.getByRole("group", { name: "Range" }).evaluate((group) => {
    const button = (label: string) => `<button class="cf-button" data-variant="ghost">${label}</button>`;
    const more = document.createElement("div");
    more.innerHTML = `${button("Trigger")}<dialog class="cf-drawer" data-side="right">${button("Save")}</dialog>`;
    group.append(...more.children);
    document.body.style.paddingBlockEnd = "3000px";
    window.scrollTo({ top: 400, behavior: "instant" });
    const drawer = group.querySelector("dialog")!;
    drawer.showModal();
    const save = getComputedStyle(drawer.querySelector("button")!);
    const popover = document.createElement("div");
    popover.className = "cf-popover";
    popover.innerHTML = `<div class="cf-button-group" data-attached="true">${button("A")}${button("B")}${button("C")}</div>`;
    group.append(popover);
    const radii = (root: ParentNode) =>
      [...root.querySelectorAll(":scope > button")].map((item) => getComputedStyle(item).borderRadius);
    return {
      position: getComputedStyle(drawer).position,
      top: drawer.getBoundingClientRect().top,
      scroll: window.scrollY,
      save: [save.borderRadius, save.borderTopColor],
      trigger: radii(group).at(-1),
      nested: radii(popover.firstElementChild!),
    };
  });
  expect(result).toEqual({
    position: "fixed",
    top: 0,
    scroll: 400,
    save: ["8px", "rgba(0, 0, 0, 0)"],
    trigger: "0px 8px 8px 0px",
    nested: ["8px 0px 0px 8px", "0px", "0px 8px 8px 0px"],
  });
});

test("Figure keeps its own rhythm inside Prose", async ({ page }) => {
  await page.goto("/previews/figure/");
  for (const adapter of adapters) {
    const panel = await openAdapter(page, adapter);
    const gaps = await panel.locator(".astro-preview-copy").evaluate((stack) => {
      stack.classList.add("cf-prose");
      return [...stack.querySelectorAll(".cf-figure")].map((figure) => {
        const [first, second] = [...figure.children].map((child) => child.getBoundingClientRect());
        return Math.round(second!.top - first!.bottom);
      });
    });
    expect(gaps, adapter).toEqual([8, 8]);
  }
});
