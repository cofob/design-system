import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, searchForWorkspaceRoot } from "vite";

export default defineConfig({
  plugins: [sveltekit()],
  // The font of the design system is in the root of the workspace.
  server: { fs: { allow: [searchForWorkspaceRoot(process.cwd())] } },
});
