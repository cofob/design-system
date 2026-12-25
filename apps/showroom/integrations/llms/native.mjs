import { readdir, readFile } from "node:fs/promises";
import { libraries } from "../../src/native/api.ts";
import { galleries } from "../../src/native/examples.ts";
import { nativeTabs, readApis, readPages, readState, sortExamples } from "../../src/native/platforms.ts";
import { cloneCommand, nativeSetup, platformFolder } from "../../src/native/setup.ts";
import { readNativeAccessibility, readNativeApps, readNativeRules } from "./data.mjs";
import { bundlePath, fence, join, nest, SITE_URL, usageText } from "./pages.mjs";

const repository = new URL("../../../../", import.meta.url);

/** The files of a folder by their path in the repository. */
export async function readFiles({ directory, extensions, ignored }) {
  const names = await readdir(new URL(directory, repository), { recursive: true });
  const files = await Promise.all(
    names
      .filter((name) => extensions.some((extension) => name.endsWith(extension)))
      .map((name) => `${directory}/${name.replaceAll("\\", "/")}`)
      .filter((path) => !ignored?.test(path))
      .sort()
      .map(async (path) => [path, await readFile(new URL(path, repository), "utf8")]),
  );
  return new Map(files);
}

export const readGallery = (tab) => readFiles(galleries[tab]);

/** The public declarations of the components of a package. */
export const readNativeApi = async (tab, pages) => readApis(tab, await readFiles(libraries[tab]), pages);

/** The tabs of the native packages with their gallery pages, their API, and their rules. */
export const readNative = () =>
  Promise.all(
    nativeTabs.map(async (tab) => {
      const pages = readPages(tab.id, await readGallery(tab.id));
      const setup = nativeSetup.find((setup) => setup.tab === tab.id);
      return {
        ...tab,
        setup,
        rules: await readNativeRules(tab.id),
        accessibility: await readNativeAccessibility(tab.id),
        apps: await readNativeApps(platformFolder(setup)),
        pages,
        api: await readNativeApi(tab.id, pages),
      };
    }),
  );

const sourceUrl = (path) => `https://github.com/cofob/design-system/tree/main/${path}`;
const pagePath = (tab, { slug }) => `/llms/native/${tab.id}/${slug}.md`;
const isDone = (tab, { name }) => tab.platforms.some(({ states }) => states[name].state === "done");

export function examplesOf({ pages }, { name, examples }) {
  const titles = examples.map(({ title }) => title);
  return sortExamples(pages.get(name)?.examples ?? [], titles);
}

const exampleBlocks = (examples) =>
  examples.map(({ title, code }) => [
    `## ${title}`,
    code.map((part) => fence(part.language === "xml" ? "xaml" : part.language, part.code)),
  ]);

/** The texts of a component for the native packages. */
export function textsOf({ description, use, instead, native }) {
  return {
    description: native.description ?? description,
    use: native.use ?? use,
    instead: native.instead ? Object.entries(native.instead) : instead,
  };
}

const stateText = (tab, { name }) => readState(name, tab.id);

/** One page for each component that is done, by its path. */
export const renderNativePages = (native, components) =>
  native.flatMap((tab) =>
    components
      .filter((component) => isDone(tab, component))
      .map((component) => [
        pagePath(tab, component).slice(1),
        `${join(
          `# ${component.name} in ${tab.label}`,
          textsOf(component).description,
          stateText(tab, component),
          exampleBlocks(examplesOf(tab, component)),
          tab.api.get(component.name) && ["## API", fence(tab.id, tab.api.get(component.name))],
          `Setup and other components: ${SITE_URL}${bundlePath(tab)}`,
        )}\n`,
      ]),
  );

/** The line of a component page with the links to its native pages. */
export function nativeLinks(native, component) {
  const links = native
    .filter((tab) => isDone(tab, component))
    .map((tab) => `[${tab.label}](${SITE_URL}${pagePath(tab, component)})`);
  return links.length > 0 && `Native code: ${links.join(", ")}.`;
}

/** The link to the page of the component, with what it has more than the bundle. */
function moreLine(tab, component, examples) {
  const titles = examples.length > 0 && `more examples (${examples.map(({ title }) => title).join(", ")})`;
  const parts = [tab.api.get(component.name) && "API", titles].filter(Boolean).join(" and ");
  return parts && `${parts[0].toUpperCase()}${parts.slice(1)}: ${SITE_URL}${pagePath(tab, component)}`;
}

export function renderNativeBundle(tab, components) {
  const { title, requirements, install, theme, options } = tab.setup;
  const done = components.filter((component) => isDone(tab, component));
  const names = new Set(done.map(({ name }) => name));
  const missing = components
    .filter((component) => !isDone(tab, component))
    .map((component) => `- ${component.name}. ${stateText(tab, component).join(" ")}`);
  const apps = tab.apps.map(
    ({ title, description, path }) => `- [${title}](${sourceUrl(path)}): ${description}`,
  );
  return `${join(
    `# cofob Design System for ${title}`,
    `The code is ${tab.label}. The components have the names and the use of the web components. Web frameworks and guides: ${SITE_URL}/llms.txt`,
    "## Start",
    `Needs ${requirements}`,
    `The package is not published yet. Clone the repository next to your project (\`${cloneCommand}\`) and use the package from the folder:`,
    fence(install.language, install.code),
    "Theme:",
    fence(theme.language, theme.code),
    options,
    apps.length > 0 && ["## Example apps", apps.join("\n")],
    "## Rules",
    tab.rules,
    "## Accessibility",
    nest(tab.accessibility, 1),
    "## Components",
    done.map((component) => {
      const [first, ...others] = examplesOf(tab, component);
      return [
        `### ${component.name}`,
        usageText(textsOf(component), (name) => (names.has(name) ? name : `\`${name}\``)),
        stateText(tab, component),
        first && nest(join(exampleBlocks([first])), 2),
        moreLine(tab, component, others),
      ];
    }),
    missing.length > 0 && ["## Not in the package", missing.join("\n")],
  )}\n`;
}
