// Writes the design tokens and the fonts for the native packages.
//
//   node tools/native-tokens/generate.mjs [--check]
//
// --check   change nothing, and fail if a file is out of date
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { emitAndroid } from "./emit/android.mjs";
import { emitApple } from "./emit/apple.mjs";
import { emitGpui } from "./emit/gpui.mjs";
import { emitWindows } from "./emit/windows.mjs";
import { loadTokens } from "./model.mjs";

const root = new URL("../../", import.meta.url);
const check = process.argv.includes("--check");
const tokens = await loadTokens();
const outdated = [];

// fonts.py makes the source files.
const weights = ["Regular", "Medium", "SemiBold", "Bold"];
const staticFonts = (directory) =>
  Object.fromEntries(
    weights.map((weight) => [`${directory}/Manrope-${weight}.ttf`, `Manrope-${weight}.ttf`]),
  );
const fonts = {
  "packages/design-system-android/core/src/main/res/font/manrope.ttf": "Manrope-Variable.ttf",
  ...staticFonts("packages/design-system-apple/Sources/CofobDesign/Resources/Fonts"),
  ...staticFonts("packages/design-system-gpui/fonts"),
  // gpui does not slant a font.
  "packages/design-system-gpui/fonts/Manrope-Italic.ttf": "Manrope-Italic.ttf",
  "packages/design-system-gpui/fonts/Manrope-BoldItalic.ttf": "Manrope-BoldItalic.ttf",
  // XAML takes the weights 500 and 600 only from a variable font.
  "packages/design-system-windows/src/Cofob.DesignSystem.WinUI/Assets/Fonts/Manrope-Variable.ttf":
    "Manrope-Variable.ttf",
};
const license = await readFile(new URL("packages/design-system-css/LICENSES/OFL-1.1.txt", root));

const files = new Map();
for (const emit of [emitApple, emitAndroid, emitGpui, emitWindows]) {
  for (const [path, content] of Object.entries(emit(tokens))) files.set(path, Buffer.from(content));
}
for (const [path, source] of Object.entries(fonts)) {
  files.set(path, await readFile(new URL(`tools/native-tokens/fonts/${source}`, root)));
}
for (const name of ["android", "apple", "gpui", "windows"]) {
  files.set(`packages/design-system-${name}/LICENSES/OFL-1.1.txt`, license);
}

for (const [path, content] of files) {
  const url = new URL(path, root);
  if ((await readFile(url).catch(() => null))?.equals(content)) continue;
  outdated.push(path);
  if (check) continue;
  await mkdir(new URL(".", url), { recursive: true });
  await writeFile(url, content);
}

if (check && outdated.length > 0) {
  console.error(`Out of date. Run "npm run tokens:native".\n${outdated.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(check ? "The native tokens are up to date." : `Files written: ${outdated.length}.`);
}
