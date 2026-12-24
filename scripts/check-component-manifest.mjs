import { readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile("apps/showroom/src/data/components.json", "utf8"));
const names = manifest.flatMap((group) => group.components.map((component) => component.name));
const duplicate = names.find((name, index) => names.indexOf(name) !== index);
if (duplicate) throw new Error(`Duplicate showroom component: ${duplicate}`);

// Match whole names: "Radio" must not match "RadioGroup".
const mentions = (source, name) => new RegExp(`\\b${name}\\b`, "u").test(source);

const documentationSources = await Promise.all(
  ["apps/showroom/src/data/component-contracts.ts"].map(async (sourcePath) => ({
    sourcePath,
    source: await readFile(sourcePath, "utf8"),
  })),
);

for (const { sourcePath, source } of documentationSources) {
  for (const name of names) {
    if (!mentions(source, name)) throw new Error(`${name} is missing from ${sourcePath}`);
  }
}

// Components with a package of their own.
const packageComponents = {
  AsciinemaPlayer: "design-system-asciinema-player",
  Markdown: "design-system-markdown",
  RichTextEditor: "design-system-editor",
};
const coreAdapterComponents = names.filter((name) => !(name in packageComponents));

for (const sourcePaths of [
  [
    "packages/design-system-react/src/index.ts",
    "packages/design-system-react/src/static.tsx",
    "packages/design-system-react/src/client.tsx",
  ],
  ["packages/design-system-svelte/src/lib/index.ts"],
]) {
  const source = (await Promise.all(sourcePaths.map((sourcePath) => readFile(sourcePath, "utf8")))).join(
    "\n",
  );
  for (const name of coreAdapterComponents) {
    if (!mentions(source, name)) throw new Error(`${name} is not exported by ${sourcePaths[0]}`);
  }
}

for (const [name, directory] of Object.entries(packageComponents)) {
  for (const entrypoint of ["react/index.tsx", "svelte/index.ts"]) {
    const sourcePath = `packages/${directory}/src/${entrypoint}`;
    if (!mentions(await readFile(sourcePath, "utf8"), name)) {
      throw new Error(`${name} is not exported by ${sourcePath}`);
    }
  }
}

console.log(`${names.length} public components are documented and exported by their adapters.`);
