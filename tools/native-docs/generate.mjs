// Writes docs.json, the texts of the showroom app, into the gallery of each native package.
//
//   node tools/native-docs/generate.mjs [--check]
//
// --check   write nothing, and fail if a text has a problem
//
// The format is in format.ts. The data is the same as for the pages of the showroom and its llms files.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { readComponents, readTokens } from "../../apps/showroom/integrations/llms/data.mjs";
import { examplesOf, readNative, textsOf } from "../../apps/showroom/integrations/llms/native.mjs";
import { SITE_URL } from "../../apps/showroom/integrations/llms/pages.mjs";
import { codeColors, readColors } from "../../apps/showroom/src/native/colors.ts";
import { pageOf, platforms } from "../../apps/showroom/src/native/platforms.ts";
import { cloneCommand } from "../../apps/showroom/src/native/setup.ts";
import { camel, metrics, pascal, snake } from "../native-tokens/emit/names.mjs";
import { loadTokens } from "../native-tokens/model.mjs";

const root = new URL("../../", import.meta.url);
const source = (path) => `https://github.com/cofob/design-system/blob/main/${path}`;

/** The file of each package, and the names of the tokens in it. */
const targets = {
  swift: { path: "packages/design-system-apple/Gallery/Pages/docs.json", tokenName: camel },
  kotlin: { path: "packages/design-system-android/gallery/src/main/assets/docs.json", tokenName: camel },
  csharp: { path: "packages/design-system-windows/gallery/Assets/docs.json", tokenName: pascal },
  rust: { path: "packages/design-system-gpui/gallery/docs.json", tokenName: snake, bytes: true },
};

/** Divides a text at its code. `links` has the component of a name in the package. */
function spans(text, links = new Map()) {
  return text
    .split(/(`[^`]+`)/)
    .filter(Boolean)
    .map((part) => {
      if (!part.startsWith("`")) return { text: part };
      const name = part.slice(1, -1);
      const component = links.get(name);
      return { text: name, code: true, ...(component && { component }) };
    });
}

/** Reads headings, paragraphs, and lists with at most two levels. */
function blocks(markdown, links) {
  const result = [];
  for (const line of markdown.split("\n").filter(Boolean)) {
    const [, indent, item] = line.match(/^( *)- (.*)$/) ?? [];
    if (item === undefined) {
      const heading = line.startsWith("## ");
      result.push({
        kind: heading ? "heading" : "paragraph",
        content: spans(heading ? line.slice(3) : line, links),
      });
      continue;
    }
    if (result.at(-1)?.kind !== "list") result.push({ kind: "list", items: [] });
    let { items } = result.at(-1);
    if (indent) items = items.at(-1).items ??= [];
    items.push({ content: spans(item, links) });
  }
  return result;
}

async function coded({ language, code }, { bytes }) {
  const position = (index) => (bytes ? Buffer.byteLength(code.slice(0, index)) : index);
  const parts = await readColors(code, language);
  return {
    language: language === "xml" ? "xaml" : language,
    text: code,
    colors: parts.flatMap(({ start, end, color }) => [
      position(start),
      position(end),
      codeColors.indexOf(color),
    ]),
  };
}

const codeBlock = async (code, target) => ({ kind: "code", code: await coded(code, target) });

async function installation({ setup }, target) {
  const { title, requirements, install, theme, options, directory } = setup;
  return [
    { kind: "paragraph", content: spans(`Needs ${requirements}`) },
    {
      kind: "paragraph",
      content: spans(
        "The package is not published yet. Clone the repository next to your project and use the package from the folder.",
      ),
    },
    await codeBlock({ language: "bash", code: cloneCommand }, target),
    await codeBlock(install, target),
    await codeBlock(theme, target),
    { kind: "paragraph", content: spans(options) },
    {
      kind: "paragraph",
      content: [{ text: `README for ${title}`, url: source(`${directory}/README.md`) }],
    },
  ];
}

async function readFoundations() {
  const [tokens, { colors }, extra] = await Promise.all([
    loadTokens(),
    readTokens(),
    readFile(new URL("tools/native-tokens/native.json", root), "utf8").then(JSON.parse),
  ]);
  const uses = new Map([
    ...colors.map(({ name, use }) => [name.replace("--cf-color-", ""), use]),
    ...Object.entries(extra.colors).map(([name, { use }]) => [name, use]),
  ]);
  const names = Object.keys(tokens.themes.light);
  const { fonts, numbers } = metrics(tokens.density.comfortable);
  const sizes = [...fonts, ...numbers].map(([name]) => name);
  const starting = (list, ...prefixes) =>
    list.filter((name) => prefixes.some((prefix) => name.startsWith(prefix)));
  const code = starting(names, "syntax-");
  const terminal = starting(names, "terminal-");
  return {
    uses,
    colors: [
      ["Color", names.filter((name) => !code.includes(name) && !terminal.includes(name))],
      ["Code colors", code],
      ["Terminal colors", terminal],
    ],
    sizes: [
      ["Spacing", starting(sizes, "space-")],
      ["Font sizes", starting(sizes, "font-")],
      ["Line heights", starting(sizes, "line-height-")],
      ["Radii", starting(sizes, "radius-")],
      ["Controls and rows", starting(sizes, "control-", "row-")],
      ["Icons", starting(sizes, "icon-")],
    ],
  };
}

function foundationsOf({ uses, colors, sizes }, { tokenName }) {
  // A text names other tokens, such as "Text on accent-solid".
  const useOf = (name) =>
    uses
      .get(name)
      ?.replaceAll(/\b[a-z]+(?:-[a-z]+)+\b/g, (word) => (uses.has(word) ? tokenName(word) : word));
  const groups = (list) =>
    list.map(([title, names]) => ({
      title,
      tokens: names.map((name) => {
        const use = useOf(name);
        return { name: tokenName(name), ...(use && { use }) };
      }),
    }));
  return { colors: groups(colors), sizes: groups(sizes) };
}

function stateOf(platform, { states }, component, links) {
  const { state, api, system, note, reason } = states[component];
  // The page of a component needs no link to itself.
  const others = new Map([...links].filter(([, name]) => name !== component));
  return {
    platform,
    state,
    ...((api || system) && { names: [api, ...(system?.split(", ") ?? [])].filter(Boolean) }),
    ...(note && { note: spans(note, others) }),
    ...(reason && { reason: spans(reason, others) }),
  };
}

async function componentOf(tab, component, links, target) {
  const { name, slug } = component;
  const { description, use, instead } = textsOf(component);
  const states = Object.entries(platforms)
    .filter(([, platform]) => tab.platforms.includes(platform))
    .map(([id, platform]) => stateOf(id, platform, name, links));
  const page = tab.pages.get(name);
  const api = tab.api.get(name);
  return {
    name,
    slug,
    description: spans(description),
    ...(use && { use: spans(use) }),
    ...(instead.length > 0 && {
      instead: instead.map(([other, text]) => ({ component: other, content: spans(text) })),
    }),
    states,
    ...(page && { page: pageOf(tab.id, name), source: source(page.path) }),
    examples: await Promise.all(
      examplesOf(tab, component).map(async ({ title, code }) => ({
        title,
        code: await Promise.all(code.map((part) => coded(part, target))),
      })),
    ),
    ...(api && { api: await coded({ language: tab.id, code: api }, target) }),
  };
}

async function docsOf(tab, groups, foundations) {
  const target = targets[tab.id];
  const links = new Map();
  for (const { states } of tab.platforms)
    for (const [component, { state, api }] of Object.entries(states))
      // Several components can be parts of one, such as CfTable. It is the page of Table.
      if (state === "done" && api && (!links.has(api) || api.replace(/^Cf/i, "") === component))
        links.set(api, component);
  return {
    version: 1,
    title: "cofob design system",
    description: spans(`Components for ${tab.setup.title}.`),
    site: SITE_URL,
    installation: await installation(tab, target),
    rules: blocks(tab.rules, links),
    accessibility: blocks(tab.accessibility, links),
    foundations: foundationsOf(foundations, target),
    examples: tab.apps.map(({ path, ...app }) => ({ ...app, url: source(path).replace("/blob/", "/tree/") })),
    groups: await Promise.all(
      groups.map(async ({ category, components }) => ({
        title: category,
        components: await Promise.all(
          components.map((component) => componentOf(tab, component, links, target)),
        ),
      })),
    ),
  };
}

/** What a page of the app would show wrong. */
function problemsOf(tab, { groups }) {
  return groups
    .flatMap(({ components }) => components)
    .flatMap(({ name, description, use, examples }) => {
      const titles = examples.map(({ title }) => title);
      const twice = titles.filter((title, index) => titles.indexOf(title) !== index);
      return [
        description.length === 0 && "no description",
        !use && "no text in component-usage.json",
        ...twice.map((title) => `two examples with the title "${title}"`),
      ]
        .filter(Boolean)
        .map((problem) => `${tab.label}: ${name}: ${problem}`);
    });
}

const check = process.argv.includes("--check");
const [groups, native, foundations] = await Promise.all([readComponents(), readNative(), readFoundations()]);
for (const tab of native) {
  const docs = await docsOf(tab, groups, foundations);
  const problems = problemsOf(tab, docs);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  }
  if (check) continue;
  const url = new URL(targets[tab.id].path, root);
  const text = JSON.stringify(docs);
  await mkdir(new URL(".", url), { recursive: true });
  await writeFile(url, text);
  console.log(`${targets[tab.id].path}: ${Math.round(Buffer.byteLength(text) / 1024)} KB`);
}
