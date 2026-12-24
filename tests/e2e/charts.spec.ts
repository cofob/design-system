import { expect, test, type Locator, type Page } from "@playwright/test";

const frameworks = ["native", "react", "svelte"] as const;

async function openExample(page: Page, slug: string, framework: string, example: string): Promise<Locator> {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  const section = page.locator(`[data-framework-view]:visible [data-example$="/${example}"]`);
  await section.scrollIntoViewIfNeeded();
  await expect(page.locator("[data-framework-view]:visible astro-island[ssr]")).toHaveCount(0, {
    timeout: 15_000,
  });
  return section;
}

/** A place on the chart, as a part of its width. */
async function getPlace(slider: Locator, part: number) {
  await slider.scrollIntoViewIfNeeded();
  const box = (await slider.boundingBox())!;
  return [box.x + part * box.width, box.y + box.height / 2] as const;
}

for (const framework of frameworks) {
  test(`${framework} LineChart reads the values with the keyboard and the pointer`, async ({ page }) => {
    const example = await openExample(page, "line-chart", framework, "basic");
    const slider = example.getByRole("slider", { name: "Water temperature" });
    const value = example.locator(".cf-line-chart__value");
    const cursor = example.locator(".cf-line-chart__cursor");
    await expect(value).toHaveText("99");
    await expect(cursor).toHaveCount(0);

    await slider.focus();
    await expect(cursor).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(slider).toHaveAttribute("aria-valuetext", "Minutes 35: Kettle 95");
    await page.keyboard.press("Home");
    await expect(value).toHaveText("19");

    await page.mouse.move(...(await getPlace(slider, 0.49)));
    await expect(value).toHaveText("69");
    await page.mouse.move(0, 0);
    await expect(value).toHaveText("19");
    await slider.blur();
    await expect(cursor).toHaveCount(0);
    await expect(value).toHaveText("99");
  });

  test(`${framework} LineChart shares its cursor with a second chart`, async ({ page }) => {
    const example = await openExample(page, "line-chart", framework, "shared-cursor");
    const requests = example.getByRole("slider", { name: "Requests by hour" });
    const errors = example.getByRole("slider", { name: "Errors by hour" });
    await page.mouse.move(...(await getPlace(requests, 34 / 47)));
    await expect(errors).toHaveAttribute("aria-valuetext", "Dec 3, 10:00 AM: Error rate 0.9%");
    await expect(example.locator(".cf-line-chart__cursor")).toHaveCount(2);
    const [first, second] = [(await requests.boundingBox())!, (await errors.boundingBox())!];
    expect(second.x).toBeCloseTo(first.x, 0);
    expect(second.width).toBeCloseTo(first.width, 0);
  });

  test(`${framework} LineChart moves a slider only while the pointer is pressed`, async ({ page }) => {
    const example = await openExample(page, "line-chart", framework, "press");
    const chart = example.getByRole("slider", { name: "Force of a switch" });
    const travel = example.getByRole("slider", { name: "Travel" });
    const [x, y] = await getPlace(chart, 0.5);
    await page.mouse.move(x, y);
    await expect(travel).toHaveValue("1.4");
    await page.mouse.down();
    await expect(travel).toHaveValue("2");
    await page.mouse.move(...(await getPlace(chart, 0.75)));
    await expect(travel).toHaveValue("3");
    await page.mouse.up();
    await page.mouse.move(x, y);
    await expect(travel).toHaveValue("3");
    await page.keyboard.press("ArrowRight");
    await expect(travel).toHaveValue("3.1");
    await travel.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(chart).toHaveAttribute("aria-valuetext", /^Travel 3\.0 mm: Brown \d+ gf$/u);
  });

  test(`${framework} LineChart keeps its texts in the plot and apart`, async ({ page }) => {
    for (const width of [320, 1600]) {
      await page.setViewportSize({ width, height: 900 });
      await openExample(page, "line-chart", framework, "basic");
      const problems = () =>
        page.locator(".cf-line-chart:visible").evaluateAll((charts) =>
          charts.flatMap((chart) => {
            const name = chart.querySelector("label")!.textContent;
            const box = chart.getBoundingClientRect();
            const ticks = [...chart.querySelectorAll(".cf-line-chart__x-axis > *")].map((tick) =>
              tick.getBoundingClientRect(),
            );
            const outside = [...chart.querySelectorAll("*")].some((part) => {
              const { left, right, width: size } = part.getBoundingClientRect();
              return (
                size > 0 &&
                !part.closest("svg, .cf-line-chart__marker, .cf-visually-hidden") &&
                (left < box.left - 1 || right > box.right + 1)
              );
            });
            return [
              ...(ticks.length < 2 ? [`${name}: ${ticks.length} ticks`] : []),
              ...(ticks.some((tick, index) => index > 0 && tick.left < ticks[index - 1]!.right + 4)
                ? [`${name}: ticks touch`]
                : []),
              ...(outside ? [`${name}: outside`] : []),
            ];
          }),
        );
      await expect.poll(problems).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    }
  });
}
