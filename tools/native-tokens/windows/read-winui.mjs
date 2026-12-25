// Reads the names of the theme resources from the generic.xaml of WinUI into winui.json.
// Run it when the version of Microsoft.WindowsAppSDK.WinUI changes.
//
//   node tools/native-tokens/windows/read-winui.mjs <NuGet folder> [--check]
//
// NuGet folder: the folder with the restored packages, such as ~/.nuget/packages. The version comes from
// Directory.Packages.props of the Windows package.
// The same file is public under the MIT license in microsoft/microsoft-ui-xaml. The notice is in
// packages/design-system-windows/LICENSES/MIT-microsoft-ui-xaml.txt. All 3873 values of version 2.7.2 are equal there.
//
// --check   change nothing, and fail if winui.json is out of date
import { readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const packages = await readFile(
  new URL("../../../packages/design-system-windows/Directory.Packages.props", import.meta.url),
  "utf8",
);
const wanted = /"Microsoft\.WindowsAppSDK\.WinUI" Version="([^"]+)"/u.exec(packages)[1];
const directory = resolve(process.argv[2], "microsoft.windowsappsdk.winui", wanted);
const xaml = await readFile(
  join(directory, "lib/net6.0-windows10.0.17763.0/Microsoft.WinUI/Themes/generic.xaml"),
  "utf8",
);
const nuspec = await readFile(join(directory, "microsoft.windowsappsdk.winui.nuspec"), "utf8").catch(() =>
  readFile(join(directory, "Microsoft.WindowsAppSDK.WinUI.nuspec"), "utf8"),
);
const attribute = (text, name) => new RegExp(` ${name}="([^"]*)"`, "u").exec(text)?.[1];
const reference = (value) => /^\{(?:Static|Theme)Resource (\w+)\}$/u.exec(value ?? "")?.[1];

function readTheme(key) {
  const start = xaml.indexOf(`\n        <ResourceDictionary x:Key="${key}">`);
  const text = xaml.slice(start, xaml.indexOf("\n        </ResourceDictionary>", start));
  if (start === -1) throw new Error(`${basename(directory)} has no "${key}" theme`);
  const theme = { colors: [], brushes: {}, gradients: [], aliases: {} };
  for (const [, tag, attributes] of text.matchAll(/^ {12}<([\w:]+)([^>]*)>/gmu)) {
    const name = attribute(attributes, "x:Key");
    if (tag === "Color") theme.colors.push(name);
    else if (tag === "LinearGradientBrush") theme.gradients.push(name);
    else if (tag === "StaticResource") theme.aliases[name] = attribute(attributes, "ResourceKey");
    else if (/^(media:)?SolidColorBrush$/u.test(tag)) {
      // A brush with a literal color belongs to a style of Windows 8 or is transparent.
      const color = reference(attribute(attributes, "Color"));
      if (color) theme.brushes[name] = [color, attribute(attributes, "Opacity")].filter(Boolean).join(" ");
    }
  }
  return theme;
}

const light = readTheme("Light");
const dark = readTheme("Default");
for (const list of ["colors", "gradients"]) {
  if (light[list].join() !== dark[list].join()) throw new Error(`The themes have different ${list}`);
}
const differences = (group) =>
  Object.fromEntries(Object.entries(dark[group]).filter(([name, value]) => light[group][name] !== value));
const removed = (group) => Object.keys(light[group]).filter((name) => !(name in dark[group]));
const result = {
  version: /<version>([^<]+)<\/version>/u.exec(nuspec)[1],
  ...light,
  dark: {
    brushes: differences("brushes"),
    aliases: differences("aliases"),
    without: [...removed("brushes"), ...removed("aliases")],
  },
};
const content = `${JSON.stringify(result, null, 2)}\n`;
const target = new URL("./winui.json", import.meta.url);
if (process.argv.includes("--check")) {
  if ((await readFile(target, "utf8")) !== content) {
    console.error("winui.json does not match this version of WinUI. Run the script without --check.");
    process.exitCode = 1;
  } else console.log(`winui.json matches WinUI ${result.version}.`);
} else await writeFile(target, content);
