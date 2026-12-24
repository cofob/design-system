import { getThemeScript } from "@cofob/design-system-css";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// Puts the theme script in <head>, so that the saved theme is set before the first paint.
const themeScript: Plugin = {
  name: "theme-script",
  transformIndexHtml: () => [{ tag: "script", children: getThemeScript(), injectTo: "head-prepend" }],
};

export default defineConfig({ plugins: [react(), themeScript] });
