/**
 * Checks the copyable examples in apps/showroom/src/examples.
 *
 * Requires built packages: the examples import `@cofob/*` from dist. Run `npm run build` first, or build
 * design-system-css, -react, -svelte, -asciinema-player, -markdown, and -editor.
 *
 * - Each component has a directory with examples.json, and each example in it has a .tsx, .svelte, and .html file.
 * - Every documented prop of React and Svelte is used in at least one example.
 * - IDs are unique across the examples of a component, because the page shows them together.
 * - No example contains an ellipsis as a placeholder.
 * - HTML examples use only cf-* classes that a stylesheet defines and data-cf-* hooks that a source reads.
 * - Every React and Svelte example renders on the server without an error or a warning.
 * - Every cf-* class in an HTML example is also in the output or the code of React or Svelte.
 *
 * `--print <Name>` prints the server output of one component, which helps when you write its HTML example.
 */
import { readdir, readFile } from "node:fs/promises";
import { parse as parseSvelte } from "svelte/compiler";
import ts from "typescript";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { documentedProps } from "../apps/showroom/src/data/component-contracts.ts";
import { createExampleServer } from "./example-server.mjs";

const root = new URL("../", import.meta.url);
const showroom = new URL("apps/showroom/", root);
const examplesRoot = new URL("src/examples/", showroom);
const extensions = ["tsx", "svelte", "html"];
const sourceRoots = ["css", "react", "svelte", "asciinema-player", "markdown", "editor"].map(
  (name) => new URL(`packages/design-system-${name}/src/`, root),
);

const failures = [];
const printIndex = process.argv.indexOf("--print");
const printName = printIndex === -1 ? undefined : process.argv[printIndex + 1];

async function readSources(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  return Promise.all(
    entries
      .filter((entry) => entry.isFile() && /\.(?:css|svelte|tsx?)$/.test(entry.name))
      .filter((entry) => !/\.test\.tsx?$/.test(entry.name))
      .map(async (entry) => ({
        name: entry.name,
        text: await readFile(`${entry.parentPath}/${entry.name}`, "utf8"),
      })),
  );
}

function classNames(html) {
  const names = [...html.matchAll(/\sclass="([^"]*)"/g)].flatMap((match) => match[1].split(/\s+/));
  return new Set(names.filter((name) => name.startsWith("cf-")));
}

/** Names in component code such as `data-cf-menu`, `dataset.cfCopyManaged`, or `[data-cf-menu]`. */
function readHooks(text) {
  const hooks = [...text.matchAll(/data-cf-[a-z-]*[a-z]/g)].map((match) => match[0]);
  for (const [, name] of text.matchAll(/dataset\.(cf[A-Z]\w*)/g)) {
    hooks.push(`data-${name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`);
  }
  return hooks;
}

const groups = JSON.parse(await readFile(new URL("src/data/components.json", showroom), "utf8"));
const components = groups.flatMap((group) => group.components.map((component) => component.name));
if (printName && !components.includes(printName)) throw new Error(`Unknown component: ${printName}`);

const directories = new Set(await readdir(examplesRoot));
for (const name of components) if (!directories.has(name)) failures.push(`${name}: no examples`);
for (const name of directories) if (!components.includes(name)) failures.push(`${name}: no such component`);

/** Example keys such as `Button/loading`, in the order of the page. */
const keys = [];
const files = new Set();
const expected = new Set();
for (const name of components.filter((component) => directories.has(component))) {
  const directory = new URL(`${name}/`, examplesRoot);
  for (const file of await readdir(directory)) if (file !== "examples.json") files.add(`${name}/${file}`);
  const list = JSON.parse(await readFile(new URL("examples.json", directory), "utf8"));
  for (const { id, title } of list) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !title) failures.push(`${name}: invalid entry ${id}`);
    keys.push(`${name}/${id}`);
    for (const extension of extensions) expected.add(`${name}/${id}.${extension}`);
  }
}
for (const file of expected) if (!files.has(file)) failures.push(`${file}: missing`);
for (const file of files) if (!expected.has(file)) failures.push(`${file}: not in examples.json`);

const sources = (await Promise.all(sourceRoots.map(readSources))).flat();
const stylesheets = sources.filter((source) => source.name.endsWith(".css")).map((source) => source.text);
const definedClasses = new Set(
  stylesheets.flatMap((text) => [...text.matchAll(/\.(cf-[\w-]+)/g)].map((match) => match[1])),
);
/** Classes of a state that no example starts in, such as a spinner, are only in the adapter code. */
const adapterCode = sources
  .filter((source) => /\.(?:tsx|svelte)$/.test(source.name))
  .map((source) => source.text)
  .join("\n");
const definedHooks = new Set(sources.flatMap((source) => readHooks(source.text)));

/** Collects the props that TSX code sets on a component. */
function reactProps(source, component) {
  const used = new Set();
  const visit = (node) => {
    const opening = ts.isJsxElement(node)
      ? node.openingElement
      : ts.isJsxSelfClosingElement(node)
        ? node
        : undefined;
    if (opening?.tagName.getText() === component) {
      for (const attribute of opening.attributes.properties)
        if (attribute.name) used.add(attribute.name.getText());
      if (ts.isJsxElement(node) && node.children.some((child) => child.getText().trim()))
        used.add("children");
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile("example.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return used;
}

/** Collects the props, bindings, and snippets that Svelte markup sets on a component. */
function svelteProps(source, component) {
  const used = new Set();
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (node.type === "Component" && node.name === component) {
      for (const attribute of node.attributes) if (attribute.name) used.add(attribute.name);
      for (const child of node.fragment.nodes) {
        if (child.type === "SnippetBlock") used.add(child.expression.name);
        else if (child.type !== "Comment" && !(child.type === "Text" && !child.data.trim()))
          used.add("children");
      }
    }
    for (const [key, value] of Object.entries(node)) if (key !== "parent") visit(value);
  };
  visit(parseSvelte(source, { modern: true }).fragment);
  return used;
}

const api = JSON.parse(await readFile(new URL("src/data/component-api.json", showroom), "utf8"));
/**
 * Props that need no example. `tone="danger"` is the same as `variant="danger"`; other tones have no effect.
 * The props of Pagination are deprecated.
 */
const withoutExample = { Button: ["tone"], Pagination: ["currentPage", "previousHref", "nextHref"] };
const examples = new Map();
for (const file of expected) {
  if (!files.has(file)) continue;
  const source = await readFile(new URL(file, examplesRoot), "utf8");
  examples.set(file, source);
  // "Verifying…" is a label. A standalone ellipsis or `...` that is not a spread is a placeholder.
  if (/(?<!\p{L})…|\.\.\.(?![\w$[({])/u.test(source)) failures.push(`${file}: contains a placeholder`);
}
for (const [file, source] of examples) {
  if (!file.endsWith(".html")) continue;
  for (const name of classNames(source)) {
    if (!definedClasses.has(name)) failures.push(`${file}: no stylesheet defines .${name}`);
  }
  const markup = source.replaceAll(/<script[\s\S]*?<\/script>/g, "");
  const hooks = new Set([...markup.matchAll(/data-cf-[a-z-]*[a-z]/g)].map((match) => match[0]));
  for (const hook of hooks) {
    if (!definedHooks.has(hook)) failures.push(`${file}: no source reads ${hook}`);
  }
}

for (const name of components) {
  const read = (extension) =>
    keys.filter((key) => key.startsWith(`${name}/`)).map((key) => examples.get(`${key}.${extension}`) ?? "");
  const documented = new Set((documentedProps[name] ?? []).flatMap((entry) => entry.split("/")));
  const used = {
    react: new Set(read("tsx").flatMap((source) => [...reactProps(source, name)])),
    svelte: new Set(read("svelte").flatMap((source) => [...svelteProps(source, name)])),
  };
  for (const [adapter, props] of Object.entries(used)) {
    const missing = api[name][adapter]
      .map((prop) => prop.name)
      .filter((prop) => documented.has(prop) && !props.has(prop) && !withoutExample[name]?.includes(prop));
    if (missing.length > 0) failures.push(`${name}: no ${adapter} example for ${missing.join(", ")}`);
  }
}

const server = await createExampleServer();

const messages = [];
const nativeConsole = { error: console.error, warn: console.warn };
console.error = (...values) => messages.push(values.map(String).join(" "));
console.warn = console.error;

async function renderExample(file, render) {
  messages.length = 0;
  let html = "";
  try {
    html = await render(await server.ssrLoadModule(`/src/examples/${file}`));
    if (!html.trim()) failures.push(`${file}: rendered nothing`);
  } catch (error) {
    failures.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  for (const message of messages) failures.push(`${file}: ${message}`);
  return html;
}

try {
  const { render: renderSvelte } = await server.ssrLoadModule("svelte/server");

  for (const name of components.filter((component) => !printName || component === printName)) {
    const ids = { tsx: [], svelte: [], html: [] };
    for (const key of keys.filter((candidate) => candidate.startsWith(`${name}/`))) {
      const output = {
        tsx: "",
        svelte: "",
        html: (examples.get(`${key}.html`) ?? "").replaceAll(/<script[\s\S]*?<\/script>/g, ""),
      };
      if (examples.has(`${key}.tsx`)) {
        output.tsx = await renderExample(`${key}.tsx`, (module) => {
          const [Example, ...others] = Object.values(module);
          if (typeof Example !== "function" || others.length > 0)
            throw new Error("must export one component");
          return renderToString(createElement(Example), { identifierPrefix: `${key}-` });
        });
      }
      if (examples.has(`${key}.svelte`)) {
        output.svelte = await renderExample(`${key}.svelte`, async (module) => {
          const result = await renderSvelte(module.default, { idPrefix: key });
          return `${result.head}${result.body}`.replaceAll(/<!--.*?-->/g, "");
        });
      }
      if (printName) console.log(`${key}\n\nReact:\n${output.tsx}\n\nSvelte:\n${output.svelte}\n`);
      const rendered = new Set([...classNames(output.tsx), ...classNames(output.svelte)]);
      for (const className of classNames(output.html)) {
        if (!rendered.has(className) && !adapterCode.includes(className))
          failures.push(`${key}.html: React and Svelte do not render .${className}`);
      }
      for (const [kind, html] of Object.entries(output)) {
        ids[kind].push(...[...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
      }
    }
    for (const [kind, values] of Object.entries(ids)) {
      const repeated = [...new Set(values.filter((id, index) => values.indexOf(id) !== index))];
      if (repeated.length > 0) failures.push(`${name}: repeated ${kind} IDs ${repeated.join(", ")}`);
    }
  }
} finally {
  Object.assign(console, nativeConsole);
  await server.close();
}

if (failures.length > 0) {
  console.error(`Example check failed:\n- ${failures.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log(`Validated ${keys.length} examples for ${components.length} components.`);
}
