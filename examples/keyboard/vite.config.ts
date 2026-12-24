import { getThemeScript } from "@cofob/design-system-css";
import react from "@vitejs/plugin-react";
import { createServer, defineConfig, type Plugin } from "vite";

// Puts the theme script in <head>, so the saved theme is set before the first paint.
const themeScript: Plugin = {
  name: "theme-script",
  transformIndexHtml: () => [{ tag: "script", children: getThemeScript(), injectTo: "head-prepend" }],
};

// Writes the page into the HTML file, so that the text is there before the scripts run.
let base = "/";
const prerender: Plugin = {
  name: "prerender",
  apply: "build",
  configResolved(config) {
    base = config.base;
  },
  transformIndexHtml: {
    order: "pre",
    async handler(html) {
      const server = await createServer({
        base,
        configFile: false,
        appType: "custom",
        logLevel: "error",
        optimizeDeps: { noDiscovery: true },
        plugins: [react()],
        server: { middlewareMode: true, ws: false },
      });
      try {
        const { renderPage } = await server.ssrLoadModule("/src/prerender.tsx");
        return html.replace('<div id="root"></div>', `<div id="root">${renderPage()}</div>`);
      } finally {
        await server.close();
      }
    },
  },
};

export default defineConfig({ plugins: [react(), themeScript, prerender] });
