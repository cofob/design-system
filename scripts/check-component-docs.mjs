// Checks that the documented parameters match the real React and Svelte props.
import { readFile } from "node:fs/promises";

import { getComponentContract } from "../apps/showroom/src/data/component-contracts.ts";
import { buildComponentApi } from "./component-api.mjs";

const apiPath = "apps/showroom/src/data/component-api.json";
const problems = [];

const source = await buildComponentApi();
if ((await readFile(apiPath, "utf8")) !== source) {
  problems.push(`${apiPath} is out of date. Run "npm run docs:api".`);
}

const api = JSON.parse(source);
for (const [component, adapters] of Object.entries(api)) {
  const { parameters } = getComponentContract(component);
  if (parameters.length === 0) problems.push(`${component} has no parameter documentation`);

  const documented = new Set();
  for (const { name, description, adapters: rows } of parameters) {
    if (!description.trim()) problems.push(`${component}.${name} has no description`);
    for (const alternative of name.split("/")) {
      if (documented.has(alternative)) problems.push(`${component}.${alternative} is documented twice`);
      documented.add(alternative);
    }
    const isAttribute = name.endsWith(" attributes") || name.startsWith("data-");
    if (!isAttribute && !rows.React && !rows.Svelte) {
      problems.push(`${component}.${name} is documented, but no adapter has this prop`);
    }
  }
  for (const adapter of ["react", "svelte"]) {
    for (const prop of adapters[adapter]) {
      if (!documented.has(prop.name)) {
        problems.push(`${component}.${prop.name} (${adapter}, ${prop.type}) is not documented`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`${Object.keys(api).length} components have parameter documentation that matches their props.`);
}
