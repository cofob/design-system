import { getThemeScript } from "@cofob/design-system-css";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// The saved density must be set before the first paint, like the theme. index.html has the default.
const densityScript = `try{const d=localStorage.getItem("scene-editor-density");if(/^(comfortable|compact|dense)$/.test(d))document.documentElement.dataset.density=d}catch{}`;

const headScripts: Plugin = {
  name: "head-scripts",
  transformIndexHtml: () => [
    { tag: "script", children: getThemeScript(), injectTo: "head-prepend" },
    { tag: "script", children: densityScript, injectTo: "head-prepend" },
  ],
};

export default defineConfig({ plugins: [react(), headScripts] });
