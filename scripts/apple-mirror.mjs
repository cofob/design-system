// Writes the content of the mirror repository of the Apple package into a folder.
//
//   node scripts/apple-mirror.mjs <folder>
//
// SwiftPM reads a package only from the root of a repository, and its version is a tag. The folder is empty or a clone
// of the mirror. This script replaces the files in it. It makes no commit, no tag, and no push.
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, "packages/design-system-apple");
const [folder, ...rest] = process.argv.slice(2);
if (!folder || rest.length > 0) throw new Error("Give exactly one folder.");
const target = path.resolve(folder);
if (!path.relative(root, target).startsWith("..")) throw new Error("The folder is in this repository.");

await mkdir(target, { recursive: true });
const old = (await readdir(target)).filter((name) => name !== ".git");
if (old.length > 0) {
  const manifest = await readFile(path.join(target, "Package.swift"), "utf8").catch(() => "");
  if (!manifest.includes('name: "design-system-apple"')) throw new Error(`${target} is not a mirror.`);
}
for (const name of old) await rm(path.join(target, name), { recursive: true });

// Only files that are in Git.
const files = execFileSync("git", ["ls-files", "-z", "Sources", "LICENSES", "CHANGELOG.md"], {
  cwd: source,
  encoding: "utf8",
});
for (const file of files.split("\0").filter(Boolean))
  await cp(path.join(source, file), path.join(target, file));
await cp(path.join(root, "LICENSE"), path.join(target, "LICENSE"));

/** The text without the part from `start` to `end`. */
function cut(text, start, end) {
  const from = text.indexOf(start);
  const to = end ? text.indexOf(end, from) : text.length;
  if (from < 0 || to < 0) throw new Error(`"${start}" is not found.`);
  return text.slice(0, from) + text.slice(to);
}

// The gallery and the tests with their pictures stay here, because every user of the package would download them.
const manifest = cut(
  await readFile(path.join(source, "Package.swift"), "utf8"),
  "    // The pages of the gallery",
  "  ],\n  swiftLanguageModes",
);
if (/Gallery|Tests/.test(manifest)) throw new Error("Package.swift still has the gallery or the tests.");
await writeFile(path.join(target, "Package.swift"), manifest);
const readme = cut(await readFile(path.join(source, "README.md"), "utf8"), "## Development");
await writeFile(
  path.join(target, "README.md"),
  `${readme}The source is in https://github.com/cofob/design-system. Changes in this repository are overwritten.\n`,
);

const { version } = JSON.parse(await readFile(path.join(source, "package.json"), "utf8"));
console.log(`${target}: the content for the tag ${version}`);
