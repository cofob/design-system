import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { mdsvex } from "mdsvex";
import { mdsvexOptions } from "./mdsvex.config.js";

export default {
  extensions: [".svelte", ".md"],
  preprocess: [vitePreprocess(), mdsvex(mdsvexOptions)],
  kit: {
    // The path of the site on its server, for example BASE_PATH=/docs. Empty for the root.
    paths: { base: process.env.BASE_PATH ?? "" },
    adapter: adapter({ fallback: "404.html" }),
  },
};
