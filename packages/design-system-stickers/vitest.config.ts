import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

const timeouts = { hookTimeout: 120_000, testTimeout: 120_000 };

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [svelte()],
        test: { name: "node", environment: "node", include: ["tests/*.test.ts"], ...timeouts },
      },
      {
        plugins: [svelte()],
        resolve: { conditions: ["browser"] },
        test: { name: "client", environment: "jsdom", include: ["tests/client/*.test.ts"], ...timeouts },
      },
    ],
  },
});
