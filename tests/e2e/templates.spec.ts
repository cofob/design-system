import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import list from "../../apps/showroom/src/templates/templates.json" with { type: "json" };

const frameworks = ["html", "react", "svelte"] as const;
type Framework = (typeof frameworks)[number];

/** Opens the full-size page and collects its errors. */
async function open(page: Page, id: string, framework: Framework, theme = "light") {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  // A check of the contrast during an animation gives a wrong result.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("cf-theme", value), theme);
  await page.goto(`/templates/${id}/${framework}/`);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("astro-island[ssr], [data-template]:not([data-ready])")).toHaveCount(0);
  return errors;
}

async function expectAccessible(page: Page, exclude: string[] = []) {
  const { violations } = await new AxeBuilder({ page }).exclude(exclude).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
}

test("the main navigation leads to the templates and their code", async ({ page }) => {
  await page.goto("/");
  const menu = page.locator("header [data-cf-navbar-trigger]");
  if (await menu.isVisible()) await menu.click();
  await page.locator("header").getByRole("link", { name: "Templates" }).click();
  const main = page.getByRole("main");
  await expect(main.getByRole("listitem")).toHaveCount(list.templates.length);
  await main.getByRole("link", { name: "Settings" }).click();

  for (const [tab, label] of [
    ["HTML", "html"],
    ["React", "react"],
    ["Svelte", "svelte"],
  ] as const) {
    await page.getByRole("tab", { name: tab }).click();
    const path = `/templates/settings/${label}/`;
    await expect(page.locator(`iframe[title="Settings in ${tab}"]`)).toHaveAttribute("src", path);
    await expect(page.getByRole("link", { name: "Open the page" })).toHaveAttribute("href", path);
    await expect(
      page.frameLocator(`iframe[title="Settings in ${tab}"]`).getByRole("heading", { level: 1 }),
    ).toHaveText("Settings");
    await expect(page.getByRole("textbox", { name: "Settings code" })).toHaveValue(/Weekly summary/);
  }
  // The page in the frame has its own test.
  await expectAccessible(page, ["iframe"]);
});

test("the full-size pages are not for search engines", async ({ page }) => {
  await page.goto("/templates/list/html/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator(".astro-header")).toHaveCount(0);
});

/** The empty space at the left and at the right of the content. */
async function getMargins(page: Page) {
  return page.evaluate(() => {
    const boxes = [...document.querySelectorAll("nav *, main *")]
      .filter((element) => element.checkVisibility() && element.children.length === 0)
      .map((element) => element.getBoundingClientRect())
      .filter(({ width, height }) => width > 1 && height > 1);
    return {
      left: Math.min(...boxes.map(({ left }) => left)),
      right: document.documentElement.clientWidth - Math.max(...boxes.map(({ right }) => right)),
    };
  });
}

for (const { id } of list.templates) {
  test(`${id} has the same content in each framework`, async ({ page }) => {
    const snapshots: string[] = [];
    for (const framework of frameworks) {
      await open(page, id, framework);
      snapshots.push(await page.locator("body").ariaSnapshot());
    }
    expect(snapshots[1]).toBe(snapshots[0]);
    expect(snapshots[2]).toBe(snapshots[0]);
  });

  for (const framework of frameworks) {
    test(`${id} in ${framework} fits phones and ultrawide screens`, async ({ page }) => {
      await open(page, id, framework);
      for (const [width, height] of [
        [320, 640],
        [390, 844],
        [844, 390],
        [768, 1024],
        [1024, 768],
        [1440, 700],
        [1920, 1080],
        [2560, 1440],
        [3440, 1440],
        [3840, 2160],
      ] as const) {
        await page.setViewportSize({ width, height });
        const scrolled = await page.evaluate(() => {
          window.scrollTo({ left: 100, behavior: "instant" });
          return window.scrollX;
        });
        expect(scrolled, `${width}px`).toBe(0);
        if (width < 1920) continue;
        const { left, right } = await getMargins(page);
        expect(Math.abs(left - right), `${width}px: ${left} and ${right}`).toBeLessThan(width * 0.15);
      }
    });

    for (const theme of ["light", "dark"]) {
      test(`${id} in ${framework} is accessible in the ${theme} theme`, async ({ page }) => {
        const errors = await open(page, id, framework, theme);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        await expect(page.getByRole("main")).toHaveCount(1);
        await expectAccessible(page);
        await page.setViewportSize({ width: 320, height: 640 });
        await expectAccessible(page);
        expect(errors).toEqual([]);
      });
    }
  }
}

test("the title of a PostCard has the same style in each framework", async ({ page }) => {
  const styles: string[] = [];
  for (const framework of frameworks) {
    await open(page, "article", framework);
    styles.push(
      await page.locator(".cf-post-card__title").evaluate((element) => {
        const { fontSize, fontWeight, letterSpacing, lineHeight, marginBlock, textWrap } =
          getComputedStyle(element);
        return [fontSize, fontWeight, letterSpacing, lineHeight, marginBlock, textWrap].join(" ");
      }),
    );
  }
  expect(new Set(styles).size).toBe(1);
});

for (const framework of frameworks) {
  test.describe(`${framework} templates`, () => {
    test("the sign-in shows errors for wrong data", async ({ page }) => {
      const errors = await open(page, "sign-in", framework);
      const email = page.getByRole("textbox", { name: "Email" });
      const password = page.locator("[name=password]");
      const submit = page.getByRole("button", { name: "Sign in" });
      await submit.click();
      await expect(page.getByText("Enter your email address.")).toBeVisible();
      await expect(page.getByText("Enter your password.")).toBeVisible();
      await expect(email).toBeFocused();
      await email.fill("ada@example.com");
      await password.fill("wrong");
      await password.press("Enter");
      await expect(password).toBeFocused();
      await expect(password).toHaveAccessibleDescription("The email or the password is wrong.");
      await expectAccessible(page);
      await password.fill("password");
      await submit.click();
      await expect(page.getByRole("status")).toContainText("You are signed in.");
      await expect(page.getByText("The email or the password is wrong.")).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test("the admin page opens its menu on a narrow screen", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      const errors = await open(page, "admin", framework);
      const menu = page.getByRole("button", { name: "Menu" });
      await menu.press("Enter");
      const drawer = page.getByRole("dialog", { name: "Admin" });
      await expect(drawer.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
      await expectAccessible(page);
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(menu).toBeFocused();
      await page.getByRole("button", { name: /Switch to Dark theme/ }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      expect(errors).toEqual([]);
    });

    test("the header and the sidebar have the same edge", async ({ page }) => {
      await page.setViewportSize({ width: 3440, height: 1440 });
      for (const id of ["admin", "docs"]) {
        await open(page, id, framework);
        const header = await page.locator(".cf-navbar").boundingBox();
        const sidebar = await page.locator(".cf-sidebar").boundingBox();
        const brand = await page.getByRole("link", { name: "Relay home" }).boundingBox();
        expect(header!.x).toBe(sidebar!.x);
        expect(brand!.x - sidebar!.x).toBeLessThan(32);
      }
    });

    test("the settings save", async ({ page }) => {
      const errors = await open(page, "settings", framework);
      const name = page.getByRole("textbox", { name: "Name" });
      await page.getByRole("button", { name: "Save" }).click();
      await expect(name).toBeFocused();
      await expect(name).toHaveAccessibleDescription("Enter your name.");
      await expect(page.locator(".cf-toast")).toHaveCount(0);
      await name.fill("Ada");
      await page.getByRole("textbox", { name: "Email" }).fill("ada@example.com");
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.locator(".cf-toast")).toContainText("Settings saved");
      // Known defect: the items of the toast list have the role "status", so the list has no list items.
      await expectAccessible(page, [".cf-toast-viewport"]);
      expect(errors).toEqual([]);
    });

    test("the list filters, sorts, and deletes", async ({ page }) => {
      const errors = await open(page, "list", framework);
      const names = page.locator("tbody th");
      const pages = page.getByRole("navigation", { name: "Pages of services" });
      await expect(names).toHaveText(["api", "backup", "cache", "database", "mail"]);
      await pages.getByRole("button", { name: "Next" }).click();
      await expect(names).toHaveText(["queue", "search", "website"]);
      await expect(pages.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");

      const memory = page.getByRole("button", { name: "Memory" });
      await memory.press("Enter");
      await expect(memory).toBeFocused();
      await expect(names).toHaveText(["backup", "mail", "queue", "website", "cache"]);
      await memory.press("Enter");
      await expect(page.getByRole("columnheader", { name: "Memory" })).toHaveAttribute(
        "aria-sort",
        "descending",
      );
      await expect(names).toHaveText(["database", "search", "api", "cache", "website"]);

      const search = page.getByRole("searchbox", { name: "Search" });
      await search.fill("nothing");
      await expect(page.getByText("No services match")).toBeVisible();
      await expect(page.getByRole("table")).toBeHidden();
      await search.fill("");
      await page.getByRole("combobox", { name: "Status" }).selectOption("failed");
      await expect(page.getByText("1 of 8 services")).toBeVisible();
      await expect(pages).toBeHidden();

      const remove = page.getByRole("button", { name: "Delete" });
      await expect(remove).toBeDisabled();
      await page.getByRole("checkbox", { name: "Select all services" }).check({ force: true });
      await expect(page.getByRole("checkbox", { name: "Select mail" })).toBeChecked();
      await remove.click();
      const dialog = page.getByRole("alertdialog", { name: "Delete mail?" });
      await expectAccessible(page);
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).toBeHidden();
      await expect(remove).toBeFocused();
      await remove.click();
      await dialog.getByRole("button", { name: "Delete" }).click();
      await expect(page.getByText("0 of 7 services")).toBeVisible();
      await expect(page.locator(".cf-toast")).toContainText("mail");
      expect(errors).toEqual([]);
    });

    test("the list fits a narrow screen", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await open(page, "list", framework);
      const heights = await page
        .locator("tbody .cf-status-indicator")
        .evaluateAll((items) => items.map((item) => item.getClientRects()[0]!.height));
      // Each status is one line.
      expect(Math.max(...heights)).toBeLessThan(30);
      const search = page.locator(".cf-search-field");
      const width = (await search.boundingBox())!.width;
      await page.getByRole("searchbox").fill("a");
      await expect(page.getByRole("button", { name: "Clear search" })).toBeVisible();
      expect((await search.boundingBox())!.width).toBe(width);
    });

    test("the status page shows each day", async ({ page }) => {
      const errors = await open(page, "status", framework);
      const mail = page.getByRole("slider", { name: "Mail" });
      await mail.focus();
      await expect(mail).toHaveAttribute("aria-valuetext", "Jul 19, 2026: Slow");
      await mail.press("ArrowLeft");
      await expect(mail).toHaveAttribute("aria-valuetext", "Jul 18, 2026: Operational");
      expect(errors).toEqual([]);
    });

    test("the server error page loads again", async ({ page }) => {
      await open(page, "server-error", framework);
      const loaded = page.waitForEvent("load");
      await page.getByRole("button", { name: "Try again" }).click();
      await loaded;
      await expect(page.getByRole("heading", { level: 1, name: "Server error" })).toBeVisible();
    });

    test("the documentation links to its headings", async ({ page }) => {
      const errors = await open(page, "docs", framework);
      const link = page
        .getByRole("navigation", { name: "On this page" })
        .getByRole("link", { name: "Restore" });
      await link.press("Enter");
      await expect(page).toHaveURL(/#restore$/);
      await expect(page.getByRole("heading", { name: "Restore a backup" })).toBeInViewport();
      expect(errors).toEqual([]);
    });

    test("the article opens its image", async ({ page }) => {
      const errors = await open(page, "article", framework);
      const image = page.getByRole("article").getByRole("link", { name: /A phone and a laptop/ });
      await image.press("Enter");
      const viewer = page.getByRole("dialog");
      await expect(viewer).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press("Escape");
      await expect(viewer).toBeHidden();
      await expect(image).toBeFocused();
      expect(errors).toEqual([]);
    });

    test("the chat sends a message", async ({ page, isMobile }) => {
      const errors = await open(page, "chat", framework);
      const field = page.getByRole("textbox", { name: "Message" });
      const last = page.getByRole("list", { name: "Release" }).locator(".cf-chat__row").last();
      for (const text of ["Done <b>", "The notes are ready."]) {
        await field.fill(text);
        // Enter adds a line on a touch screen.
        if (isMobile) await page.getByRole("button", { name: "Send" }).click();
        else await field.press("Enter");
        await expect(last).toContainText(text);
        await expect(last).toContainText("Sending");
        await expect(last.locator(".cf-chat__status")).toHaveText("Sent");
        await expect(field).toHaveValue("");
      }
      await expect(page.locator(".cf-chat__row[data-own] .cf-chat__author")).toHaveCount(1);
      await expectAccessible(page);
      expect(errors).toEqual([]);
    });
  });
}
