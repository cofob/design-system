import { expect, test, type Page } from "@playwright/test";
import { checkRoute, checkTheme, collectErrors, expectAccessible, expectNoOverflow } from "./checks";

checkRoute("/", "Robot arm");
checkTheme();

const tree = (page: Page) => page.getByRole("tree", { name: "Objects" });
const row = (page: Page, name: string) => tree(page).getByRole("treeitem", { name, exact: true });
const viewport = (page: Page) => page.getByRole("application", { name: "3D view" });
const field = (page: Page, name: string) => page.getByRole("spinbutton", { name, exact: true });

async function open(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(tree(page)).toBeVisible();
}

async function openExample(page: Page, name: string) {
  await page.keyboard.press("Control+Shift+O");
  await page.getByRole("button", { name: `Open ${name}` }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("starts dense and changes the density of the complete editor", async ({ page }) => {
  await open(page);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-density", "dense");
  const height = async () => (await row(page, "Lights").boundingBox())!.height;
  expect(await height()).toBe(24);
  await page.getByRole("group", { name: "Density" }).getByRole("radio", { name: "Comfortable" }).check();
  await expect(html).toHaveAttribute("data-density", "comfortable");
  expect(await height()).toBe(36);
  await page.reload();
  await expect(html).toHaveAttribute("data-density", "comfortable");
  await page.getByRole("menubar").getByRole("menuitem", { name: "Density" }).click();
  await page.getByRole("menuitemradio", { name: "Dense" }).click();
  await expect(html).toHaveAttribute("data-density", "dense");
});

test("selects in the view, moves with the handle, and undoes the move as one step", async ({ page }) => {
  await open(page);
  await openExample(page, "Empty scene");
  await page.getByRole("button", { name: "Box", exact: true }).click();
  await expect(row(page, "Box")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await viewport(page).focus();
  await page.keyboard.press("f");
  const box = (await viewport(page).boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(box.x + 60, box.y + box.height - 60);
  await expect(row(page, "Box")).toHaveAttribute("aria-selected", "false");
  await page.mouse.click(x, y);
  await expect(row(page, "Box")).toHaveAttribute("aria-selected", "true");

  // The arrow of the vertical axis is above the center.
  await page.mouse.move(x, y - 50);
  await page.mouse.down();
  await page.mouse.move(x, y - 90, { steps: 4 });
  await page.mouse.move(x, y - 130, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Number(await field(page, "Position Y").inputValue())).toBeGreaterThan(0.6);
  await expect(field(page, "Position X")).toHaveValue("0");
  await page.keyboard.press("Control+z");
  await expect(field(page, "Position Y")).toHaveValue("0.5");
  await page.keyboard.press("Control+Shift+Z");
  await expect(field(page, "Position Y")).not.toHaveValue("0.5");
});

test("moves the selection with the arrow keys in the view", async ({ page }) => {
  await open(page);
  await row(page, "Conveyor").click();
  await viewport(page).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("PageUp");
  await expect(field(page, "Position X")).toHaveValue("2.8");
  await expect(field(page, "Position Y")).toHaveValue("0.1");
});

test("number fields calculate, step, and change by dragging", async ({ page }) => {
  await open(page);
  await row(page, "Pallet").click();
  const x = field(page, "Position X");
  await x.fill("(1 + 2) * 1.5");
  await x.press("Enter");
  await expect(x).toHaveValue("4.5");
  await x.press("ArrowUp");
  await expect(x).toHaveValue("4.6");
  await x.fill("not a number");
  await x.press("Enter");
  await expect(x).toHaveValue("4.6");
  const handle = page.locator(".cf-number-field__leading").first();
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 45, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(x).toHaveValue("5.6");
});

test("the tree has multiple selection, new names, and moving with the keyboard", async ({ page }) => {
  await open(page);
  await row(page, "Floor").click();
  await page.keyboard.press("ArrowDown");
  await expect(row(page, "Lights")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(row(page, "Lights")).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(row(page, "Main light")).toBeFocused();
  await page.keyboard.press("Shift+ArrowDown");
  await expect(tree(page).locator("[aria-selected=true]")).toHaveCount(2);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("F2");
  await page.keyboard.type("Sun");
  await page.keyboard.press("Enter");
  await expect(row(page, "Sun")).toBeFocused();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(row(page, "Sun")).toHaveAttribute("aria-posinset", "2");
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(row(page, "Sun")).toHaveAttribute("aria-level", "1");
});

test("the tree moves an object by dragging and keeps its place in the world", async ({ page }) => {
  await open(page);
  await row(page, "Pallet").dragTo(row(page, "Conveyor"));
  await expect(row(page, "Pallet")).toHaveAttribute("aria-level", "2");
  await expect(field(page, "Position X")).toHaveValue("-5.2");
  await page.keyboard.press("Control+z");
  await expect(row(page, "Pallet")).toHaveAttribute("aria-level", "1");
});

test("the menu bar works with the arrow keys", async ({ page }) => {
  await open(page);
  const bar = page.getByRole("menubar");
  await bar.getByRole("menuitem", { name: "File" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(bar.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menu", { name: "Edit" })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("menuitem", { name: /^Hide|^Group/ }).first()).toBeAttached();
  await expect(page.getByRole("menu", { name: "Object" })).toBeVisible();
  await expect(page.getByRole("menu", { name: "Edit" })).toBeHidden();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(bar.getByRole("menuitem", { name: "Object" })).toBeFocused();
});

test("the context menu changes the object under the pointer", async ({ page }) => {
  await open(page);
  await row(page, "Pallet").click({ button: "right" });
  const menu = page.getByRole("menu", { name: "Selected objects" });
  await expect(menu).toBeVisible();
  await menu.getByRole("menuitem", { name: /Duplicate/ }).click();
  await expect(row(page, "Pallet 2")).toHaveAttribute("aria-selected", "true");
  await expect(menu).toBeHidden();
  await page.keyboard.press("Delete");
  await expect(row(page, "Pallet 2")).toHaveCount(0);
});

test("the timeline moves and deletes keys, and plays", async ({ page }) => {
  await open(page);
  await row(page, "Turntable").click();
  const keys = page.getByRole("group", { name: "Keys of Rotation Y" });
  await keys.getByRole("button", { name: "Key at frame 30" }).click();
  await page.keyboard.press("Control+ArrowRight");
  await expect(keys.getByRole("button", { name: "Key at frame 31" })).toBeFocused();
  await page.getByRole("combobox", { name: "Change to the next key" }).selectOption("linear");
  await keys.getByRole("button", { name: "Key at frame 31" }).focus();
  await page.keyboard.press("Delete");
  await expect(keys.getByRole("button")).toHaveCount(4);
  const frame = page.getByRole("slider", { name: "Current frame" });
  await frame.focus();
  await page.keyboard.press("Home");
  await page.getByRole("button", { name: "Play animation" }).click();
  await expect.poll(async () => Number(await frame.getAttribute("aria-valuenow"))).toBeGreaterThan(3);
  await page.getByRole("button", { name: "Pause animation" }).click();
});

test("a changed value of an animated object becomes a key", async ({ page }) => {
  await open(page);
  await row(page, "Turntable").click();
  await page.getByRole("spinbutton", { name: "Frame", exact: true }).fill("50");
  await page.keyboard.press("Enter");
  await field(page, "Rotation Y").fill("10");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("group", { name: "Keys of Rotation Y" }).getByRole("button", { name: "Key at frame 50" }),
  ).toBeVisible();
});

test("the console selects, adds, and reports errors", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Console" }).click();
  const input = page.getByRole("textbox", { name: "Console command" });
  for (const line of ["add torus 1 2 3", "set rotation.y 45", "nothing"]) {
    await input.fill(line);
    await input.press("Enter");
  }
  await expect(page.getByRole("log")).toContainText("Added Torus");
  await expect(page.getByRole("log")).toContainText("There is no command nothing.");
  await expect(field(page, "Position Z")).toHaveValue("3");
  await expect(field(page, "Rotation Y")).toHaveValue("45");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("nothing");
});

test("exports a scene and imports it again", async ({ page }) => {
  await open(page);
  await openExample(page, "Street");
  await page.keyboard.press("Control+e");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const path = await (await download).path();
  await openExample(page, "Empty scene");
  await page.keyboard.press("Control+o");
  const dialog = page.getByRole("dialog", { name: "Import scene" });
  await dialog.locator("input[type=file]").setInputFiles({
    name: "wrong.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"name":"x"}'),
  });
  await expect(dialog.getByText("The file is not a scene")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Import" })).toBeDisabled();
  await dialog.getByRole("button", { name: /Remove/ }).click();
  await dialog.locator("input[type=file]").setInputFiles({
    name: "street.json",
    mimeType: "application/json",
    buffer: await (await import("node:fs/promises")).readFile(path),
  });
  await dialog.getByRole("button", { name: "Import" }).click();
  await expect(page.getByRole("contentinfo")).toContainText("265 objects");
});

test("the object table sorts and selects", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Objects" }).click();
  const table = page.locator(".object-table table");
  await table.getByRole("button", { name: "Triangles" }).click();
  await table.getByRole("button", { name: "Triangles" }).click();
  await expect(table.getByRole("row").nth(1)).toContainText("Cable ring");
  await table.getByRole("checkbox", { name: "Select Cable ring" }).check();
  await expect(page.getByRole("contentinfo")).toContainText("1 selected");
  await expect(row(page, "Cable ring")).toBeVisible();
});

test("keeps the scene and the sizes of the panels after a reload", async ({ page }) => {
  await open(page);
  await row(page, "Pallet").click();
  await page.keyboard.press("Delete");
  const divider = page.getByRole("separator", { name: "Width of Scene" });
  await divider.focus();
  await page.keyboard.press("ArrowRight");
  const width = await divider.getAttribute("aria-valuenow");
  await expect(page.getByRole("contentinfo")).toContainText("Saved", { useInnerText: true });
  await page.waitForTimeout(600);
  await page.reload();
  await expect(tree(page)).toBeVisible();
  await expect(row(page, "Pallet")).toHaveCount(0);
  await expect(divider).toHaveAttribute("aria-valuenow", width!);
});

test("on a phone, the panels are tabs below a view that works by touch", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL: baseURL!,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto("/", { waitUntil: "networkidle" });
  const box = (await viewport(page).boundingBox())!;
  expect(box.height).toBeGreaterThan(300);
  await row(page, "Conveyor").tap();
  await page.getByRole("tab", { name: "Properties" }).tap();
  await expect(field(page, "Position X")).toHaveValue("2.6");
  await page.touchscreen.tap(box.x + 20, box.y + box.height - 20);
  await expect(page.getByRole("contentinfo")).toContainText("0 selected");
  await page.getByRole("button", { name: "Menu" }).tap();
  await page.getByRole("combobox", { name: "Find a command" }).fill("four");
  await page.getByRole("option", { name: /Four views/ }).tap();
  await expect(viewport(page).getByText("Front")).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expectNoOverflow(page);
  expect((await viewport(page).boundingBox())!.height).toBeGreaterThan(200);
  expect(errors).toEqual([]);
  await context.close();
});

test("without WebGL, the panels still work", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: []) {
      return type === "webgl2" ? null : original.call(this, type as "2d", ...rest);
    } as typeof original;
  });
  await open(page);
  await expect(page.getByText("The 3D view needs WebGL2")).toBeVisible();
  await row(page, "Pallet").click();
  await field(page, "Position X").fill("1");
  await page.keyboard.press("Enter");
  await expect(field(page, "Position X")).toHaveValue("1");
  await expectAccessible(page);
});

test("the shortcuts run commands, but not while a person types or after they are turned off", async ({
  page,
}) => {
  await open(page);
  await row(page, "Pallet").click();
  await viewport(page).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause animation" })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Play animation" })).toBeVisible();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(field(page, "Position X")).toHaveValue("-2.6");
  const grid = page.getByRole("toolbar", { name: "View" }).getByRole("button", { name: "Grid" });
  await expect(grid).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("g");
  await expect(grid).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("searchbox", { name: "Search objects" }).fill("");
  await page.keyboard.type("g");
  await expect(grid).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("searchbox", { name: "Search objects" }).fill("");
  await row(page, "Pallet").focus();
  await page.keyboard.press("?");
  await page.getByRole("dialog").getByRole("switch", { name: "Shortcuts with one key" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await row(page, "Pallet").focus();
  await page.keyboard.press("g");
  await expect(grid).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Control+d");
  await expect(row(page, "Pallet 2")).toBeVisible();
});
