import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [svelte()],
        test: {
          name: "ssr",
          environment: "node",
          include: ["tests/**/*.test.ts"],
          exclude: ["tests/client/**"],
        },
      },
      {
        plugins: [svelte()],
        resolve: { conditions: ["browser"] },
        test: { name: "client", environment: "jsdom", include: ["tests/client/**/*.test.ts"] },
      },
    ],
  },
});
