import { readdir, readFile } from "node:fs/promises";
import { galleries } from "../../src/native/examples.ts";
import { nativeTabs, readPages, readState, sortExamples } from "../../src/native/platforms.ts";
import { cloneCommand, nativeSetup } from "../../src/native/setup.ts";
import { bundlePath, fence, join, nest, SITE_URL, usageText } from "./pages.mjs";

const repository = new URL("../../../../", import.meta.url);

/** The files of a gallery by their path in the repository. */
export async function readGallery(tab) {
  const { directory, extensions } = galleries[tab];
  const names = await readdir(new URL(directory, repository), { recursive: true });
  const files = await Promise.all(
    names
      .filter((name) => extensions.some((extension) => name.endsWith(extension)))
      .sort()
      .map(async (name) => {
        const path = `${directory}/${name.replaceAll("\\", "/")}`;
        return [path, await readFile(new URL(path, repository), "utf8")];
      }),
  );
  return new Map(files);
}

/** The tabs of the native packages with their gallery pages. */
export const readNative = () =>
  Promise.all(
    nativeTabs.map(async (tab) => ({
      ...tab,
      setup: nativeSetup.find((setup) => setup.tab === tab.id),
      pages: readPages(tab.id, await readGallery(tab.id)),
    })),
  );

const pagePath = (tab, { slug }) => `/llms/native/${tab.id}/${slug}.md`;
const isDone = (tab, { name }) => tab.platforms.some(({ states }) => states[name].state === "done");

function examplesOf({ pages }, { name, examples }) {
  const titles = examples.map(({ title }) => title);
  return sortExamples(pages.get(name)?.examples ?? [], titles);
}

const exampleBlocks = (examples) =>
  examples.map(({ title, code }) => [
    `## ${title}`,
    code.map((part) => fence(part.language === "xml" ? "xaml" : part.language, part.code)),
  ]);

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
          component.description,
          stateText(tab, component),
          exampleBlocks(examplesOf(tab, component)),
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

export function renderNativeBundle(tab, components) {
  const { title, requirements, install, theme, options } = tab.setup;
  const done = components.filter((component) => isDone(tab, component));
  const names = new Set(done.map(({ name }) => name));
  const missing = components
    .filter((component) => !isDone(tab, component))
    .map((component) => `- ${component.name}. ${stateText(tab, component).join(" ")}`);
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
    "## Components",
    done.map((component) => {
      const [first, ...others] = examplesOf(tab, component);
      return [
        `### ${component.name}`,
        usageText(component, (name) => (names.has(name) ? name : `\`${name}\``)),
        stateText(tab, component),
        first && nest(join(exampleBlocks([first])), 2),
        others.length > 0 &&
          `More examples (${others.map((example) => example.title).join(", ")}): ${SITE_URL}${pagePath(tab, component)}`,
      ];
    }),
    missing.length > 0 && ["## Not in the package", missing.join("\n")],
  )}\n`;
}
