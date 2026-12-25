// Checks that the showroom can read the native packages: every component that is done has an example and the
// declaration of its API, and the texts for the native packages have no words for the web and no unknown names.
// Exceptions for the examples are in apps/showroom/src/data/native/examples.json. Texts for the native packages are in
// the key "native" of apps/showroom/src/data/component-usage.json.
import { readFile } from "node:fs/promises";

import { readComponents } from "../apps/showroom/integrations/llms/data.mjs";
import {
  readFiles,
  readGallery,
  readNative,
  renderNativeBundle,
  renderNativePages,
} from "../apps/showroom/integrations/llms/native.mjs";
import { libraries } from "../apps/showroom/src/native/api.ts";
import { findProblems, galleries } from "../apps/showroom/src/native/examples.ts";
import { componentsOf, nativeTabs, readPages } from "../apps/showroom/src/native/platforms.ts";

const data = new URL("../apps/showroom/src/data/", import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, data), "utf8"));
const groups = await readJson("components.json");
const names = new Set(groups.flatMap(({ components }) => components.map(({ name }) => name)));
const { withoutExample } = await readJson("native/examples.json");
const problems = [];

const components = (await readComponents()).flatMap(({ components }) => components);
const native = await readNative();
const webWords =
  /ThemeScript|\bbrowsers?\b|\b(?:tbody|thead)\b|\baria-|\bCSS\b|\bReact\b|\bSvelte\b|useMediaQuery|--cf-/gi;
const withoutCode = (markdown) =>
  markdown.replaceAll(/^(`{3,}).*\n[\s\S]*?^\1$/gm, "").replaceAll(/`[^`\n]*`/g, "");

for (const { id, label, platforms } of nativeTabs) {
  const files = await readGallery(id);
  for (const { path, line, text } of findProblems(id, files)) problems.push(`${path}:${line}: ${text}`);
  for (const [page, { path }] of galleries[id].read(files))
    for (const name of componentsOf(id, page))
      if (!names.has(name)) problems.push(`${path}: the page "${page}" belongs to no component`);

  const pages = readPages(id, files);
  for (const { title, states } of platforms)
    for (const [component, { state }] of Object.entries(states)) {
      const excepted = component in (withoutExample[title] ?? {});
      const found = (pages.get(component)?.examples.length ?? 0) > 0;
      if (state === "done" && !found && !excepted)
        problems.push(`${title}: ${component} is done, but the gallery has no example for it`);
      if (excepted && found)
        problems.push(`${title}: ${component} has an example. Remove it from examples.json.`);
    }
  const tab = native.find((candidate) => candidate.id === id);
  for (const { title, states } of platforms)
    for (const [component, { state, api }] of Object.entries(states))
      if (state === "done" && api && !tab.api.get(component).includes(api.replace(/Property$/, "")))
        problems.push(`${title}: ${component} is done, but the package has no public declaration ${api}`);

  const [bundle] = renderNativeBundle(tab, components).split("\n## Not in the package\n");
  for (const [path, text] of [[`llms-${id}.txt`, bundle], ...renderNativePages([tab], components)])
    for (const word of new Set(withoutCode(text).match(webWords)))
      problems.push(`${path}: "${word}" is a word for the web`);

  const readme = new URL(`../${tab.setup.directory}/README.md`, import.meta.url);
  const code = [
    ...files.values(),
    ...(await readFiles(libraries[id])).values(),
    await readFile(readme, "utf8"),
  ].join("\n");
  const known = new Set(code.match(/\w+/g));
  for (const [, span] of `${tab.rules}\n${tab.accessibility}`.matchAll(/`([^`\n]+)`/g))
    for (const word of span.match(/[A-Za-z]\w{3,}/g) ?? [])
      if (!known.has(word)) problems.push(`src/llms/native: \`${word}\` is not in the ${label} package`);

  const count = [...pages.values()].reduce((sum, { examples }) => sum + examples.length, 0);
  console.log(`${label}: ${count} examples of ${pages.size} components`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
