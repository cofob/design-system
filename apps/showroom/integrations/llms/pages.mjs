export const SITE_URL = "https://design.cofob.dev";
export const FRAMEWORKS = [
  { id: "html", title: "HTML", language: "html" },
  { id: "react", title: "React", language: "tsx", adapter: "React" },
  { id: "svelte", title: "Svelte", language: "svelte", adapter: "Svelte" },
];
export const FULL_PATH = "/llms-full.txt";
export const bundlePath = ({ id }) => `/llms-${id}.txt`;

const SUMMARY = "HTML, React, and Svelte components with one stylesheet, for cofob.dev sites.";
const INTRODUCTION =
  "For sites, blogs, documentation, and admin screens. One CSS package has all styles and a light and a dark theme. React and Svelte components render the same `cf-*` classes that you can write by hand in HTML.";
const PACKAGE_SCOPE = "@cofob/design-system-";
const NPM_SCOPE = "@cofob2/design-system-";
const SCOPE_NOTE =
  "The packages are on npm as `@cofob2/design-system-*`, and on GitHub Packages, which needs a token, as `@cofob/design-system-*`.";

/** Code for a project that installs the packages from npm. */
const npmCode = (text) => text.replaceAll(PACKAGE_SCOPE, NPM_SCOPE);
const code = (value) => `\`${value}\``;
export const join = (...blocks) => blocks.flat(Infinity).filter(Boolean).join("\n\n");
const plural = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;

export function fence(language, text) {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map(([run]) => run.length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${language}\n${text}\n${ticks}`;
}

export const componentUrl = ({ slug }) => `${SITE_URL}/llms/components/${slug}.md`;

/** Moves each heading down, but not the comments in code blocks. */
export function nest(markdown, levels) {
  let open = "";
  return markdown
    .split("\n")
    .map((line) => {
      const ticks = line.match(/^`{3,}/)?.[0];
      if (open) {
        if (line === open) open = "";
      } else if (ticks) open = ticks;
      else if (/^#+ /.test(line)) return `${"#".repeat(levels)}${line}`;
      return line;
    })
    .join("\n");
}

// Components

export function usageText({ description, use, instead }, link) {
  const others = instead.map(([name, reason]) => `${link(name)} for ${reason}`);
  return [description, use, others.length > 0 && `**Instead:** ${others.join("; ")}.`]
    .filter(Boolean)
    .join("\n\n");
}

/** Defaults that name another property or an empty value say nothing to the reader. */
function usefulDefault({ defaultValue }, names) {
  if (defaultValue === undefined || /^(?:\[\]|\{\})$/.test(defaultValue)) return "";
  const first = defaultValue.match(/^[A-Za-z]\w*/)?.[0];
  return names.has(first) || /^default[A-Z]/.test(defaultValue) ? "" : ` Default: ${code(defaultValue)}.`;
}

const elementNames = { anchor: "a", image: "img", list: "ol" };

function attributesLine({ name, description }) {
  const word = name.replace(/ attributes$/, "");
  const known = description.match(/^(?:Native attributes for|Attributes of) the (.+) element\.$/)?.[1];
  if (!known) return `- Other attributes: ${description}`;
  if (known !== "root") return `- Other attributes go to the ${code(`<${known.split(" ").at(-1)}>`)}.`;
  if (["surface", "container", "element", "separator"].includes(word))
    return "- Other attributes go to the root element.";
  return `- Other attributes go to the ${code(`<${elementNames[word] ?? word}>`)}.`;
}

function propertyLines({ name: component, parameters }, { id, adapter }, types) {
  const bindable = id === "svelte" ? types.bindable(component) : new Set();
  const names = new Set(
    parameters.flatMap(({ adapters }) => (adapters[adapter] ?? []).map(({ name }) => name)),
  );
  return parameters.flatMap((parameter) => {
    if (parameter.name.endsWith(" attributes")) return [attributesLine(parameter)];
    const props = parameter.adapters[adapter];
    if (!props) return [];
    const groups = new Map();
    for (const prop of props) groups.set(prop.type, [...(groups.get(prop.type) ?? []), prop]);
    const typed = [...groups].map(
      ([type, group]) => `${group.map((prop) => code(prop.name)).join(", ")}: ${code(type)}`,
    );
    const binds = props.filter((prop) => bindable.has(prop.name)).map((prop) => code(`bind:${prop.name}`));
    const notes = [
      props.some((prop) => prop.required) && "required",
      binds.length > 0 && `supports ${binds.join(" and ")}`,
    ].filter(Boolean);
    const defaults = props.map((prop) => usefulDefault(prop, names)).join("");
    const description = props.some(({ type }) => type.includes("TriggerControls"))
      ? "The whole button that opens it. The snippet gets the values in `TriggerControls`."
      : parameter.description;
    return [
      `- ${typed.join(", ")}${notes.length > 0 ? ` (${notes.join(", ")})` : ""}. ${description}${defaults}`,
    ];
  });
}

function htmlReference({ html }) {
  const plain = html.elements.filter(({ attributes }) => attributes.length === 0);
  const styled = html.elements.filter(({ attributes }) => attributes.length > 0);
  const lines = styled.map(
    ({ className, attributes }) =>
      `- ${code(className)}: ${attributes
        .map(({ name, values }) => code(values.length > 0 ? `${name}="${values.join(" | ")}"` : name))
        .join(", ")}`,
  );
  if (plain.length > 0) lines.push(`- ${plain.map(({ className }) => code(className)).join(", ")}`);
  return join(
    html.hooks.length > 0 && `\`initDesignSystem()\` connects ${html.hooks.map(code).join(", ")}.`,
    lines.length > 0 && ["### Classes and their attributes", lines.join("\n")],
  );
}

/** The import statements that the first example needs for the component. */
function importLines({ name, examples }, { id }) {
  const source = examples[0]?.code[id] ?? "";
  const from = source.match(new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from "([^"]+)"`))?.[1];
  const styles = [...source.matchAll(/^\s*import "[^"]+\.css";$/gm)].map(([line]) => line.trim());
  return from ? [`import { ${name} } from "${from}";`, ...styles] : [];
}

/** With `others`, a type that is the same in one of these frameworks is only named. */
function frameworkReference(component, framework, types, others = []) {
  if (framework.id === "html") return htmlReference(component);
  const props = propertyLines(component, framework, types);
  const declarationsOf = ({ id, adapter }) =>
    types.ofProps(
      component.name,
      id,
      component.parameters.flatMap(({ adapters }) => (adapters[adapter] ?? []).map(({ type }) => type)),
    );
  const known = new Set(others.flatMap(declarationsOf));
  const all = declarationsOf(framework);
  const declarations = all.filter((declaration) => !known.has(declaration));
  const same = all
    .filter((declaration) => known.has(declaration))
    .map((declaration) => code(declaration.match(/^(?:interface|type) (\w+)/)[1]));
  return join(
    props.length > 0 && ["### Properties", props.join("\n")],
    all.length > 0 && "### Types",
    declarations.length > 0 && fence("ts", declarations.join("\n\n")),
    same.length > 0 && `As in ${others.map(({ title }) => title).join(" and ")}: ${same.join(", ")}.`,
  );
}

const exampleBlocks = (examples, { id, language }) =>
  examples.flatMap((example) => [`### ${example.title}`, fence(language, example.code[id])]);

/** `native` is the line with the links to the native code. */
export function renderComponentPage(component, all, types, native) {
  const link = (name) => `[${name}](${componentUrl(all.get(name))})`;
  const imports = FRAMEWORKS.flatMap((framework) => importLines(component, framework));
  return `${join(
    `# ${component.name}`,
    usageText(component, link),
    imports.length > 0 && [
      "## Import",
      fence("ts", imports.join("\n")),
      `From npm, write ${code(NPM_SCOPE)} in place of ${code(PACKAGE_SCOPE)}. Import the [stylesheet](${SITE_URL}/llms/installation.md) one time in the app.`,
    ],
    FRAMEWORKS.flatMap((framework) => [
      `## ${framework.title}`,
      exampleBlocks(component.examples, framework),
      frameworkReference(
        component,
        framework,
        types,
        FRAMEWORKS.slice(0, FRAMEWORKS.indexOf(framework)).filter(({ adapter }) => adapter),
      ),
    ]),
    native,
    `Source: ${SITE_URL}/components/${component.slug}/`,
  )}\n`;
}

// Generated comparisons of React and Svelte

const flat = (categories) => categories.flatMap(({ components }) => components);

/** Groups the components in which a property has another name in Svelte than in React. */
function renamedProperties(categories) {
  const pairs = new Map();
  for (const { name, parameters } of flat(categories)) {
    for (const { adapters } of parameters) {
      const [react, svelte] = [adapters.React ?? [], adapters.Svelte ?? []].map((props) =>
        props.map((prop) => prop.name),
      );
      const [from] = react.filter((prop) => !svelte.includes(prop));
      const [to] = svelte.filter((prop) => !react.includes(prop));
      if (!from || !to) continue;
      const key = `${code(from)} in React, ${code(to)} in Svelte`;
      pairs.set(key, [...(pairs.get(key) ?? []), name]);
    }
  }
  return [...pairs].map(([pair, names]) => `- ${pair}: ${names.join(", ")}`);
}

/** Groups the components by the property that holds their state and the callback that reports a change. */
function stateProperties(categories) {
  const groups = new Map();
  for (const { name, parameters } of flat(categories)) {
    const props = new Set(
      parameters.flatMap(({ adapters }) => (adapters.React ?? []).map((prop) => prop.name)),
    );
    for (const prop of props) {
      const initial = `default${prop[0].toUpperCase()}${prop.slice(1)}`;
      if (!props.has(initial)) continue;
      const callback = [...props].find((item) => {
        const subject = item.match(/^on([A-Z]\w*)Change$/)?.[1];
        return subject && prop.startsWith(`${subject[0].toLowerCase()}${subject.slice(1)}`);
      });
      const key = `${code(prop)} or ${code(initial)}, ${callback ? code(callback) : "native `onChange` event"}`;
      groups.set(key, [...(groups.get(key) ?? []), name]);
    }
  }
  return [...groups].map(([key, names]) => `- ${key}: ${names.join(", ")}`);
}

export function renderComparison(categories) {
  return join(
    "### State",
    "With `value` the parent holds the state and must handle the callback. With `defaultValue` the component keeps it. In Svelte, `bind:value` does both.",
    stateProperties(categories).join("\n"),
    "### Different property names",
    renamedProperties(categories).join("\n"),
  );
}

// Guide

const installs = {
  html: () => [],
  react: ["react"],
  svelte: ["svelte"],
};

function installCommand({ id }, packages) {
  const css = packages.find(({ name }) => name.endsWith("-css"));
  const adapter = packages.find(({ name }) => name.endsWith(`-${id}`));
  const known = new Set(installs[id]);
  const peers = (adapter?.peers ?? []).filter((peer) => !known.has(peer) && peer !== "react-dom");
  return `npm install ${[adapter?.name, css.name, ...peers].filter(Boolean).map(npmCode).join(" ")}`;
}

const startNotes = {
  html: "Save it as a file and open it. The files come from a CDN, so it needs no build. With a bundler, install the package, import `index.css`, and remove the import map.",
  react:
    'With Vite. The `index.html` has a `<div id="root">`. If a server renders the page, put `<ThemeScript />` in `<head>` and leave out the plugin.',
  svelte: "With SvelteKit.",
};

function renderStart(framework, { start, packages }) {
  return join(
    `### ${framework.title}`,
    startNotes[framework.id],
    framework.id !== "html" && fence("sh", installCommand(framework, packages)),
    start[framework.id].flatMap(([file, language, text]) => [
      `${code(file)}:`,
      fence(language, npmCode(text)),
    ]),
  );
}

function packageLines(packages) {
  return packages.map(({ name, description }) => `- ${code(npmCode(name))}: ${description}.`);
}

const usageLine = ({ description, use }) => [description, use].filter(Boolean).join(" ");

/** Bold titles instead of headings: in llms.txt, a heading starts a list of links. */
const withoutHeadings = (markdown) => {
  let open = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^`{3,}/.test(line)) open = !open;
      return open ? line : line.replace(/^#+ (.+)$/, "**$1**");
    })
    .join("\n");
};

const componentLines = (components) =>
  components
    .map((component) => `- [${component.name}](${componentUrl(component)}): ${usageLine(component)}`)
    .join("\n");

export const renderComponentList = (categories) =>
  `${join(
    "# Components",
    categories.map(({ category, components }) => join(`## ${category}`, componentLines(components))),
    `Source: ${SITE_URL}/components/`,
  )}\n`;

export function renderIndex(site) {
  const { packages, guide, categories, guides, templates, projects, bundles, native } = site;
  const size = ({ id }) => `${Math.round(bundles.get(id).length / 1024)} KB`;
  const link = (title, path, text) => `- [${title}](${SITE_URL}${path}): ${text}`;
  return `${join(
    "# cofob Design System",
    `> ${SUMMARY}`,
    `Windows, macOS, iOS, iPadOS, Android, and gpui have packages of their own. For a native app, read only the file of its language: ${native
      .map((tab) => `[${tab.label} for ${tab.setup.title}](${SITE_URL}${bundlePath(tab)})`)
      .join(", ")}.`,
    INTRODUCTION,
    withoutHeadings(
      join(
        "## Packages",
        packageLines(packages).join("\n"),
        `${SCOPE_NOTE} The code in this file and in the files for one framework uses the npm names. The component pages use the GitHub names.`,
        "## Start with a complete page",
        FRAMEWORKS.map((framework) => renderStart(framework, site)),
        guide,
        renderComparison(categories),
      ),
    ),
    "## One file for each framework",
    [
      ...FRAMEWORKS.map((framework) =>
        link(
          framework.title,
          bundlePath(framework),
          `Start page, rules, templates, tokens, and every component with its first example, only with ${framework.title} code (${size(framework)}).`,
        ),
      ),
      ...native.map((tab) =>
        link(
          `${tab.label} for ${tab.setup.title}`,
          bundlePath(tab),
          `Setup, rules, and every component with its first example (${size(tab)}).`,
        ),
      ),
    ].join("\n"),
    "## Templates and projects",
    [
      ...templates.list.map((template) =>
        link(template.title, `/llms/templates/${template.id}.md`, template.description),
      ),
      ...projects.map(({ name, summary }) => link(name, `/llms/projects/${name}.md`, summary)),
    ].join("\n"),
    "## Guides",
    guides
      .filter(({ optional }) => !optional)
      .map(({ label, file, description }) => link(label, `/${file}`, description))
      .join("\n"),
    categories.map(({ category, components }) => join(`## ${category}`, componentLines(components))),
    "## Optional",
    [
      ...guides
        .filter(({ optional }) => optional)
        .map(({ label, file, description }) => link(label, `/${file}`, description)),
      link("Full documentation", FULL_PATH, "Every page in one file, with the code of all frameworks."),
    ].join("\n"),
  )}\n`;
}

// Templates and projects

const templateUrl = ({ id }) => `${SITE_URL}/llms/templates/${id}.md`;

export const renderTemplateList = (templates) =>
  `${join(
    "# Templates",
    templates
      .map((template) => `- [${template.title}](${templateUrl(template)}): ${template.description}`)
      .join("\n"),
    `Source: ${SITE_URL}/templates/`,
  )}\n`;

export function renderTemplatePage({ id, title, description, code: sources }, notes) {
  return `${join(
    `# ${title}`,
    `${description} The code is a complete page. The setup is on the [start page](${SITE_URL}/llms.txt).`,
    FRAMEWORKS.flatMap((framework) => [
      `## ${framework.title}`,
      notes[framework.id],
      fence(framework.language, npmCode(sources[framework.id])),
    ]),
    `Source: ${SITE_URL}/templates/${id}/`,
  )}\n`;
}

const languageOf = (path) => {
  const extension = path.split(".").at(-1);
  return extension === "mjs" ? "js" : extension;
};

export const projectSummary = (readme) =>
  readme.split("\n").find((line) => line && !line.startsWith("#")) ?? "";

export function renderProjectPage({ name, readme, files }) {
  const repository = "https://github.com/cofob/design-system";
  const text = readme.replaceAll(
    /\]\((?!https?:|#)([^)]+)\)/g,
    `](${repository}/blob/main/examples/${name}/$1)`,
  );
  return `${join(
    text,
    "## Source files",
    files.flatMap(({ path, code: source }) => [`### ${code(path)}`, fence(languageOf(path), source)]),
    `Source: ${repository}/tree/main/examples/${name}`,
  )}\n`;
}

// Tokens

const scaleTitles = [
  ["Font", /^--cf-(?:font-|letter-spacing)/],
  ["Shadow", /^--cf-shadow-/],
  ["Motion", /^--cf-(?:duration|ease)-/],
  ["Layout", /^--cf-content-/],
  ["Layer", /^--cf-z-/],
];

export function renderTokens({ colors, scales, density }) {
  const rest = scales.filter(([name]) => !scaleTitles.some(([, pattern]) => pattern.test(name)));
  const groups = [
    ...scaleTitles.map(([title, pattern]) => [title, scales.filter(([name]) => pattern.test(name))]),
    ["Other", rest],
  ];
  return join(
    "# Foundations",
    "Use a token in your own CSS: `padding: var(--cf-space-4)`. The color tokens change with the theme. The native packages have other names for them, see their files.",
    "## Color",
    [
      "| Token | Light | Dark | Use |",
      "| --- | --- | --- | --- |",
      ...colors.map(({ name, light, dark, use }) => `| ${code(name)} | ${light} | ${dark} | ${use} |`),
    ].join("\n"),
    "## Density",
    '`data-density` on any element, or the `density` property of a component, sets the density of the element and its content. `<html data-density="compact">` sets it for the page. The default is `comfortable`.',
    [
      "| Token | Comfortable | Compact | Dense |",
      "| --- | --- | --- | --- |",
      ...density.map(
        ({ name, comfortable, compact, dense }) =>
          `| ${code(name)} | ${comfortable} | ${compact} | ${dense} |`,
      ),
    ].join("\n"),
    groups
      .filter(([, tokens]) => tokens.length > 0)
      .map(([title, tokens]) =>
        join(`## ${title}`, tokens.map(([name, value]) => `- ${code(name)}: ${value}`).join("\n")),
      ),
  );
}

// API

export function renderApi(publicApi, categories, types) {
  const props = new Set(flat(categories).map(({ name }) => `${name}Props`));
  return join(
    "# API",
    `Entrypoints, functions, and types of each package. Properties of components are on the component pages. ${SCOPE_NOTE}`,
    publicApi.map(({ name, label, description, entrypoints, groups }) =>
      join(
        `## ${label}`,
        description,
        entrypoints
          .map(({ specifier, summary }) => `- ${code(`${name}${specifier.slice(1)}`)}: ${summary}`)
          .join("\n"),
        groups.map((group) => {
          const items = group.items.filter((item) => !props.has(item.name));
          const isType = ({ kind }) => kind === "interface" || kind === "type";
          const typeItems = items.filter(isType);
          const found = types.ofPackage(
            name,
            typeItems.map((item) => item.name),
          );
          const declarations = typeItems.map(
            (item) => found.get(item.name) ?? `// ${item.name}: ${item.summary}`,
          );
          const values = items
            .filter((item) => !isType(item))
            .map(({ signature, summary }) => `- ${code(signature)}: ${summary}`);
          if (items.length === 0) return "";
          return join(
            `### ${group.title}`,
            group.description,
            values.join("\n"),
            declarations.length > 0 && fence("ts", declarations.join("\n\n")),
          );
        }),
      ),
    ),
  );
}

// Files with the whole documentation

const replacedByTemplate = {
  html: "the content of `<body>`",
  react: "`App`",
  svelte: "`AppShell` and its content in `+layout.svelte`, or only the page if the template has no header,",
};

export function renderBundle(framework, site) {
  const { packages, guide, categories, templates, tokens, api, types } = site;
  const components = new Map(flat(categories).map((component) => [component.name, component]));
  return npmCode(
    `${join(
      `# cofob Design System for ${framework.title}`,
      `> ${SUMMARY}`,
      INTRODUCTION,
      "Contents: start page, rules, templates, each component with its first example, tokens" +
        `${framework.id === "html" ? ", controllers" : ""}. Other frameworks and guides: ${SITE_URL}/llms.txt`,
      "## Start",
      nest(renderStart(framework, site), 0).replace(/^### .+\n\n/, ""),
      guide,
      framework.adapter && nest(renderComparison(categories), 0),
      "## Templates",
      `Each template is a complete page with its own \`<main>\`. It replaces ${replacedByTemplate[framework.id]} of the start page.`,
      templates.list.flatMap((template) => [
        `### ${template.title}`,
        template.description,
        fence(framework.language, template.code[framework.id]),
      ]),
      "## Components",
      categories.map(({ components: list }) =>
        list.map((component) => {
          const [first, ...others] = component.examples;
          return join(
            `### ${component.name}`,
            usageText(component, (name) => (components.has(name) ? name : code(name))),
            nest(join(exampleBlocks([first], framework), frameworkReference(component, framework, types)), 1),
            others.length > 0 &&
              `More examples (${others.map(({ title }) => title).join(", ")}): ${componentUrl(component)}`,
          );
        }),
      ),
      nest(renderTokens(tokens), 1).replace("## Foundations", "## Tokens"),
      framework.id === "html" && nest(renderApi(api.slice(0, 1), categories, types), 1),
      `Packages: ${packages.map(({ name }) => code(name)).join(", ")}. ${plural(components.size, "component")}.`,
    )}\n`,
  );
}
