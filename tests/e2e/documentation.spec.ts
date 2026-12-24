import { expect, test } from "@playwright/test";

const guideRoutes = [
  "/",
  "/foundations/",
  "/installation/",
  "/accessibility/",
  "/api/",
  "/helpers/",
  "/examples/",
  "/migration/",
  "/stickers/",
];

for (const route of guideRoutes) {
  test(`${route} keeps spaces around inline code and links`, async ({ page }) => {
    await page.goto(route);
    // Astro removes a line break next to an inline element, which joins two words.
    const joined = await page.locator("main p, main li").evaluateAll((blocks) =>
      blocks.flatMap((block) =>
        [...block.querySelectorAll(":scope > :is(code, a, strong, em)")].flatMap((element) => {
          const before = element.previousSibling;
          const after = element.nextSibling;
          const isText = (node: Node | null): node is Text => node?.nodeType === Node.TEXT_NODE;
          const joinedBefore = isText(before) && /[\p{L}\p{N},;:]$/u.test(before.data);
          const joinedAfter = isText(after) && /^[\p{L}\p{N}(]/u.test(after.data);
          return joinedBefore || joinedAfter ? [block.textContent?.trim() ?? ""] : [];
        }),
      ),
    );
    expect(joined).toEqual([]);
  });
}

test("foundations show the value of every token", async ({ page }) => {
  await page.goto("/foundations/");
  const canvas = page
    .getByRole("table", { name: "Color tokens" })
    .getByRole("row", { name: /--cf-color-canvas / });
  await expect(canvas).toContainText("#fff");
  await expect(canvas).toContainText("#09090b");
  await expect(
    page.getByRole("table", { name: "Spacing tokens" }).getByRole("row", { name: /--cf-space-4 / }),
  ).toContainText("1rem");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("installation starts with the registry that needs no token", async ({ page }) => {
  await page.goto("/installation/");
  const content = page.locator(".astro-doc-content");
  await expect(content).toContainText("npm install @cofob2/design-system-react");
  await expect(content).toContainText("@cofob:registry=https://npm.pkg.github.com");
  await expect(content).toContainText(
    /https:\/\/design\.cofob\.dev\/cdn\/css\/\d+\.\d+\.\d+\/index\.min\.js/,
  );
});
