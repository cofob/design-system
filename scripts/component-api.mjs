// Builds the component API data that the showroom documents: React and Svelte props from the adapter
// sources, and class names and data attributes from the shared stylesheets.
//
//   node scripts/component-api.mjs           update apps/showroom/src/data/component-api.json
//   node scripts/component-api.mjs --check   fail when the file is out of date
import { readdir, readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";
import prettier from "prettier";

import { documentedProps } from "../apps/showroom/src/data/component-contracts.ts";
import { readComponentProps } from "./component-props.mjs";

const outputPath = "apps/showroom/src/data/component-api.json";
const stylesheets = [
  "packages/design-system-css/src/styles/base.css",
  "packages/design-system-css/src/styles/components.css",
  "packages/design-system-asciinema-player/src/styles.css",
  "packages/design-system-markdown/src/styles.css",
  "packages/design-system-editor/src/styles.css",
];
const structuralProps = new Set(["class", "className", "key", "ref", "style", "onChange"]);
// The native `title` attribute is a tooltip, not the heading that a `title` prop documents.
const unrelatedNativeProps = new Set(["title"]);

const kebab = (name) => name.replaceAll(/([a-z0-9])([A-Z])/gu, "$1-$2").toLowerCase();
const rootClasses = {
  TextField: ["cf-input", "cf-character-counter"],
  Textarea: ["cf-textarea", "cf-character-counter"],
  DropdownMenu: ["cf-menu"],
  ToastProvider: ["cf-toast-viewport", "cf-toast"],
  ToastViewport: ["cf-toast-viewport", "cf-toast"],
  DateField: ["cf-input"],
  TimeField: ["cf-input"],
  PasswordInput: ["cf-input", "cf-password-input"],
  SearchField: ["cf-input", "cf-search-field"],
  TagsInput: ["cf-tags-input", "cf-chips"],
  Combobox: ["cf-combobox", "cf-chips"],
  Table: ["cf-table-container", "cf-table"],
  TabNav: ["cf-tab-nav", "cf-tabs__list", "cf-tabs__tab"],
  ColorField: ["cf-input", "cf-color-field"],
  ContextMenu: ["cf-context-menu", "cf-menu"],
  MenuBar: ["cf-menu-bar", "cf-menu"],
};

// Native attributes appear only when the component documentation names them.
function adapterProps(props, documented) {
  return [...props]
    .filter(
      ([name, prop]) =>
        !structuralProps.has(name) && (prop.own || (documented.has(name) && !unrelatedNativeProps.has(name))),
    )
    .map(([name, prop]) => ({
      name,
      type: prop.type,
      ...(prop.defaultValue === undefined || prop.defaultValue === "undefined"
        ? {}
        : { defaultValue: prop.defaultValue.replaceAll(/\s+/gu, " ") }),
      required: !prop.optional,
      ...(prop.own ? {} : { native: true }),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

// Controllers that do not have the kebab-case name of their component.
const controllerSources = {
  AnimatedEmoji: "animated-sticker",
  AnimatedStickerToggle: "animated-sticker",
  AsciinemaPlayer: "../../design-system-asciinema-player/src/index",
  CodeBlock: "copy",
  Drawer: "dialog",
  DropdownMenu: "menu",
  RichTextEditor: "../../design-system-editor/src/controller",
  TerminalCodeBlock: "copy",
  ThemeToggle: "init",
  ToastProvider: "toast",
  ToastViewport: "toast",
  TextField: "character-counter",
  Textarea: "character-counter",
  Table: "table-sort",
  TableSortHeader: "table-sort",
  TableCheckbox: "table-selection",
};

/** Lists the data-cf-* hooks that the component's vanilla controller reads. */
async function controllerHooks(name) {
  // initDesignSystem() does not start it, because a page has to ask for the microphone at the right time.
  if (name === "VoiceRecorder") return [];
  const file = controllerSources[name] ?? kebab(name);
  const directory = "packages/design-system-css/src";
  if (!controllerSources[name] && !(await readdir(directory)).includes(`${file}.ts`)) return [];
  const source = await readFile(`${directory}/${file}.ts`, "utf8");
  const hooks = new Set([...source.matchAll(/data-cf-[a-z]+(?:-[a-z]+)*/gu)].map(([hook]) => hook));
  const init = await readFile(`${directory}/init.ts`, "utf8");
  const rootHook = [kebab(name), file]
    .map((hook) => `data-cf-${hook}`)
    .find((hook) => init.includes(`[${hook}]`));
  if (rootHook) hooks.add(rootHook);
  return [...hooks]
    .filter((hook) => !hook.endsWith("-managed"))
    .filter((hook) => name !== "ThemeToggle" || hook === "data-cf-theme-toggle")
    .sort((left, right) => left.localeCompare(right));
}

/** Collects the parts and data attributes that the stylesheets define for each component class. */
async function readCssContract() {
  const contract = new Map();
  for (const file of stylesheets) {
    postcss.parse(await readFile(file, "utf8")).walkRules((rule) => {
      for (const compound of rule.selector.split(/[\s>+~,()]+/u)) {
        const className = compound.match(/\.(cf-[a-z0-9-]+(?:__[a-z0-9-]+)?)/u)?.[1];
        if (!className) continue;
        const attributes = contract.get(className) ?? new Map();
        contract.set(className, attributes);
        for (const [, name, value] of compound.matchAll(/\[(data-[a-z-]+)(?:="([^"]*)")?\]/gu)) {
          const values = attributes.get(name) ?? new Set();
          attributes.set(name, values);
          if (value !== undefined) values.add(value);
        }
      }
    });
  }
  return contract;
}

function htmlContract(name, css) {
  const roots = rootClasses[name] ?? [`cf-${kebab(name)}`];
  const elements = [];
  for (const root of roots) {
    for (const [className, attributes] of css) {
      if (className !== root && !className.startsWith(`${root}__`)) continue;
      elements.push({
        className,
        attributes: [...attributes].map(([attribute, values]) => ({
          name: attribute,
          values: [...values].sort((left, right) => left.localeCompare(right)),
        })),
      });
    }
  }
  return elements.sort((left, right) => left.className.localeCompare(right.className));
}

export async function buildComponentApi() {
  const manifest = JSON.parse(await readFile("apps/showroom/src/data/components.json", "utf8"));
  const { react, svelte } = readComponentProps();
  const css = await readCssContract();
  const api = {};
  for (const { name } of manifest.flatMap((group) => group.components)) {
    const documented = new Set((documentedProps[name] ?? []).flatMap((prop) => prop.split("/")));
    if (!react.has(name)) throw new Error(`${name} has no React component`);
    if (!svelte.has(name)) throw new Error(`${name} has no Svelte component`);
    api[name] = {
      react: adapterProps(react.get(name), documented),
      svelte: adapterProps(svelte.get(name), documented),
      html: { elements: htmlContract(name, css), hooks: await controllerHooks(name) },
    };
  }
  const options = await prettier.resolveConfig(outputPath);
  return prettier.format(JSON.stringify(api), { ...options, parser: "json" });
}

if (import.meta.main) {
  const next = await buildComponentApi();
  if (process.argv.includes("--check")) {
    const current = await readFile(outputPath, "utf8").catch(() => "");
    if (current !== next) {
      throw new Error(`${outputPath} is out of date. Run "node scripts/component-api.mjs".`);
    }
    console.log("Component API data matches the adapter sources and stylesheets.");
  } else {
    await writeFile(outputPath, next);
    console.log(`Updated ${outputPath}.`);
  }
}
