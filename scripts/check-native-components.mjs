// Checks the state of the components in the native packages.
//
//   node scripts/check-native-components.mjs [--release]
//
// --release   fail if a component is still planned
import { readdir, readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const manifest = JSON.parse(await read("apps/showroom/src/data/components.json"));
const names = manifest.flatMap((group) => group.components.map((component) => component.name));

const platforms = {
  windows: { directory: "packages/design-system-windows/src", extensions: [".cs", ".xaml"], both: true },
  macos: { directory: "packages/design-system-apple/Sources", extensions: [".swift"], both: true },
  ios: { directory: "packages/design-system-apple/Sources", extensions: [".swift"], both: true },
  android: { directory: "packages/design-system-android", extensions: [".kt"], both: true },
  gpui: { directory: "packages/design-system-gpui/src", extensions: [".rs"], both: false },
};
const ignored = /(^|\/)(gallery|tests?|build|bin|obj|target)\//u;
const problems = [];

async function sources({ directory, extensions }) {
  const entries = await readdir(new URL(directory, root), { recursive: true }).catch(() => []);
  const paths = entries.filter(
    (path) => extensions.some((extension) => path.endsWith(extension)) && !ignored.test(path),
  );
  return (await Promise.all(paths.map((path) => read(`${directory}/${path}`)))).join("\n");
}

for (const [platform, options] of Object.entries(platforms)) {
  const components = JSON.parse(await read(`apps/showroom/src/data/native/${platform}.json`));
  const code = await sources(options);
  const count = { done: 0, planned: 0, none: 0 };
  const report = (name, text) => problems.push(`${platform}: ${name} ${text}`);

  for (const name of names) if (!(name in components)) report(name, "is missing");
  for (const [name, { state, reason, api, system, styles }] of Object.entries(components)) {
    if (!names.includes(name)) report(name, "is not in components.json");
    if (!(state in count)) report(name, `has the unknown state "${state}"`);
    count[state] += 1;
    if (state === "none" && !reason) report(name, "needs a reason");
    if (state === "planned" && process.argv.includes("--release")) report(name, "is not done");
    if (state !== "done") continue;
    // api: a name in the package. system: a part of the platform that the theme covers.
    if (!api && !system) report(name, "needs api or system");
    if (api && !new RegExp(`\\b${api}\\b`, "u").test(code))
      report(name, `names ${api}, which is not in the package`);
    const known = options.both ? ["cofob", "system"] : ["cofob"];
    if (!styles?.length || styles.some((style) => !known.includes(style))) report(name, "needs valid styles");
  }
  console.log(`${platform}: ${count.done} done, ${count.planned} planned, ${count.none} not applicable`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
