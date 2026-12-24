import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";

export const adapters = ["native", "react", "svelte"] as const;
export type Adapter = (typeof adapters)[number];

const directory = fileURLToPath(new URL(".", import.meta.url));
const root = fileURLToPath(new URL("../../../", import.meta.url));
const entries: Record<Adapter, string> = {
  native: `${directory}native.ts`,
  react: `${directory}react.tsx`,
  svelte: `${directory}svelte.ts`,
};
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
      lib: { entry: entries[adapter], formats: ["iife"], name: "overlays" },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  for (const output of outputs) {
    if (!("output" in output)) continue;
    for (const chunk of output.output) if (chunk.type === "chunk") return chunk.code;
  }
  throw new Error(`The ${adapter} overlay fixture produced no code.`);
}

/** Serves one adapter's overlay fixture from the built packages, independent of the showroom pages. */
export async function openFixture(page: Page, adapter: Adapter, query = ""): Promise<void> {
  let code = bundles.get(adapter);
  if (!code) {
    code = bundle(adapter);
    bundles.set(adapter, code);
  }
  const [script, styles] = await Promise.all([
    code,
    readFile(`${root}packages/design-system-css/dist/index.css`, "utf8"),
  ]);
  const direction = query.includes("rtl") ? "rtl" : "ltr";
  await page.route(`**/__overlays/${adapter}**`, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><html lang="en" dir="${direction}"><head><title>Overlays</title><style>${styles.replaceAll(/@font-face\s*{[^}]*}/g, "")}</style></head><body><div id="app"></div><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`,
    }),
  );
  await page.goto(`/__overlays/${adapter}${query}`);
  await page.locator("[data-ready]").waitFor({ state: "attached" });
}
