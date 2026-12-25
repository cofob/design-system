// Checks that the showroom can read the galleries of the native packages, and that every component that is done
// has an example. Exceptions are in apps/showroom/src/data/native/examples.json.
import { readFile } from "node:fs/promises";

import { readGallery } from "../apps/showroom/integrations/llms/native.mjs";
import { findProblems, galleries } from "../apps/showroom/src/native/examples.ts";
import { componentsOf, nativeTabs, readPages } from "../apps/showroom/src/native/platforms.ts";

const data = new URL("../apps/showroom/src/data/", import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, data), "utf8"));
const groups = await readJson("components.json");
const names = new Set(groups.flatMap(({ components }) => components.map(({ name }) => name)));
const { withoutExample } = await readJson("native/examples.json");
const problems = [];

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
  const count = [...pages.values()].reduce((sum, { examples }) => sum + examples.length, 0);
  console.log(`${label}: ${count} examples of ${pages.size} components`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
