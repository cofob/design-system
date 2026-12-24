import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const adapters = ["native", "react", "svelte"] as const;

async function openPage(page: Page, slug: string, adapter: (typeof adapters)[number]) {
  await page.addInitScript((value) => localStorage.setItem("cf-showroom-framework", value), adapter);
  await page.goto(`/components/${slug}/`);
  const example = (name: string) => page.locator(`[data-example="${name}"]:visible [data-example-preview]`);
  await expect(page.locator("astro-island[ssr]:visible")).toHaveCount(0);
  return example;
}

async function expectAccessible(page: Page, slug: string) {
  const results = await new AxeBuilder({ page }).include("[data-example-preview]").analyze();
  expect(results.violations, slug).toEqual([]);
}

for (const adapter of adapters) {
  test(`Combobox selects several values with the keyboard in ${adapter}`, async ({ page }) => {
    const example = (await openPage(page, "combobox", adapter))("Combobox/multiple");
    const input = example.getByRole("combobox", { name: "Channels" });
    const chips = example.getByRole("list", { name: "Channels" }).getByRole("listitem");
    const listbox = example.getByRole("listbox", { name: "Channels" });
    const status = example.locator("[aria-live]");
    await expect(chips).toHaveText([/Email/, /Push/]);

    await input.focus();
    await expect(listbox).toBeVisible();
    await expect(example.getByRole("option", { name: "Push" })).toHaveAttribute("aria-selected", "true");
    await input.pressSequentially("s");
    await expect(status).toHaveText("3 results");
    await input.pressSequentially("la");
    await expect(status).toHaveText("1 result");
    await input.press("Enter");
    await expect(chips).toHaveCount(3);
    await expect(status).toHaveText("Added Slack");
    await expect(input).toHaveValue("");
    await expect(listbox).toBeVisible();
    await expectAccessible(page, "open");

    await input.press("ArrowDown");
    await input.press("Enter");
    await expect(chips).toHaveCount(4);
    await input.press("Backspace");
    await expect(status).toHaveText("Removed SMS");

    await input.press("Shift+Tab");
    await expect(listbox).toBeHidden();
    await expect(example.getByRole("button", { name: "Remove Slack" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(example.getByRole("button", { name: "Remove Push" })).toBeFocused();
    await page.keyboard.press("Space");
    await page.keyboard.press("Space");
    await expect(chips).toHaveCount(0);
    await expect(input).toBeFocused();
    await expect(listbox).toBeHidden();
  });

  test(`Combobox groups options and clears the value in ${adapter}`, async ({ page }) => {
    const example = await openPage(page, "combobox", adapter);
    const groups = example("Combobox/groups");
    const office = groups.getByRole("combobox", { name: "Office" });
    await office.fill("o");
    await expect(groups.getByRole("group", { name: "Asia" }).getByRole("option")).toHaveCount(2);
    await expect(groups.getByRole("group", { name: "Europe" })).toBeHidden();
    await office.fill("nowhere");
    await expect(groups.getByRole("listbox").getByText("No results found")).toBeVisible();
    await office.press("Escape");

    const clearable = example("Combobox/clearable");
    const size = clearable.getByRole("combobox", { name: "Size" });
    await expect(size).toHaveValue("Medium");
    await size.focus();
    await size.press("Tab");
    await expect(clearable.getByRole("button", { name: "Clear Size" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(size).toHaveValue("");
    await expect(size).toBeFocused();
    await expect(clearable.getByRole("listbox")).toBeHidden();
    await expect(clearable.getByRole("button")).toHaveCount(0);
  });

  test(`TagsInput adds and removes values with the keyboard in ${adapter}`, async ({ page }) => {
    const example = await openPage(page, "tags-input", adapter);
    const field = example("TagsInput/form");
    const input = field.getByRole("textbox", { name: "Skills" });
    const chips = field.getByRole("list", { name: "Skills" }).getByRole("listitem");
    const submitted = () =>
      field.locator("form").evaluate((form: HTMLFormElement) => new FormData(form).getAll("skills"));
    await input.focus();
    await input.pressSequentially("CSS,HTML");
    await expect(chips).toHaveCount(2);
    await input.press("Enter");
    await expect(field.locator("[aria-live]")).toHaveText("Added HTML");
    await input.pressSequentially("CSS");
    await input.press("Enter");
    await expect(field.locator("[aria-live]")).toHaveText("CSS is already added");
    await input.evaluate((element) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text", "Go\nRust\tZig");
      element.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    });
    expect(await submitted()).toEqual(["TypeScript", "CSS", "HTML", "Go", "Rust", "Zig"]);
    await input.press("Backspace");
    await expect(chips).toHaveCount(5);
    await field.getByRole("button", { name: "Reset" }).click();
    await expect.poll(submitted).toEqual(["TypeScript"]);

    const max = example("TagsInput/max");
    await max.getByRole("textbox").fill("one, two,");
    await expect(max.getByRole("alert")).toHaveText("Add no more than 3.");
    await expect(max.getByRole("textbox")).toHaveValue("two");
    await expectAccessible(page, "error");
  });
}
