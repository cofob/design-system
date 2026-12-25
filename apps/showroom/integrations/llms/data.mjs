import { readdir, readFile } from "node:fs/promises";
import { documentedProps, getComponentContract } from "../../src/data/component-contracts.ts";

export const repository = new URL("../../../../", import.meta.url);
const showroom = new URL("../../", import.meta.url);

const readText = (path, base = showroom) => readFile(new URL(path, base), "utf8");
const readJson = async (path, base) => JSON.parse(await readText(path, base));

export const slugOf = (name) => name.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const extensions = { html: "html", react: "tsx", svelte: "svelte" };

async function readExamples(name) {
  const list = await readJson(`src/examples/${name}/examples.json`);
  return Promise.all(
    list.map(async ({ id, title }) => {
      const code = {};
      for (const [framework, extension] of Object.entries(extensions))
        code[framework] = (await readText(`src/examples/${name}/${id}.${extension}`)).trim();
      return { id, title, code };
    }),
  );
}

/** Fails when a text names a component that does not exist, so that a renamed component is noticed. */
function checkUsage(usage, names) {
  const mentioned = Object.entries(usage).flatMap(([name, { instead = {}, native }]) => [
    name,
    ...Object.keys(instead),
    ...Object.keys(native?.instead ?? {}),
  ]);
  const unknown = [...new Set(mentioned)].filter((name) => !names.has(name));
  if (unknown.length > 0) throw new Error(`component-usage.json: no component ${unknown.join(", ")}`);
}

/** Every component of the manifest with its properties, examples, and texts. */
export async function readComponents() {
  const [manifest, usage] = await Promise.all([
    readJson("src/data/components.json"),
    readJson("src/data/component-usage.json"),
  ]);
  checkUsage(usage, new Set(manifest.flatMap(({ components }) => components.map(({ name }) => name))));
  return Promise.all(
    manifest.map(async ({ category, components }) => ({
      category,
      components: await Promise.all(
        components.map(async ({ name, description }) => ({
          name,
          slug: slugOf(name),
          description,
          use: usage[name]?.use ?? "",
          instead: Object.entries(usage[name]?.instead ?? {}),
          // Texts for the native packages, where those for the web are wrong.
          native: usage[name]?.native ?? {},
          examples: await readExamples(name),
          documented: name in documentedProps,
          ...getComponentContract(name),
        })),
      ),
    })),
  );
}

/** The packages on npm, in the order of the workspaces. */
export async function readPackages() {
  const { workspaces } = await readJson("package.json", repository);
  const manifests = await Promise.all(
    workspaces
      .filter((path) => path.startsWith("packages/"))
      .map(async (path) => ({ path, ...(await readJson(`${path}/package.json`, repository)) })),
  );
  return manifests
    .filter((manifest) => !manifest.private)
    .map(({ path, name, version, description, exports = {}, peerDependencies = {} }) => ({
      path,
      name,
      version,
      description: description.replace(/\.$/, ""),
      exports,
      peers: Object.keys(peerDependencies),
    }));
}

export const readPublicApi = async () => (await readJson("src/data/public-api.json")).packages;

/** Fails when the guide names a component or a token that does not exist. */
export async function readGuide() {
  const [guide, tokens, manifest] = await Promise.all([
    readText("src/llms/guide.md"),
    readText("packages/design-system-css/src/styles/tokens.css", repository),
    readJson("src/data/components.json"),
  ]);
  const names = new Set(manifest.flatMap(({ components }) => components.map(({ name }) => name)));
  const unknown = [
    ...[...guide.matchAll(/`([A-Z][a-z]\w*)`/g)].map(([, name]) => name).filter((name) => !names.has(name)),
    ...[...guide.matchAll(/--cf-[\w-]*\w/g)].map(([name]) => name).filter((name) => !tokens.includes(name)),
  ];
  if (unknown.length > 0) throw new Error(`guide.md: no component or token ${unknown.join(", ")}`);
  return guide.trim();
}

/** The rules for all native packages and those for one language, by the ID of its tab. */
export async function readNativeRules(tab) {
  const rules = await Promise.all(["rules", tab].map((name) => readText(`src/llms/native/${name}.md`)));
  return rules.map((text) => text.trim()).join("\n");
}

/** The text about accessibility for all native packages and that for one language. */
export async function readNativeAccessibility(tab) {
  const names = ["accessibility", `accessibility-${tab}`];
  const texts = await Promise.all(names.map((name) => readText(`src/llms/native/${name}.md`)));
  return texts.map((text) => text.trim()).join("\n\n");
}

/** The example apps that are in the repository, by the folder of the platform in examples/native. */
export async function readNativeApps(folder) {
  const apps = await readJson("src/data/native/apps.json");
  const root = new URL(`examples/native/${folder}/`, repository);
  const entries = await readdir(root).catch(() => []);
  return apps
    .filter(({ id }) => entries.includes(id))
    .map((app) => ({ ...app, path: `examples/native/${folder}/${app.id}` }));
}

/** The smallest complete page of each framework: `[title, language, code]` for each file. */
export async function readStart(version) {
  const { getThemeScript } = await import("@cofob/design-system-css");
  const file = async (name) => (await readText(`src/llms/start/${name}`)).trim();
  const html = (await file("index.html"))
    .replace('"THEME_SCRIPT";', () => getThemeScript())
    .replaceAll("/VERSION/", `/${version}/`);
  return {
    html: [["index.html", "html", html]],
    react: [
      ["src/main.tsx", "tsx", await file("main.tsx")],
      ["vite.config.ts", "ts", await file("vite-config.ts")],
    ],
    svelte: [
      ["src/routes/+layout.svelte", "svelte", await file("layout.svelte")],
      ["src/routes/+page.svelte", "svelte", await file("page.svelte")],
    ],
  };
}

/** The complete pages in src/templates, which the showroom also shows. `notes` says where the code goes. */
export async function readTemplates() {
  const { notes, templates } = await readJson("src/templates/templates.json");
  const list = await Promise.all(
    templates.map(async (template) => {
      const code = {};
      for (const [framework, extension] of Object.entries(extensions))
        code[framework] = (await readText(`src/templates/${template.id}.${extension}`)).trim();
      return { ...template, code };
    }),
  );
  return { notes, list };
}

const projectFile = /\.(?:astro|css|html|js|json|md|mjs|svelte|ts|tsx)$/;
const projectNoise =
  /(?:^|\/)(?:dist|build|node_modules|static|public|\.[^/]*)\/|^(?:README\.md|tsconfig\.json)$/;

/** The projects in examples/: the README and the source files. The check of the examples builds and tests them. */
export async function readProjects() {
  const directory = new URL("examples/", repository);
  const entries = await readdir(directory, { withFileTypes: true });
  const projects = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async ({ name }) => {
        const root = new URL(`${name}/`, directory);
        const manifest = await readJson("package.json", root).catch(() => null);
        if (!manifest) return null;
        const paths = await listFiles(root);
        const files = await Promise.all(
          paths.map(async (path) => ({ path, code: (await readText(path, root)).trim() })),
        );
        return { name, readme: (await readText("README.md", root)).trim(), files };
      }),
  );
  return projects.filter(Boolean).sort((left, right) => left.name.localeCompare(right.name));
}

async function listFiles(root, prefix = "") {
  const paths = [];
  for (const entry of await readdir(new URL(prefix, root), { withFileTypes: true })) {
    const path = `${prefix}${entry.name}`;
    if (entry.isDirectory()) {
      if (!projectNoise.test(`${path}/`)) paths.push(...(await listFiles(root, `${path}/`)));
    } else if (projectFile.test(path) && !projectNoise.test(path)) paths.push(path);
  }
  return paths.sort();
}

/** The tokens in tokens.css with the text that says what each color is for. */
export async function readTokens() {
  const [source, usage] = await Promise.all([
    readText("packages/design-system-css/src/styles/tokens.css", repository),
    readJson("src/data/token-usage.json"),
  ]);
  const declarations = (selector) => {
    const start = source.indexOf(`${selector} {`);
    if (start < 0) throw new Error(`tokens.css has no "${selector}" rule`);
    const block = source.slice(start, source.indexOf("\n  }", start));
    return new Map(
      [...block.matchAll(/(--cf-[a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [
        name,
        value.replaceAll(/\s+/g, " "),
      ]),
    );
  };
  const light = declarations('  :root[data-theme="light"]');
  const dark = declarations('  :root[data-theme="dark"]');
  const colors = [...light]
    .filter(([name]) => name.startsWith("--cf-color-"))
    .map(([name, value]) => ({ name, light: value, dark: dark.get(name) ?? value, use: usage[name] ?? "" }));
  const names = new Set(colors.map(({ name }) => name));
  const unknown = Object.keys(usage).filter((name) => !names.has(name));
  if (unknown.length > 0) throw new Error(`token-usage.json: no token ${unknown.join(", ")}`);
  const scales = [...declarations("  :root")].filter(([name]) => !/^--cf-(?:palette|terminal)-/.test(name));
  const compact = declarations('  [data-density="compact"]');
  const dense = declarations('  [data-density="dense"]');
  const density = [...declarations('  [data-density="comfortable"]')].map(([name, value]) => ({
    name,
    comfortable: value,
    compact: compact.get(name),
    dense: dense.get(name),
  }));
  return { colors, scales, density };
}
