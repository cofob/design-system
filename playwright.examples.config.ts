import { defineConfig, devices } from "@playwright/test";

// These tests use the built examples. Run `npm run build` first.
const firstPort = Number(process.env.EXAMPLES_PORT ?? 4531);
/** Space-separated names of examples. Without it, the tests of all examples run. */
const selected = process.env.EXAMPLES?.split(" ");
const allServers = [
  ["cofob-dev", (port: number) => `node examples/static-status/serve.mjs examples/cofob-dev/build ${port}`],
  ["react-admin", (port: number) => `npm run preview -w @cofob/example-react-admin -- --port ${port}`],
  ["static-status", (port: number) => `npm run preview -w @cofob/example-static-status -- dist ${port}`],
  [
    "sveltekit-settings",
    (port: number) => `PORT=${port} ORIGIN=http://localhost:${port} node examples/sveltekit-settings/build`,
  ],
  ["astro-docs", (port: number) => `npm run preview -w @cofob/example-astro-docs -- --port ${port}`],
  ["keyboard", (port: number) => `npm run preview -w @cofob/example-keyboard -- --port ${port}`],
  [
    "observatory",
    (port: number) => `node examples/static-status/serve.mjs examples/observatory/build ${port}`,
  ],
  ["workspace", (port: number) => `node examples/static-status/serve.mjs examples/workspace/build ${port}`],
  ["scene-editor", (port: number) => `npm run preview -w @cofob/example-scene-editor -- --port ${port}`],
  ["messenger", (port: number) => `npm run preview -w @cofob/example-messenger -- --port ${port}`],
] as const;
const servers = allServers
  .map(([name, command], index) => ({ name, port: firstPort + index, command: command(firstPort + index) }))
  .filter(({ name }) => !selected || selected.includes(name));

export default defineConfig({
  testDir: "tests/examples",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    ...devices["Desktop Chrome"],
    // axe reads wrong colors while a surface fades in.
    contextOptions: { reducedMotion: "reduce" },
    trace: process.env.CI ? "on-first-retry" : "retain-on-failure",
  },
  projects: servers.map(({ name, port }) => ({
    name,
    testMatch: `${name}.spec.ts`,
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: servers.map(({ command, port }) => ({
    command,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  })),
});
