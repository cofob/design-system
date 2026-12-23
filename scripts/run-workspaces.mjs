// Runs one npm script in many workspaces at the same time.
//
//   node scripts/run-workspaces.mjs <script> [--ordered] [--dependencies-of <workspace>]
//
// --ordered             start a workspace only after the workspaces it depends on are complete
// --dependencies-of     run only the workspaces that this workspace depends on
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { parseArgs } from "node:util";

const root = new URL("../", import.meta.url);
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { ordered: { type: "boolean", default: false }, "dependencies-of": { type: "string" } },
});
const [script] = positionals;
if (!script || positionals.length > 1) throw new Error("Give exactly one npm script name.");

const readManifest = async (path) => JSON.parse(await readFile(new URL(path, root), "utf8"));
const { workspaces } = await readManifest("package.json");
const manifests = new Map();
for (const workspace of workspaces) {
  const manifest = await readManifest(`${workspace}/package.json`);
  manifests.set(manifest.name, manifest);
}

function workspaceDependencies(name) {
  const { dependencies, devDependencies } = manifests.get(name);
  return Object.keys({ ...dependencies, ...devDependencies }).filter((dependency) =>
    manifests.has(dependency),
  );
}

function collectDependencies(name, collected = new Set()) {
  for (const dependency of workspaceDependencies(name)) {
    if (collected.has(dependency)) continue;
    collected.add(dependency);
    collectDependencies(dependency, collected);
  }
  return collected;
}

const target = values["dependencies-of"];
if (target && !manifests.has(target)) throw new Error(`Unknown workspace: ${target}`);
const selected = target ? [...collectDependencies(target)] : [...manifests.keys()];
const pending = new Set(selected.filter((name) => manifests.get(name).scripts?.[script]));
if (pending.size === 0) throw new Error(`No selected workspace has the script "${script}".`);

const unfinished = new Set(pending);
const running = new Set();
const failed = [];

function runWorkspace(name) {
  const startedAt = performance.now();
  return new Promise((resolve) => {
    const child = spawn("npm", ["run", script, "--workspace", name], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const output = [];
    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("error", (error) => output.push(Buffer.from(`${error.stack}\n`)));
    child.on("close", (code) => {
      const seconds = ((performance.now() - startedAt) / 1000).toFixed(1);
      // Print the output of each workspace as one block, so that parallel logs do not mix.
      process.stdout.write(Buffer.concat(output));
      console.log(`${code === 0 ? "✓" : "✗"} ${name} ${script} (${seconds}s)\n`);
      if (code !== 0) failed.push(name);
      resolve();
    });
  });
}

const isReady = (name) =>
  !values.ordered || ![...collectDependencies(name)].some((dependency) => unfinished.has(dependency));

while (pending.size > 0 || running.size > 0) {
  if (failed.length === 0) {
    for (const name of [...pending]) {
      if (running.size >= availableParallelism()) break;
      if (!isReady(name)) continue;
      pending.delete(name);
      const task = runWorkspace(name).then(() => {
        unfinished.delete(name);
        running.delete(task);
      });
      running.add(task);
    }
  }
  if (running.size === 0) break;
  await Promise.race(running);
}

if (failed.length > 0) {
  console.error(`"${script}" failed in: ${failed.join(", ")}`);
  process.exitCode = 1;
} else if (pending.size > 0) {
  console.error(`Circular workspace dependencies: ${[...pending].join(", ")}`);
  process.exitCode = 1;
}
