import react from "@astrojs/react";
import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";
import { docsMarkdown } from "./markdown/integration.mjs";

export default defineConfig({
  integrations: [docsMarkdown(), react(), svelte()],
  // The pages load no code before a click, and the next page is ready when the pointer is on its link.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
});
