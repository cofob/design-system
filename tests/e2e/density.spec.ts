import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

/**
 * Shows the HTML examples of each component in the three density steps. All requests are answered from disk, so
 * the test needs built packages, but no showroom. React and Svelte use the same styles;
 * scripts/check-density.mjs checks their parameter.
 */

/** Components whose styles do not follow the density yet. Remove a name when its component passes. */
const pending = new Set<string>();

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const api = JSON.parse(read("apps/showroom/src/data/component-api.json")) as Record<
  string,
  { react: { name: string }[] }
>;
const components = Object.keys(api).filter((name) =>
  api[name]!.react.some((prop) => prop.name === "density"),
);
/** Their HTML comes from another package at run time. That package uses the styles of the other components. */
const rendered = new Set(["AsciinemaPlayer", "Markdown", "RichTextEditor"]);

const origin = "https://density.test";
const types: Record<string, string> = {
  css: "text/css",
  js: "text/javascript",
  svg: "image/svg+xml",
  woff2: "font/woff2",
};

function examplePage(name: string): string {
  const directory = `apps/showroom/src/examples/${name}/`;
  const list = JSON.parse(read(`${directory}examples.json`)) as { id: string; live?: boolean }[];
  const examples = list
    .filter(({ live }) => live !== false)
    .map(
      ({ id }) =>
        `<section>${read(`${directory}${id}.html`).replaceAll(/<script[\s\S]*?<\/script>/g, "")}</section>`,
    );
  return `<!doctype html>
<html lang="en" data-theme="light">
  <head>
    <meta charset="utf-8" />
    <title>${name}</title>
    <link rel="stylesheet" href="/packages/design-system-css/dist/index.css" />
    <style>
      /* An explicit size: browsers make the monospace font smaller only without one. */
      body { padding: 16px; font-size: 1rem; }
      main { display: grid; grid-template-columns: minmax(0, 1fr); gap: 32px; }
      section { min-inline-size: 0; }
    </style>
  </head>
  <body>
    <main>${examples.join("\n")}</main>
    <script type="module">
      import { initDesignSystem } from "/packages/design-system-css/dist/index.js";
      initDesignSystem();
      document.body.dataset.ready = "";
    </script>
  </body>
</html>`;
}

async function openExamples(page: Page, name: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/")
      return route.fulfill({ body: examplePage(name), contentType: "text/html; charset=utf-8" });
    const file = new URL(
      `${url.pathname.startsWith("/packages/") ? "." : "./apps/showroom/public"}${url.pathname}`,
      root,
    );
    if (!existsSync(file)) return route.fulfill({ status: 404 });
    return route.fulfill({
      body: await readFile(file),
      contentType: types[url.pathname.split(".").pop()!] ?? "application/octet-stream",
    });
  });
  await page.goto(`${origin}/`);
  await page.locator("body[data-ready]").waitFor();
  // Shows the surfaces, so that their content has a size. Modal dialogs would make the rest inert.
  await page.evaluate(async () => {
    for (const element of document.querySelectorAll<HTMLElement>(
      "[popover], [role=listbox], dialog, .cf-voice-recorder",
    )) {
      element.hidden = false;
      if (element instanceof HTMLDialogElement) element.show();
      else if (element.popover) element.showPopover();
    }
    await document.fonts.ready;
    // A lazy image would change the layout between two measurements.
    for (const image of document.images) image.loading = "eager";
    await Promise.allSettled([...document.images].map((image) => image.decode()));
  });
}

const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

type Step = "comfortable" | "compact" | "dense";

interface Measurement {
  /** Position, size, and text style of every element, relative to the examples. */
  geometry: string[];
  /** Height of each example part and of each surface. */
  heights: { name: string; height: number }[];
  /** Text that leaves its control or that an ancestor cuts off. */
  clipped: string[];
  /** Targets that are smaller than 24px and too near to another one (WCAG 2.5.8). */
  smallTargets: string[];
}

function measure(page: Page, step: Step | undefined, documentStep?: Step): Promise<Measurement> {
  return page.evaluate(
    async ([step, documentStep]) => {
      const main = document.querySelector("main")!;
      const set = (element: HTMLElement, value: string | undefined) => {
        if (value) element.dataset.density = value;
        else delete element.dataset.density;
      };
      set(main, step);
      set(document.documentElement, documentStep);
      // Reduced motion makes the transitions short, but it does not remove them.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const animations = document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity);
      await Promise.allSettled(animations.map((animation) => animation.finished));

      const origin = main.getBoundingClientRect();
      const describe = (element: Element) =>
        `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""} "${(element.textContent ?? "").trim().slice(0, 30)}"`;
      const round = (value: number) => Math.round(value * 10) / 10;
      const visible = (element: Element) =>
        element.checkVisibility({ opacityProperty: false, visibilityProperty: true }) &&
        element.getClientRects().length > 0;
      const elements = [...main.querySelectorAll<HTMLElement>("*")];
      const surfaces = "[popover], [role=listbox], dialog";

      const geometry = elements.map((element) => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const values = [box.width, box.height];
        // The browser places surfaces after their triggers, sometimes a frame later.
        if (!element.closest(surfaces)) values.push(box.x - origin.x, box.y - origin.y);
        return `${describe(element)} ${values.map(round).join(" ")} ${style.fontSize} ${style.lineHeight}`;
      });

      const heights = elements
        .filter((element) => element.parentElement?.matches("section") || element.matches(surfaces))
        .map((element) => ({ name: describe(element), height: element.getBoundingClientRect().height }));

      const clipped = new Set<string>();
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (!node.textContent?.trim() || !parent || !visible(parent)) continue;
        if (parent.closest(".cf-visually-hidden, .cf-sr-only, svg, script, option, .cf-skip-link")) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const text = range.getBoundingClientRect();
        // The line box of the font is higher than its letters.
        const space = Math.min(text.height, parseFloat(getComputedStyle(parent).fontSize) * 1.4) * 0.18;
        for (let box: Element | null = parent; box && box !== main; box = box.parentElement) {
          const style = getComputedStyle(box);
          if (style.display === "inline" || style.display === "contents") continue;
          const drawn = style.borderBlockStartWidth !== "0px" && style.borderBlockEndWidth !== "0px";
          const cuts = ["hidden", "clip"].includes(style.overflowY);
          if (!drawn && !cuts) continue;
          const edge = box.getBoundingClientRect();
          if (style.overflowY === "auto" || style.overflowY === "scroll") break;
          if (text.top + space < edge.top || text.bottom - space > edge.bottom) clipped.add(describe(box));
          break;
        }
      }
      for (const control of main.querySelectorAll<HTMLElement>("input, select, textarea")) {
        const style = getComputedStyle(control);
        if (!visible(control) || style.opacity === "0" || control.matches("[type=range], [type=file]"))
          continue;
        const text = parseFloat(style.fontSize) * 1.1;
        if (control.clientHeight > 1 && control.clientHeight < text) clipped.add(describe(control));
      }

      const targetSelector =
        "a[href], button, select, textarea, summary, input, label:has(input), [role=option], [role=tab], [role^=menuitem]";
      const smallTargets: string[] = [];
      const groups = Map.groupBy(main.querySelectorAll<HTMLElement>(targetSelector), (element) =>
        element.closest(surfaces),
      );
      for (const group of groups.values()) {
        const targets = group.flatMap((element) => {
          if (!visible(element) || element.matches(".cf-skip-link, [aria-hidden=true] *")) return [];
          if (element.matches("input") && element.closest("label")) return [];
          const box = element.getBoundingClientRect();
          if (box.width <= 1 || box.height <= 1) return [];
          return [{ element, box, small: box.width < 23.95 || box.height < 23.95 }];
        });
        for (const target of targets) {
          // A link in a line of text is an exception.
          if (!target.small || getComputedStyle(target.element).display === "inline") continue;
          const x = target.box.x + target.box.width / 2;
          const y = target.box.y + target.box.height / 2;
          const near = targets.find((other) => {
            if (
              other === target ||
              other.element.contains(target.element) ||
              target.element.contains(other.element)
            )
              return false;
            const { box } = other;
            if (other.small && Math.hypot(x - box.x - box.width / 2, y - box.y - box.height / 2) < 23.95)
              return true;
            const dx = Math.max(box.left - x, 0, x - box.right);
            const dy = Math.max(box.top - y, 0, y - box.bottom);
            return Math.hypot(dx, dy) < 11.95;
          });
          if (near)
            smallTargets.push(
              `${describe(target.element)} ${round(target.box.width)}x${round(target.box.height)} near ${describe(near.element)}`,
            );
        }
      }
      return { geometry, heights, clipped: [...clipped], smallTargets };
    },
    [step, documentStep] as const,
  );
}

for (const name of components.filter((component) => !rendered.has(component))) {
  test(`${name} follows the density`, async ({ page }) => {
    test.skip(pending.has(name), "The styles of this component do not follow the density yet.");
    await openExamples(page, name);

    const plain = await measure(page, undefined);
    const comfortable = await measure(page, "comfortable");
    expect.soft(comfortable.geometry, "comfortable is the default design").toEqual(plain.geometry);
    const nested = await measure(page, "comfortable", "dense");
    expect.soft(nested.geometry, "an inner scope wins").toEqual(plain.geometry);

    const compact = await measure(page, "compact");
    const dense = await measure(page, "dense");
    const larger = (steps: Measurement, limit: Measurement) =>
      steps.heights.flatMap(({ name, height }, index) => {
        const { height: maximum } = limit.heights[index]!;
        // The body of a panel fills the height that a smaller bar leaves.
        if (name.includes("cf-panel__body")) return [];
        // Images become wider when the gaps between them become smaller.
        return height > maximum + Math.max(1, maximum * 0.01) ? [`${name}: ${height} > ${maximum}`] : [];
      });
    expect.soft(larger(compact, comfortable), "compact is not larger than comfortable").toEqual([]);
    expect.soft(larger(dense, compact), "dense is not larger than compact").toEqual([]);

    for (const [step, result] of Object.entries({ compact, dense })) {
      const added = (key: "clipped" | "smallTargets") =>
        result[key].filter((entry) => !comfortable[key].includes(entry));
      expect.soft(added("clipped"), `text is not cut off in ${step}`).toEqual([]);
      expect.soft(result.smallTargets, `targets have 24px or space in ${step}`).toEqual([]);
    }

    await page.setViewportSize({ width: 320, height: 800 });
    await measure(page, "comfortable");
    const maximum = Math.max(320, await pageWidth(page));
    for (const step of ["compact", "dense"] as const) {
      await measure(page, step);
      expect
        .soft(await pageWidth(page), `no horizontal scrolling at 320px in ${step}`)
        .toBeLessThanOrEqual(maximum);
    }
  });
}
