import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import react from "@vitejs/plugin-react";
import { build, type Plugin } from "vite";
import componentGroups from "../../apps/showroom/src/data/components.json" with { type: "json" };
import templateList from "../../apps/showroom/src/templates/templates.json" with { type: "json" };

const root = new URL("../../", import.meta.url);
const showroom = new URL("apps/showroom/package.json", root).pathname;
const frameworks = ["html", "react", "svelte"] as const;
type Framework = (typeof frameworks)[number];

const componentSlugs = componentGroups.flatMap(({ components }) =>
  components.map(({ name }) => name.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()),
);

async function read(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  expect(response.ok(), path).toBe(true);
  return response.text();
}

test("llms.txt links to every component and to files that exist", async ({ request }) => {
  test.setTimeout(120_000);
  const response = await request.get("/llms.txt");
  expect(response.headers()["content-type"]).toContain("text/plain");
  const index = await response.text();
  expect(index).toMatch(/^# cofob Design System\n\n> HTML, React, and Svelte components with one stylesheet/);
  // The llms.txt format: after the first "##", there are only sections with lists of links.
  const [, ...sections] = index.split(/^## /m);
  for (const section of sections)
    for (const line of section.split("\n").slice(1))
      expect(line).toMatch(/^(?:- \[.+\]\(https:\/\/.+\): .+)?$/);
  expect(index).toContain("\n## Optional\n");
  for (const { id } of templateList.templates) expect(index).toContain(`/llms/templates/${id}.md)`);
  for (const slug of componentSlugs) expect(index).toContain(`/llms/components/${slug}.md)`);

  const links = [...index.matchAll(/\]\(https:\/\/design\.cofob\.dev([^)]+)\)/g)].map(([, path]) => path!);
  for (const path of new Set(links)) await read(request, path);
});

test("Markdown pages have the content types and links of the site", async ({ page, request }) => {
  test.setTimeout(120_000);
  await page.goto("/components/button/");
  const alternate = page.locator('link[rel="alternate"][type="text/markdown"]');
  await expect(alternate).toHaveAttribute("href", "https://design.cofob.dev/llms/components/button.md");
  await expect(page.locator('link[rel="describedby"]')).toHaveAttribute(
    "href",
    "https://design.cofob.dev/llms.txt",
  );
  await page.goto("/");
  await expect(alternate).toHaveAttribute("href", "https://design.cofob.dev/llms/index.md");
  expect(await read(request, "/llms/index.md")).toBe(await read(request, "/llms.txt"));

  const response = await request.get("/llms/components/button.md");
  expect(response.headers()["content-type"]).toContain("text/markdown");
  const button = await response.text();
  expect(button.startsWith("# Button\n")).toBe(true);
  for (const title of ["Import", "HTML", "React", "Svelte"]) expect(button).toContain(`\n## ${title}\n`);
  for (const language of ["html", "tsx", "svelte"]) expect(button).toContain(`\n\`\`\`${language}\n`);

  const full = await read(request, "/llms-full.txt");
  expect(full).toContain("# Button");
  expect(full).toContain("## GitHub Packages");
  expect((await request.get("/llms/components/does-not-exist.md")).status()).toBe(404);
});

test("the native files have the setup, the state, and the code of the components", async ({ request }) => {
  const index = await read(request, "/llms.txt");
  const swift = await read(request, "/llms-swift.txt");
  expect(swift).toContain(".cofobTheme(");
  expect(swift).toContain("\n```swift\n");
  expect(swift).toContain("- SkipLink. macOS and iOS: not available.");
  for (const [tab, language] of [
    ["swift", "swift"],
    ["kotlin", "kotlin"],
    ["csharp", "xaml"],
    ["rust", "rust"],
  ]) {
    const bundle = await read(request, `/llms-${tab}.txt`);
    expect(bundle).toContain(`https://design.cofob.dev/llms/native/${tab}/button.md`);
    expect(bundle).toContain("\n## Rules\n");
    expect(bundle.length).toBeLessThan(150 * 1024);
    // A model for a native app must not read the rules for the web first.
    const link = index.indexOf(`(https://design.cofob.dev/llms-${tab}.txt)`);
    expect(link).toBeGreaterThan(0);
    expect(link).toBeLessThan(index.indexOf("**Rules**"));
    const button = await read(request, `/llms/native/${tab}/button.md`);
    expect(button).toContain(`\n## Basic\n\n\`\`\`${language}\n`);
    expect(button).toContain(`\n## API\n\n\`\`\`${tab}\n`);
  }
  // The code of the native packages is only in their own files.
  expect(await read(request, "/llms-full.txt")).not.toContain("\n```xaml\n");
});

test("the examples page links to files that exist", async ({ request }) => {
  test.setTimeout(120_000);
  const examples = await read(request, "/llms/examples.md");
  const links = [...examples.matchAll(/\]\(https:\/\/design\.cofob\.dev([^)]+)\)/g)].map(([, path]) => path!);
  expect(links).toContain("/llms/projects/messenger.md");
  const native = "https://github.com/cofob/design-system/tree/main/examples/native/gpui/messenger";
  expect(examples).toContain(`[Source code for gpui](${native})`);
  expect(await read(request, "/llms-rust.txt")).toContain(`- [Messenger](${native}): `);
  for (const path of new Set(links)) await read(request, path);
});

/** The code blocks between a heading and the next heading. */
function codeAfter(markdown: string, heading: string) {
  const start = markdown.indexOf(`\n${heading}\n`);
  expect(start, heading).toBeGreaterThan(-1);
  const blocks: string[] = [];
  let block: string[] | undefined;
  for (const line of markdown.slice(start + heading.length + 2).split("\n")) {
    if (line.startsWith("```")) {
      if (block) blocks.push(block.join("\n"));
      block = block ? undefined : [];
    } else if (block) block.push(line);
    else if (/^#+ /.test(line)) break;
  }
  return blocks;
}

/** Resolves the npm names to the packages of this repository, and reads the sources from memory. */
function sources(files: Record<string, string>): Plugin {
  const prefix = "/llms-test/";
  return {
    name: "llms-test-sources",
    enforce: "pre",
    resolveId(id, importer) {
      if (id.startsWith(prefix) || !importer) return id;
      if (!importer.startsWith(prefix)) return null;
      if (id.startsWith("./")) return prefix + id.slice(2);
      return this.resolve(id.replace("@cofob2/", "@cofob/"), showroom, { skipSelf: true });
    },
    load: (id) => files[id.replace(prefix, "").split("?")[0]!],
  };
}

async function bundle(files: Record<string, string>) {
  const result = await build({
    root: root.pathname,
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [sources(files), react(), svelte({ configFile: false, compilerOptions: { css: "injected" } })],
    build: {
      write: false,
      minify: false,
      assetsInlineLimit: 1e7,
      rollupOptions: {
        input: "/llms-test/entry.tsx",
        output: { codeSplitting: false, entryFileNames: "app.js", assetFileNames: "app[extname]" },
      },
    },
  });
  const { output } = (Array.isArray(result) ? result[0] : result) as {
    output: Array<Record<string, unknown>>;
  };
  const text = (name: string) => {
    const file = output.find(({ fileName }) => fileName === name);
    return String(file?.code ?? file?.source ?? "");
  };
  return { script: text("app.js"), style: text("app.css") };
}

const bodyContent = /(<body[^>]*>)[\s\S]*(<\/body>)/;

/** Makes a page from the code in the file for one framework, as a reader would do it. */
async function createPage(framework: Framework, documentation: string, template?: string) {
  const start = codeAfter(documentation, "## Start");
  const part = template ? codeAfter(documentation, `### ${template}`)[0]! : "";
  if (framework === "html") {
    const [page] = start;
    if (!template) return { html: page! };
    return { html: page!.replace(bodyContent, (_, open, close) => `${open}${part}${close}`) };
  }
  // The first block is the command that installs the packages.
  const [, first, second] = start;
  let files: Record<string, string>;
  if (framework === "react") {
    const name = part.match(/export function (\w+)/)?.[1];
    const main = template
      ? `import { ${name} } from "./template.tsx";\n${first!.replace("<App />", `<${name} />`)}`
      : first!;
    files = { "entry.tsx": main, "template.tsx": part };
  } else {
    files = {
      "entry.tsx":
        'import { mount } from "svelte"; import App from "./App.svelte"; mount(App, { target: document.body });',
      "App.svelte":
        '<script>import Layout from "./layout.svelte"; import Page from "./page.svelte";</script><Layout><Page /></Layout>',
      "layout.svelte": template
        ? first!.replace(/<AppShell>[\s\S]*<\/AppShell>/, "{@render children()}")
        : first!,
      "page.svelte": template ? part : second!,
    };
  }
  const { script, style } = await bundle(files);
  return {
    script,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Test</title><meta name="viewport" content="width=device-width"><style>${style}</style></head><body><div id="root"></div><script type="module" src="/llms-test/app.js"></script></body></html>`,
  };
}

async function open(page: Page, request: APIRequestContext, framework: Framework, template?: string) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const { html, script } = await createPage(
    framework,
    await read(request, `/llms-${framework}.txt`),
    template,
  );
  await page.route("**/llms-test/", (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.route("**/llms-test/app.js", (route) =>
    route.fulfill({ contentType: "text/javascript", body: script ?? "" }),
  );
  await page.route("https://design.cofob.dev/cdn/css/*/**", async (route) => {
    const file = new URL(route.request().url()).pathname.replace(/^\/cdn\/css\/[^/]+\//, "");
    await route.fulfill({
      path: new URL(`packages/design-system-css/dist/${file}`, root).pathname,
      headers: { "access-control-allow-origin": "*" },
    });
  });
  // A check of the contrast during an animation gives a wrong result.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/llms-test/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return errors;
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
}

for (const framework of frameworks) {
  test.describe(`${framework} code for language models`, () => {
    test.describe.configure({ timeout: 120_000 });

    test("the start page has a theme button and a toast", async ({ page, request }) => {
      const errors = await open(page, request, framework);
      await expectAccessible(page);
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.locator(".cf-toast")).toContainText("Notes saved");

      const menu = page.getByText("Menu", { exact: true });
      if (await page.locator(".cf-navbar__menu-trigger").isVisible()) await menu.locator("..").click();
      const toggle = page.locator(".cf-theme-toggle");
      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      expect(errors).toEqual([]);
    });

    for (const { title } of templateList.templates) {
      test(`the template "${title}" works on the start page`, async ({ page, request }) => {
        const errors = await open(page, request, framework, title);
        await expect(page.getByRole("main")).toHaveCount(1);
        await expectAccessible(page);
        expect(errors).toEqual([]);
      });
    }

    test("the settings show a toast", async ({ page, request }) => {
      const errors = await open(page, request, framework, "Settings");
      await page.getByRole("textbox", { name: "Name" }).fill("Ada");
      await page.getByRole("textbox", { name: "Email" }).fill("ada@example.com");
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.locator(".cf-toast")).toContainText("Settings saved");
      expect(errors).toEqual([]);
    });
  });
}
