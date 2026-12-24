// Checks the publishable packages: archive contents, publint, and type exports.
//
//   node scripts/check-packages.mjs [archive] [publint] [exports]
//
// With no arguments, all checks run.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";

const packageRequirements = {
  "@cofob/design-system-asciinema-player": {
    files: [
      "LICENSE",
      "LICENSES/asciinema-player-Apache-2.0.txt",
      "README.md",
      "THIRD_PARTY_NOTICES.md",
      "dist/index.js",
      "dist/index.min.js",
      "dist/index.d.ts",
      "dist/react/index.js",
      "dist/react/index.d.ts",
      "dist/svelte/index.js",
      "dist/svelte/index.d.ts",
      "dist/styles.css",
    ],
    patterns: [
      { description: "compiled JavaScript", test: (file) => /^dist\/.+\.js$/.test(file) },
      { description: "TypeScript declarations", test: (file) => /^dist\/.+\.d\.ts$/.test(file) },
      { description: "compiled player stylesheet", test: (file) => file === "dist/styles.css" },
    ],
  },
  "@cofob/design-system-markdown": {
    files: [
      "LICENSE",
      "README.md",
      "dist/index.js",
      "dist/index.d.ts",
      "dist/react/index.js",
      "dist/react/index.d.ts",
      "dist/svelte/index.js",
      "dist/svelte/index.d.ts",
      "dist/styles.css",
    ],
    patterns: [
      { description: "compiled JavaScript", test: (file) => /^dist\/.+\.js$/.test(file) },
      { description: "TypeScript declarations", test: (file) => /^dist\/.+\.d\.ts$/.test(file) },
    ],
  },
  "@cofob/design-system-editor": {
    files: [
      "LICENSE",
      "README.md",
      "dist/index.js",
      "dist/index.d.ts",
      "dist/react/index.js",
      "dist/react/index.d.ts",
      "dist/svelte/index.js",
      "dist/svelte/index.d.ts",
      "dist/styles.css",
    ],
    patterns: [
      { description: "compiled JavaScript", test: (file) => /^dist\/.+\.js$/.test(file) },
      { description: "TypeScript declarations", test: (file) => /^dist\/.+\.d\.ts$/.test(file) },
    ],
  },
  "@cofob/design-system-assets": {
    files: [
      "LICENSE",
      "README.md",
      "dist/index.js",
      "dist/index.d.ts",
      "dist/cli.js",
      "dist/cli.d.ts",
      "dist/types.js",
      "dist/types.d.ts",
    ],
    patterns: [
      { description: "compiled JavaScript", test: (file) => /^dist\/.+\.js$/.test(file) },
      { description: "TypeScript declarations", test: (file) => /^dist\/.+\.d\.ts$/.test(file) },
    ],
  },
  "@cofob/design-system-stickers": {
    files: [
      "LICENSE",
      "README.md",
      "THIRD_PARTY_NOTICES.md",
      "dist/index.js",
      "dist/index.d.ts",
      "dist/react/index.js",
      "dist/react/index.d.ts",
      "dist/svelte/index.js",
      "dist/svelte/index.d.ts",
      "dist/cli.js",
    ],
    patterns: [
      { description: "metadata of each pack", test: (file) => /^dist\/packs\/.+\.js$/.test(file) },
      {
        description: "React components of each pack",
        test: (file) => /^dist\/react\/packs\/.+\.js$/.test(file),
      },
      {
        description: "Svelte components of each pack",
        test: (file) => /^dist\/svelte\/packs\/.+\.js$/.test(file),
      },
      { description: "generated React exports", test: (file) => file === "dist/react/index.js" },
    ],
  },
  "@cofob/design-system-css": {
    files: [
      "LICENSE",
      "LICENSES/OFL-1.1.txt",
      "dist/index.css",
      "dist/tokens.css",
      "dist/fonts.css",
      "dist/base.css",
      "dist/components.css",
      "dist/shiki.css",
      "dist/postcss.css",
      "dist/index.min.js",
      "dist/index.js",
      "dist/index.d.ts",
      "dist/fonts/Manrope.woff2",
    ],
  },
  "@cofob/design-system-react": {
    files: [
      "LICENSE",
      "dist/index.js",
      "dist/index.d.ts",
      "dist/static.js",
      "dist/static.d.ts",
      "dist/client.js",
      "dist/client.d.ts",
      "dist/types.js",
      "dist/types.d.ts",
    ],
    patterns: [
      { description: "compiled JavaScript", test: (file) => /^dist\/.+\.js$/.test(file) },
      { description: "TypeScript declarations", test: (file) => /^dist\/.+\.d\.ts$/.test(file) },
    ],
  },
  "@cofob/design-system-svelte": {
    files: ["LICENSE", "dist/index.js", "dist/index.d.ts", "dist/types.js", "dist/types.d.ts"],
    patterns: [
      { description: "compiled JavaScript", test: (file) => /^dist\/.+\.js$/.test(file) },
      { description: "TypeScript declarations", test: (file) => /^dist\/.+\.d\.ts$/.test(file) },
      {
        description: "packaged Svelte components",
        test: (file) => /^dist\/components\/.+\.svelte$/.test(file),
      },
      {
        description: "Svelte component declarations",
        test: (file) => /^dist\/components\/.+\.svelte\.d\.ts$/.test(file),
      },
    ],
  },
};

const attwArguments = {
  "design-system-assets": ["--entrypoints", "."],
  "design-system-stickers": ["--entrypoints", ".", "./react"],
  "design-system-css": ["--entrypoints", ".", "./types"],
  "design-system-asciinema-player": ["--entrypoints", ".", "./react"],
  "design-system-markdown": ["--entrypoints", ".", "./react"],
  "design-system-editor": ["--entrypoints", ".", "./react"],
  "design-system-react": ["--entrypoints", ".", "./static", "./client", "./types"],
  "design-system-svelte": ["--ignore-rules", "internal-resolution-error"],
};
const packageDirectories = Object.keys(attwArguments);

function parsePackResult(stdout, packageName) {
  const jsonStart = stdout.lastIndexOf("\n[");
  const json = (jsonStart >= 0 ? stdout.slice(jsonStart + 1) : stdout).trim();
  try {
    const [pack] = JSON.parse(json);
    if (!pack?.files) throw new Error("npm did not return a package file list");
    return pack;
  } catch (error) {
    throw new Error(`${packageName}: could not parse npm pack --json output: ${error.message}`, {
      cause: error,
    });
  }
}

function collectExportTargets(value, targets = []) {
  if (typeof value === "string") {
    if (value.startsWith("./") && value !== "./package.json" && !value.includes("*"))
      targets.push(value.slice(2));
    return targets;
  }
  if (!value || typeof value !== "object") return targets;
  for (const child of Object.values(value)) collectExportTargets(child, targets);
  return targets;
}

function assertPackageContents(manifest, pack) {
  const requirements = packageRequirements[manifest.name];
  if (!requirements) throw new Error(`${manifest.name}: package-specific archive requirements are undefined`);

  const packedFiles = new Map(pack.files.map((file) => [file.path, file]));
  const exportedFiles = collectExportTargets(manifest.exports);
  const requiredFiles = [...new Set([...requirements.files, ...exportedFiles])];
  const errors = [];

  for (const file of requiredFiles) {
    const packed = packedFiles.get(file);
    if (!packed) errors.push(`missing required file: ${file}`);
    else if (packed.size <= 0) errors.push(`required file is empty: ${file}`);
  }

  for (const pattern of requirements.patterns ?? []) {
    if (![...packedFiles.keys()].some(pattern.test)) errors.push(`missing ${pattern.description} in dist`);
  }

  const font = packedFiles.get("dist/fonts/Manrope.woff2");
  if (font && font.size < 1_000) errors.push("dist/fonts/Manrope.woff2 is unexpectedly small");

  if (errors.length > 0) {
    throw new Error(`${manifest.name} archive failed acceptance checks:\n- ${errors.join("\n- ")}`);
  }
}

const root = new URL("../", import.meta.url);

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: ["ignore", "pipe", "pipe"], ...options });
    const stdout = [];
    const stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.on("error", reject);
    child.on("close", (status) => {
      const result = {
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
      };
      if (status === 0) resolve(result);
      else reject(new Error(`${command} ${args.join(" ")} failed\n${result.stdout}${result.stderr}`));
    });
  });
}

const checks = {
  async archive(directory) {
    const cwd = new URL(`packages/${directory}/`, root);
    const manifest = JSON.parse(await readFile(new URL("package.json", cwd), "utf8"));
    const { stdout } = await run("npm", ["pack", "--dry-run", "--json"], {
      cwd,
      env: {
        ...process.env,
        npm_config_cache:
          process.env.npm_config_cache ?? path.join(tmpdir(), "cofob-design-system-npm-cache"),
      },
    });

    // Lifecycle scripts such as `svelte-package` can write progress messages to
    // stdout before npm emits its JSON result. Parse the final JSON document.
    const pack = parsePackResult(stdout, manifest.name);
    assertPackageContents(manifest, pack);
    return `${manifest.name}: ${pack.entryCount} files, ${pack.size} bytes packed — archive accepted\n`;
  },
  async publint(directory) {
    return (await run("npx", ["--no-install", "publint", `packages/${directory}`])).stdout;
  },
  async exports(directory) {
    const args = ["--no-install", "attw", "--pack", `packages/${directory}`, "--profile", "esm-only"];
    return (await run("npx", [...args, ...attwArguments[directory]])).stdout;
  },
};

const requestedChecks = process.argv.slice(2);
for (const name of requestedChecks) {
  if (!Object.hasOwn(checks, name)) throw new Error(`Unknown check: ${name}`);
}
const selectedChecks = requestedChecks.length > 0 ? requestedChecks : Object.keys(checks);

async function runCheck(directory, name) {
  try {
    process.stdout.write(await checks[name](directory));
  } catch (error) {
    console.error(`${directory}: ${name} check failed\n${error.message}`);
    process.exitCode = 1;
  }
}

// Packing runs the `prepack` script, which rewrites the `dist` directory that the other checks read.
// The checks of a package with this script stay sequential. All other checks run at the same time.
const queue = [];
for (const directory of packageDirectories) {
  const { scripts } = JSON.parse(await readFile(new URL(`packages/${directory}/package.json`, root), "utf8"));
  const tasks = selectedChecks.map((name) => () => runCheck(directory, name));
  if (scripts?.prepack) {
    queue.push(async () => {
      for (const task of tasks) await task();
    });
  } else {
    queue.push(...tasks);
  }
}
async function runQueuedTasks() {
  for (let task = queue.shift(); task; task = queue.shift()) await task();
}
await Promise.all(Array.from({ length: availableParallelism() }, runQueuedTasks));
