// Runs the visual tests in the official Playwright container.
//
//   npm run build:site
//   npm run test:visual [-- <playwright test arguments>]
//
// Fonts and the browser come from the container image, so local runs and CI render the same pixels.
// The image version always matches the installed Playwright version.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { userInfo } from "node:os";
import { fileURLToPath } from "node:url";

if (process.platform !== "linux") {
  throw new Error("Visual tests need a Linux host, because the container uses the installed node_modules.");
}

const root = fileURLToPath(new URL("../", import.meta.url));
if (!existsSync(`${root}apps/showroom/dist/index.html`)) {
  throw new Error("The static showroom is not built. Run `npm run build:site` first.");
}

const playwright = JSON.parse(await readFile(`${root}node_modules/@playwright/test/package.json`, "utf8"));
const { uid, gid } = userInfo();
const child = spawn(
  "docker",
  [
    ...["run", "--rm", "--init", "--ipc=host", "--platform=linux/amd64"],
    ...["--user", `${uid}:${gid}`, "--volume", `${root}:${root}`, "--workdir", root],
    ...["--env", "HOME=/tmp", "--env", "PLAYWRIGHT_SERVER=preview", "--env", `CI=${process.env.CI ?? ""}`],
    `mcr.microsoft.com/playwright:v${playwright.version}-noble`,
    ...["npx", "--no-install", "playwright", "test", "--grep", "@visual", "--workers=4"],
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
child.on("error", (error) => {
  console.error(`Could not start Docker: ${error.message}`);
  process.exitCode = 1;
});
child.on("close", (code) => {
  process.exitCode = code ?? 1;
});
