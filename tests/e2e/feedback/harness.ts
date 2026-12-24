import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";

export const adapters = ["native", "react", "svelte"] as const;
export type Adapter = (typeof adapters)[number];

const root = fileURLToPath(new URL("../../../", import.meta.url));
const entries: Record<Adapter, string> = { native: "native.ts", react: "react.tsx", svelte: "svelte.ts" };
const bundles = new Map<Adapter, Promise<string>>();

async function bundle(adapter: Adapter): Promise<string> {
  const result = await build({
    root,
    configFile: false,
    logLevel: "error",
    mode: "production",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: adapter === "svelte" ? [svelte({ configFile: false })] : [],
    build: {
      write: false,
      minify: false,
      lib: {
        entry: fileURLToPath(new URL(entries[adapter], import.meta.url)),
        formats: ["iife"],
        name: "feedback",
      },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  for (const output of outputs) {
    if (!("output" in output)) continue;
    for (const chunk of output.output) if (chunk.type === "chunk") return chunk.code;
  }
  throw new Error(`The ${adapter} feedback fixture produced no code.`);
}

/** Serves one adapter's fixture from the built packages. The page also has a dialog outside the application. */
export async function openFixture(page: Page, adapter: Adapter): Promise<void> {
  const code = bundles.get(adapter) ?? bundle(adapter);
  bundles.set(adapter, code);
  const [script, styles] = await Promise.all([
    code,
    readFile(`${root}packages/design-system-css/dist/index.css`, "utf8"),
  ]);
  await page.route(`**/__feedback/${adapter}`, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><html lang="en"><head><title>Feedback</title><style>${styles.replaceAll(/@font-face\s*{[^}]*}/g, "")}</style></head><body><div id="app"></div><dialog id="foreign" aria-label="Foreign"><button onclick="this.parentElement.close()">Close foreign</button></dialog><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`,
    }),
  );
  await page.goto(`/__feedback/${adapter}`);
  await page.locator("[data-ready]").waitFor({ state: "attached" });
}
