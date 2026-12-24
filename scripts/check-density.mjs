/**
 * Checks the `density` parameter. Requires built packages, as check-examples.mjs.
 *
 * - React and Svelte have it on every component, except the ones in `withoutDensity`.
 * - It sets `data-density` on the root element. The check adds `density="dense"` to an example of the component
 *   and renders it on the server.
 */
import { readdir, readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createExampleServer } from "./example-server.mjs";

/** These components have no size of their own: they render nothing, a value, or a part of a line of text. */
const withoutDensity = new Set([
  "AnimatedEmoji",
  "AnimatedSticker",
  "BlueLine",
  "FormatBytes",
  "FormatNumber",
  "Highlight",
  "InlineEmoji",
  "RelativeTime",
  "ResponsiveImage",
  "ThemeProvider",
  "ThemeScript",
  "ToastProvider",
  "VisuallyHidden",
]);
/** Classes of the root element, if it is not the kebab-case name of the component. */
const rootClasses = {
  DateField: "cf-field",
  DropdownMenu: "cf-dropdown-menu-root",
  NumberField: "cf-number-field",
  PasswordInput: "cf-field",
  Popover: "cf-popover-root",
  SearchField: "cf-field",
  Select: "cf-field",
  Table: "cf-table-container",
  Textarea: "cf-field",
  TextField: "cf-field",
  TimeField: "cf-field",
  Tooltip: "cf-tooltip-root",
};

const showroom = new URL("../apps/showroom/", import.meta.url);
const api = JSON.parse(await readFile(new URL("src/data/component-api.json", showroom), "utf8"));
const failures = [];
const opening = (name) => new RegExp(`<${name}(?=[\\s/>])`);

const server = await createExampleServer([
  {
    name: "add-density",
    enforce: "pre",
    transform(code, id) {
      const [, name] = /\/src\/examples\/(\w+)\/[^/]+\.(?:tsx|svelte)$/.exec(id) ?? [];
      if (!name) return undefined;
      const dense = code.replace(opening(name), `<${name} density="dense"`);
      // The example shows the recorder after a press.
      return name === "VoiceRecorder" ? dense.replace(/(useState|\$state)\(false\)/u, "$1(true)") : dense;
    },
  },
]);

try {
  const { render: renderSvelte } = await server.ssrLoadModule("svelte/server");
  const render = {
    tsx: (module) => renderToString(createElement(Object.values(module)[0])),
    svelte: async (module) => (await renderSvelte(module.default)).body,
  };
  for (const [name, adapters] of Object.entries(api)) {
    for (const [adapter, extension] of [
      ["react", "tsx"],
      ["svelte", "svelte"],
    ]) {
      const prop = adapters[adapter].find((candidate) => candidate.name === "density");
      if (withoutDensity.has(name)) {
        if (prop) failures.push(`${name} (${adapter}) has density, but is in the list of exceptions`);
        continue;
      }
      if (prop?.type !== '"comfortable" | "compact" | "dense"') {
        failures.push(`${name} (${adapter}) has no density parameter of the type Density`);
        continue;
      }
      if (prop.defaultValue) failures.push(`${name} (${adapter}): density must have no default value`);

      const directory = new URL(`src/examples/${name}/`, showroom);
      let file;
      for (const candidate of (await readdir(directory)).filter((entry) => entry.endsWith(`.${extension}`))) {
        const source = await readFile(new URL(candidate, directory), "utf8");
        const [first] = opening(name).exec(source) ? [candidate] : [];
        if (first && (!file || candidate.startsWith("basic."))) file = first;
      }
      const html = await render[extension](await server.ssrLoadModule(`/src/examples/${name}/${file}`));
      const tags = [...html.matchAll(/<[a-z][^>]*\sdata-density="dense"[^>]*>/g)].map(([tag]) => tag);
      const root = rootClasses[name] ?? `cf-${name.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;
      const classes = /\sclass="([^"]*)"/.exec(tags[0] ?? "")?.[1].split(/\s+/) ?? [];
      if (tags.length !== 1 || !classes.includes(root)) {
        failures.push(
          `${name}/${file}: expected data-density once, on .${root}; found ${tags.join(" ") || "none"}`,
        );
      }
    }
  }
} finally {
  await server.close();
}

if (failures.length > 0) {
  console.error(`Density check failed:\n- ${failures.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log(
    `${Object.keys(api).length - withoutDensity.size} components set data-density on their root element.`,
  );
}
