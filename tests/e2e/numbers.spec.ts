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

/** Presses the mouse on the element and moves it, without a release. */
async function drag(page: Page, handle: Locator, distance: number): Promise<void> {
  await handle.scrollIntoViewIfNeeded();
  const box = (await handle.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y, { steps: 5 });
}

for (const framework of frameworks) {
  test(`${framework} NumberField makes one history entry for a drag, a held key, and typing`, async ({
    page,
  }) => {
    const example = await openExample(page, "number-field", framework, "history");
    const radius = example.getByRole("spinbutton", { name: "Radius" });
    const undo = example.getByRole("button", { name: /^Undo/ });

    await drag(page, example.getByText("Radius", { exact: true }), 40);
    await expect(radius).toHaveValue("18");
    await expect(undo).toHaveText(/Undo \(0\)/);
    await page.mouse.up();
    await expect(undo).toHaveText(/Undo \(1\)/);
    await expect(radius).not.toBeFocused();

    // Escape returns to the number before the drag and makes no entry.
    await drag(page, example.getByText("Radius", { exact: true }), -20);
    await expect(radius).toHaveValue("13");
    await page.keyboard.press("Escape");
    await expect(radius).toHaveValue("18");
    await page.mouse.up();
    await expect(undo).toHaveText(/Undo \(1\)/);

    await example.getByText("Radius", { exact: true }).click();
    await expect(radius).toBeFocused();
    if (framework !== "native") {
      // The change event of the browser comes for each repeat, and onValueCommit once.
      await page.keyboard.down("ArrowUp");
      await page.keyboard.down("ArrowUp");
      await page.keyboard.up("ArrowUp");
    } else await page.keyboard.press("Shift+ArrowUp");
    await expect(radius).toHaveValue(framework === "native" ? "28" : "20");
    await expect(undo).toHaveText(/Undo \(2\)/);

    await radius.press("ControlOrMeta+a");
    await page.keyboard.type("99");
    await expect(undo).toHaveText(/Undo \(2\)/);
    await page.keyboard.press("Tab");
    await expect(radius).toHaveValue("60");
    await expect(undo).toHaveText(/Undo \(3\)/);

    for (const value of [framework === "native" ? "28" : "20", "18", "8"]) {
      await undo.click();
      await expect(radius).toHaveValue(value);
    }
    await expect(undo).toBeDisabled();
  });

  test(`${framework} NumberField calculates and drags in a dense panel`, async ({ page }) => {
    const example = await openExample(page, "number-field", framework, "property-panel");
    const x = example.getByRole("spinbutton", { name: "Position X" });
    await x.focus();
    await x.press("ControlOrMeta+a");
    await page.keyboard.type("(2+3)*4/3");
    await page.keyboard.press("Enter");
    await expect(x).toHaveValue("6.667");
    await expect(x).toHaveAttribute("aria-valuenow", "6.667");
    await expect(x).toHaveAttribute("aria-valuetext", "6.667 m");
    await page.keyboard.press("Alt+ArrowUp");
    await expect(x).toHaveValue("6.677");
    await page.keyboard.press("Shift+ArrowDown");
    await expect(x).toHaveValue("5.677");
    await x.press("ControlOrMeta+a");
    await page.keyboard.type("5 +");
    await page.keyboard.press("Tab");
    await expect(x).toHaveValue("5.677");
    await expect(example.getByRole("spinbutton", { name: "Position Y" })).toBeFocused();

    const z = example.getByRole("spinbutton", { name: "Position Z" });
    await page.keyboard.down("Shift");
    await drag(page, example.locator(".cf-number-field__leading").last(), 8);
    await page.keyboard.up("Shift");
    await page.mouse.up();
    await expect(z).toHaveValue("2");

    const boxes = await example.locator(".cf-number-field").evaluateAll((fields) =>
      fields.map((field) => {
        const input = field.querySelector("input")!;
        return {
          width: Math.round(field.getBoundingClientRect().width),
          cut: input.scrollWidth > input.clientWidth,
        };
      }),
    );
    expect(boxes.map(({ width }) => width)).toEqual([83, 83, 83]);
    // On touch screens the text has 16px, so that iOS does not zoom. Long numbers then scroll in the field.
    const touch = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
    if (!touch) expect(boxes.some(({ cut }) => cut)).toBe(false);

    // The direction follows the text direction.
    await example.evaluate((element) => element.setAttribute("dir", "rtl"));
    await drag(page, example.locator(".cf-number-field__leading").last(), -8);
    await page.mouse.up();
    await expect(z).toHaveValue("2.2");
  });

  test(`${framework} NumberField replaces different values`, async ({ page }) => {
    const example = await openExample(page, "number-field", framework, "mixed");
    const size = example.getByRole("spinbutton");
    await expect(size).toHaveValue("");
    await expect(size).toHaveAttribute("placeholder", "—");
    await expect(size).toHaveAttribute("aria-valuetext", "Different sizes");
    await example.getByRole("button", { name: /^Increase/ }).click();
    await expect(size).toHaveValue("13");
    await expect(size).not.toHaveAttribute("aria-valuetext");
    await expect(example.getByText("Layers: 13, 13, 13")).toBeVisible();
  });

  test(`${framework} Slider commits at the end of a drag`, async ({ page }) => {
    const example = await openExample(page, "slider", framework, "commit");
    const slider = example.getByRole("slider");
    await drag(page, slider, 50);
    await expect(slider).not.toHaveValue("30");
    await expect(example.getByText("Saved: 30")).toBeVisible();
    await page.mouse.up();
    await expect(example.getByText(`Saved: ${await slider.inputValue()}`)).toBeVisible();
    const before = Number(await slider.inputValue());
    await page.keyboard.press("ArrowRight");
    await expect(example.getByText(`Saved: ${before + 1}`)).toBeVisible();
  });

  test(`${framework} ColorField joins the picker and the text`, async ({ page }) => {
    const example = await openExample(page, "color-field", framework, "controlled");
    const text = example.getByRole("textbox", { name: "Label color", exact: true });
    const picker = example.locator(".cf-color-field__picker");
    await expect(picker).toHaveAccessibleName("Label color Color picker");
    await picker.focus();
    await page.keyboard.press("Tab");
    await expect(text).toBeFocused();
    await text.press("ControlOrMeta+a");
    await page.keyboard.type("ABC");
    await expect(picker).toHaveValue("#7c3aed");
    await page.keyboard.press("Enter");
    await expect(text).toHaveValue("#aabbcc");
    await expect(picker).toHaveValue("#aabbcc");
    await expect(example.getByText("Current: #aabbcc. Saved: #aabbcc")).toBeVisible();
    await page.keyboard.type("zz");
    await page.keyboard.press("Escape");
    await expect(text).toHaveValue("#aabbcc");

    // The browser sends input events while its picker is open, and a change event when it closes.
    await picker.evaluate((input: HTMLInputElement) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "#112233");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await expect(text).toHaveValue("#112233");
    await expect(example.getByText("Current: #112233. Saved: #aabbcc")).toBeVisible();
    await picker.dispatchEvent("change");
    await expect(example.getByText("Current: #112233. Saved: #112233")).toBeVisible();
  });
}

test("a finger on the drag handle scrolls the page up and down", async ({ page }) => {
  const example = await openExample(page, "number-field", "react", "scrub");
  const label = example.getByText("Blur", { exact: true });
  await expect(label).toHaveCSS("touch-action", "pan-y pinch-zoom");
  await expect(label).toHaveCSS("user-select", "none");
  const [width, field] = [
    (await label.boundingBox())!.width,
    (await example.locator(".cf-number-field").boundingBox())!.width,
  ];
  expect(width).toBeLessThan(field / 2);
});
