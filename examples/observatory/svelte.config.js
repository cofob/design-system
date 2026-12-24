import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

export default {
  preprocess: vitePreprocess(),
  kit: {
    // The path of the site on its server, for example BASE_PATH=/docs. Empty for the root.
    paths: { base: process.env.BASE_PATH ?? "" },
    adapter: adapter({ fallback: "404.html" }),
  },
};
