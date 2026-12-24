import react from "@astrojs/react";
import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";
import cdn from "./integrations/cdn.mjs";
import exampleProjects from "./integrations/example-projects.mjs";
import htmlExampleScripts from "./integrations/html-example-scripts.mjs";
import llmsTxt from "./integrations/llms-txt.mjs";
import socialImages from "./integrations/social-images.mjs";

export default defineConfig({
  site: "https://design.cofob.dev",
  output: "static",
  devToolbar: { enabled: false },
  integrations: [react(), svelte(), socialImages(), llmsTxt(), exampleProjects(), cdn()],
  vite: {
    plugins: [htmlExampleScripts()],
    // Islands import these. If Vite finds one late, it bundles again, and open pages get outdated files.
    optimizeDeps: {
      include: [
        "@jridgewell/sourcemap-codec",
        "@lucide/svelte",
        "lucide-react",
        "react",
        "react-dom",
        "sucrase",
      ],
    },
    ssr: {
      noExternal: [
        "@cofob/design-system-asciinema-player",
        "@cofob/design-system-markdown",
        "@cofob/design-system-editor",
        "@cofob/design-system-css",
        "@cofob/design-system-react",
        "@cofob/design-system-svelte",
        "@cofob/design-system-stickers",
      ],
    },
  },
});
