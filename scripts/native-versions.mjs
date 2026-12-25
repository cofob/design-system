// Writes the versions of the native packages from package.json into the files of their build tools.
//
//   node scripts/native-versions.mjs [--check]
//
// --check changes nothing and fails if a version is different, or if npm could publish or tag a native package.
// The Apple package has no version in its files. The tag in the mirror repository is the version.
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";

const root = new URL("../", import.meta.url);
const { values } = parseArgs({ options: { check: { type: "boolean", default: false } } });

// Each pattern has the version between two groups and matches once.
const targets = {
  windows: [
    ["src/Cofob.DesignSystem.WinUI/Cofob.DesignSystem.WinUI.csproj", /(<Version>)[^<]+(<\/Version>)/g],
    [
      "src/Cofob.DesignSystem.WinUI.Markdown/Cofob.DesignSystem.WinUI.Markdown.csproj",
      /(<Version>)[^<]+(<\/Version>)/g,
    ],
    [
      "src/Cofob.DesignSystem.WinUI.Stickers/Cofob.DesignSystem.WinUI.Stickers.csproj",
      /(<Version>)[^<]+(<\/Version>)/g,
    ],
    [
      "src/Cofob.DesignSystem.WinUI.Asciinema/Cofob.DesignSystem.WinUI.Asciinema.csproj",
      /(<Version>)[^<]+(<\/Version>)/g,
    ],
  ],
  apple: [],
  android: [["gradle.properties", /(^version=).+($)/gm]],
  gpui: [
    ["Cargo.toml", /(^name = "cofob-design-system"\nversion = ")[^"]+(")/gm],
    ["Cargo.lock", /(^name = "cofob-design-system"\nversion = ")[^"]+(")/gm],
  ],
};

const errors = [];
const { privatePackages } = JSON.parse(await readFile(new URL(".changeset/config.json", root), "utf8"));
if (privatePackages?.tag !== false) errors.push(".changeset/config.json: privatePackages.tag must be false");

for (const [platform, files] of Object.entries(targets)) {
  const directory = new URL(`packages/design-system-${platform}/`, root);
  const manifest = JSON.parse(await readFile(new URL("package.json", directory), "utf8"));
  if (manifest.private !== true) errors.push(`${manifest.name}: "private" must be true`);
  for (const [file, pattern] of files) {
    const path = new URL(file, directory);
    const text = await readFile(path, "utf8");
    const count = text.match(pattern)?.length ?? 0;
    if (count !== 1) {
      errors.push(`${manifest.name}: ${file} has ${count} places for the version`);
      continue;
    }
    const updated = text.replace(pattern, `$1${manifest.version}$2`);
    if (updated === text) continue;
    if (values.check) errors.push(`${manifest.name}: ${file} does not have the version ${manifest.version}`);
    else await writeFile(path, updated);
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(values.check ? "The native versions are up to date." : "The native versions are written.");
}
