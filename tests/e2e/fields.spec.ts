import { expect, test, type Page } from "@playwright/test";

async function openExample(page: Page, slug: string, example: string, framework: string) {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), framework);
  await page.goto(`/components/${slug}/`);
  const section = page.locator(`[data-example="${example}"]:visible`);
  await expect(section).toHaveCount(1);
  const island = section.locator("astro-island");
  if ((await island.count()) > 0) await expect(island).not.toHaveAttribute("ssr", "", { timeout: 15_000 });
  return section.locator("[data-example-preview]");
}

for (const framework of ["native", "react", "svelte"]) {
  test(`${framework} PasswordInput keeps focus and caret, and hides the text on submit`, async ({ page }) => {
    const example = await openExample(page, "password-input", "PasswordInput/sign-in", framework);
    const input = example.locator('[name="account-password"]');
    const toggle = example.getByRole("button", { name: "Show password" });
    await input.fill("secret");
    await input.press("ArrowLeft");
    await input.press("ArrowLeft");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toBeFocused();
    await page.keyboard.type("X");
    await expect(input).toHaveValue("secrXet");

    await page.keyboard.press("Tab");
    await expect(toggle).toBeFocused();
    await page.keyboard.press("Space");
    await expect(input).toHaveAttribute("type", "password");
    await page.keyboard.press("Enter");
    await expect(input).toHaveAttribute("type", "text");
    await expect(toggle).toBeFocused();

    await example.getByLabel("Email").fill("mira@example.com");
    await page.evaluate(() => {
      document.addEventListener("submit", (event) => {
        event.preventDefault();
        const field = (event.target as HTMLFormElement).elements.namedItem("account-password");
        document.body.dataset.submittedType = (field as HTMLInputElement).type;
      });
    });
    await example.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-submitted-type", "password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
  });

  test(`${framework} SearchField clears with the button and Escape`, async ({ page }) => {
    const example = await openExample(page, "search-field", "SearchField/placeholder", framework);
    const input = example.getByRole("searchbox");
    const clear = example.getByRole("button", { name: "Clear order search" });
    await clear.click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(clear).toBeHidden();
    await page.keyboard.type("Mira");
    await page.keyboard.press("Tab");
    await expect(clear).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    await page.keyboard.type("Mira");
    await expect(clear).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(input).toHaveValue("");
    await expect(clear).toBeHidden();
  });

  test(`${framework} date and time fields take keyboard input as ISO values`, async ({ page }) => {
    const date = (await openExample(page, "date-field", "DateField/basic", framework)).getByLabel(
      "Start date",
    );
    await date.focus();
    await page.keyboard.type("08102026");
    await expect(date).toHaveValue("2026-08-10");
    const time = (await openExample(page, "time-field", "TimeField/basic", framework)).getByLabel(
      "Start time",
    );
    await time.focus();
    await page.keyboard.type("0730PM");
    await expect(time).toHaveValue("19:30");
  });

  test(`${framework} Textarea counts characters and grows up to the largest height`, async ({ page }) => {
    const counter = await openExample(page, "textarea", "Textarea/counter", framework);
    const summary = counter.getByLabel("Summary");
    await summary.fill("a".repeat(100));
    await expect(counter.getByText("100/160")).toBeVisible();
    await expect(counter.locator("[aria-live]")).toBeEmpty();
    await summary.fill("a".repeat(150));
    await expect(counter.locator("[aria-live]")).toHaveText("Summary characters left: 10");

    const message = page.locator(
      '[data-example="Textarea/autosize"]:visible [data-example-preview] textarea',
    );
    const lines = () =>
      message.evaluate((element) => {
        const { lineHeight, paddingBlockStart } = getComputedStyle(element);
        return Math.round(
          (element.getBoundingClientRect().height - 2 - 2 * parseFloat(paddingBlockStart)) /
            parseFloat(lineHeight),
        );
      });
    expect(await lines()).toBe(2);
    await message.fill("1\n2\n3\n4");
    await expect.poll(lines).toBe(4);
    await message.fill("1\n2\n3\n4\n5\n6\n7\n8");
    await expect.poll(lines).toBe(6);
  });

  test(`${framework} text fields show native errors and stay large enough for touch`, async ({
    page,
    isMobile,
  }) => {
    const example = await openExample(page, "text-field", "TextField/native-validation", framework);
    const field = example.locator(".cf-input");
    const border = () => field.evaluate((element) => getComputedStyle(element).borderTopColor);
    const normal = await border();
    await example.getByRole("button", { name: "Subscribe" }).click();
    await expect.poll(border).not.toBe(normal);
    await example
      .getByLabel("Work email")
      .evaluate((element) => element.setAttribute("aria-invalid", "false"));
    await expect.poll(border).toBe(normal);

    const sizes = page.locator('[data-example="TextField/sizes"]:visible input');
    const fonts = await sizes.evaluateAll((inputs) =>
      inputs.map((input) => getComputedStyle(input).fontSize),
    );
    expect(fonts).toEqual([isMobile ? "16px" : "14px", "16px", "18px"]);
  });
}
