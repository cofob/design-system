import { mkdir, readFile, writeFile } from "node:fs/promises";
import TurndownService from "turndown";
import turndownPluginGfm from "turndown-plugin-gfm";
import {
  readComponents,
  readGuide,
  readPackages,
  readProjects,
  readPublicApi,
  readStart,
  readTemplates,
  readTokens,
} from "./llms/data.mjs";
import { nativeLinks, readNative, renderNativeBundle, renderNativePages } from "./llms/native.mjs";
import {
  bundlePath,
  FRAMEWORKS,
  FULL_PATH,
  projectSummary,
  renderApi,
  renderBundle,
  renderComponentList,
  renderComponentPage,
  renderIndex,
  renderProjectPage,
  renderTemplateList,
  renderTemplatePage,
  renderTokens,
  SITE_URL,
} from "./llms/pages.mjs";
import { createTypeReader } from "./llms/types.mjs";

const { gfm } = turndownPluginGfm;

const INDEX_PATH = "/llms.txt";
const MARKDOWN_DIRECTORY = "llms";
/** Pages that are written by hand in Astro. The other files come from the same data as the pages. */
const HTML_GUIDES = [
  { route: "/installation/" },
  { route: "/native/" },
  { route: "/helpers/" },
  { route: "/examples/" },
  { route: "/accessibility/" },
  { route: "/stickers/", optional: true },
  { route: "/migration/", optional: true },
  { route: "/native/components/", optional: true },
];
const PAGE_LINK =
  /^\/(?:accessibility|api|components|examples|foundations|helpers|installation|migration|native|stickers|templates)\//;
const REMOVED_SELECTORS = [
  "script",
  "style",
  "noscript",
  "svg",
  "iframe",
  "video",
  "img",
  "picture",
  "source",
  "[hidden]",
  "[data-cf-copy-button]",
  "[data-cf-animated-sticker]",
  ".cf-visually-hidden",
  ".cf-sr-only",
  ".cf-code-block__toolbar",
  ".cf-terminal-code-block__toolbar",
  ".cf-terminal-code-block__prompt",
  ".astro-sticker-card-media",
  ".astro-sticker-card-actions",
  ".astro-sticker-emoji",
  ".astro-sticker-pack-toolbar",
].join(",");

function decodeHtml(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function plainText(value) {
  return decodeHtml(value.replaceAll(/<[^>]*>/g, " "))
    .replaceAll(/\s+/g, " ")
    .trim();
}

function firstElementText(html, tag) {
  const match = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? plainText(match[1]) : "";
}

function firstClassText(html, className) {
  const match = html.match(
    new RegExp(`<([a-z][a-z0-9]*)[^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*>([\\s\\S]*?)</\\1>`, "i"),
  );
  return match ? plainText(match[2]) : "";
}

function metaDescription(html) {
  const match = html.match(/<meta[^>]*\bname="description"[^>]*\bcontent="([^"]*)"/i);
  return match ? plainText(match[1]) : "";
}

function extractMain(html, route) {
  const start = html.indexOf("<main");
  const end = html.lastIndexOf("</main>");
  if (start < 0 || end < start) throw new Error(`No <main> element in ${route}`);
  return html.slice(html.indexOf(">", start) + 1, end);
}

function longestBacktickRun(value) {
  let longest = 0;
  for (const match of value.matchAll(/`+/g)) longest = Math.max(longest, match[0].length);
  return longest;
}

const projectFile = (name) => `${MARKDOWN_DIRECTORY}/projects/${name}.md`;

/** Links to a page of this site go to its Markdown version. */
function absoluteUrl(href) {
  const project = href.match(/^\/examples\/([^/#?]+)\//)?.[1];
  if (project) return `${SITE_URL}/${projectFile(project)}`;
  if (PAGE_LINK.test(href)) return markdownUrl(href.replace(/#.*$/, ""));
  return href.startsWith("/") ? `${SITE_URL}${href}` : href;
}

function createTurndown() {
  const service = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    hr: "---",
    emDelimiter: "*",
  });
  service.use(gfm);
  service.addRule("removed", {
    filter: (node) => typeof node.matches === "function" && node.matches(REMOVED_SELECTORS),
    replacement: () => "",
  });
  service.addRule("tableCell", {
    filter: ["th", "td"],
    replacement: (content, node) => {
      const value = content.replaceAll(/\s+/g, " ").replaceAll("|", "\\|").trim();
      const index = Array.prototype.indexOf.call(node.parentNode.childNodes, node);
      return `${index === 0 ? "| " : " "}${value} |`;
    },
  });
  service.addRule("badge", {
    filter: (node) => node.classList?.contains("cf-badge"),
    replacement: (content) => ` ${content.trim()} `,
  });
  service.addRule("block", {
    filter: (node) =>
      ["DIV", "SECTION", "ARTICLE", "HEADER", "ASIDE", "NAV", "FIGURE", "DETAILS", "SUMMARY"].includes(
        node.nodeName,
      ) &&
      !node.classList.contains("astro-sticker-card") &&
      !node.matches(REMOVED_SELECTORS),
    replacement: (content) => (content.trim() ? `\n\n${content.trim()}\n\n` : ""),
  });
  // Turndown gives priority to the rule that was added last.
  service.addRule("codeBlock", {
    filter: (node) => node.nodeName === "PRE",
    replacement: (_content, node) => {
      const code = (node.textContent ?? "").replace(/\n$/, "");
      const language =
        node.getAttribute("data-language") ??
        node.querySelector("[data-language]")?.getAttribute("data-language") ??
        "";
      const fence = "`".repeat(Math.max(3, longestBacktickRun(code) + 1));
      return `\n\n${fence}${language}\n${code}\n${fence}\n\n`;
    },
  });
  service.addRule("stickerCard", {
    filter: (node) => node.nodeName === "ARTICLE" && node.classList.contains("astro-sticker-card"),
    replacement: (_content, node) => {
      const name = node.querySelector("code")?.textContent?.trim() ?? "";
      const format = node.getAttribute("data-sticker-kind") ?? "";
      return name ? `\n- \`${name}\`${format ? ` (${format})` : ""}` : "";
    },
  });
  service.addRule("link", {
    filter: (node) => node.nodeName === "A",
    replacement: (content, node) => {
      const href = node.getAttribute("href") ?? "";
      if (!content.trim()) return "";
      return `[${content.trim()}](${absoluteUrl(href)})`;
    },
  });
  return service;
}

function spaceInlineMarkdown(value) {
  let inFence = false;
  return value
    .split("\n")
    .map((line) => {
      if (line.startsWith("```")) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      let output = "";
      for (const part of line.split(/(`[^`\n]+`)/)) {
        if (part.startsWith("`") && part.endsWith("`")) {
          if (/[A-Za-z0-9`]$/.test(output)) output += " ";
          output += part;
        } else {
          if (output.endsWith("`") && (/^[A-Za-z0-9]/.test(part) || part.startsWith("`"))) output += " ";
          output += part.replaceAll(/[ \t]{2,}/g, " ");
        }
      }
      return output;
    })
    .join("\n");
}

function cleanupMarkdown(value) {
  let markdown = spaceInlineMarkdown(value)
    .replaceAll(/[ \t]+$/gm, "")
    .replaceAll(/\n{3,}/g, "\n\n")
    .trim();
  for (let pass = 0; pass < 3; pass += 1) {
    // A heading before a heading of the same or a higher level has no content.
    markdown = markdown.replaceAll(/^(#{2,6}) [^\n]+\n+(?=(#{1,6}) )/gm, (match, level, next) =>
      next.length > level.length ? match : "",
    );
  }
  return markdown.replaceAll(/\n{3,}/g, "\n\n").trim();
}

export function pageMarkdown(html, route) {
  const main = extractMain(html, route);
  const markdown = cleanupMarkdown(createTurndown().turndown(main));
  return `${markdown}\n\nSource: ${SITE_URL}${route}\n`;
}

function routeToFile(route) {
  return `${MARKDOWN_DIRECTORY}/${route === "/" ? "index" : route.slice(1, -1)}.md`;
}

function markdownUrl(route) {
  return `${SITE_URL}/${routeToFile(route)}`;
}

function parsePacks(html) {
  const packs = [];
  for (const card of html.split('<article class="astro-sticker-pack-card"').slice(1)) {
    const slug = card.match(/href="\/stickers\/([^/"]+)\//)?.[1];
    const title = firstElementText(card, "h3");
    const note = firstClassText(card, "astro-sticker-pack-kicker");
    if (slug && title) packs.push({ slug, title, note });
  }
  return packs;
}

/** Collects the content of every file. `readPage` returns the HTML of a route. */
async function readSite(readPage) {
  const [packages, categories, guide, templates, projects, tokens, api, native] = await Promise.all([
    readPackages(),
    readComponents(),
    readGuide(),
    readTemplates(),
    readProjects(),
    readTokens(),
    readPublicApi(),
    readNative(),
  ]);
  const { version } = packages.find(({ name }) => name.endsWith("-css"));
  const packs = parsePacks(await readPage("/stickers/"));
  if (!packs.length) throw new Error("No sticker packs found on /stickers/.");
  const htmlGuides = await Promise.all(
    HTML_GUIDES.map(async ({ route, optional = false }) => {
      const html = await readPage(route);
      return {
        file: routeToFile(route),
        label: firstElementText(html, "h1"),
        description: metaDescription(html),
        optional,
        body: pageMarkdown(html, route),
      };
    }),
  );
  return {
    packages,
    categories,
    guide,
    templates,
    projects: projects.map((project) => ({ ...project, summary: projectSummary(project.readme) })),
    tokens,
    api,
    native,
    packs,
    types: createTypeReader(packages),
    start: await readStart(version),
    htmlGuides,
  };
}

const withSource = (markdown, route) => `${markdown}\n\nSource: ${SITE_URL}${route}\n`;

/** Returns the text of every file by its path in the site. */
export async function renderFiles(readPage) {
  const site = await readSite(readPage);
  const { categories, templates, projects, tokens, api, native, packs, types, htmlGuides } = site;
  const guides = [
    {
      file: routeToFile("/foundations/"),
      label: "Foundations",
      description: "Tokens for color, space, type, and motion: names, values, and use.",
      optional: false,
      body: withSource(renderTokens(tokens), "/foundations/"),
    },
    {
      file: routeToFile("/api/"),
      label: "API",
      description:
        "Controllers, helpers, and types of every package. Component properties are on the component pages.",
      optional: false,
      body: withSource(renderApi(api, categories, types), "/api/"),
    },
    ...htmlGuides,
  ];
  const all = new Map(categories.flatMap(({ components }) => components.map((item) => [item.name, item])));
  const bundles = new Map([
    ...FRAMEWORKS.map((framework) => [framework.id, renderBundle(framework, site)]),
    ...native.map((tab) => [tab.id, renderNativeBundle(tab, [...all.values()])]),
  ]);
  const index = renderIndex({ ...site, guides, bundles });

  const components = [...all.values()].map((component) => [
    routeToFile(`/components/${component.slug}/`),
    renderComponentPage(component, all, types, nativeLinks(native, component)),
  ]);
  const templatePages = templates.list.map((template) => [
    routeToFile(`/templates/${template.id}/`),
    renderTemplatePage(template, templates.notes),
  ]);
  const projectPages = projects.map((project) => [projectFile(project.name), renderProjectPage(project)]);
  const guidePages = guides.map(({ file, body }) => [file, body]);
  const packPages = await Promise.all(
    packs.map(async ({ slug }) => {
      const route = `/stickers/${slug}/`;
      return [routeToFile(route), pageMarkdown(await readPage(route), route)];
    }),
  );
  const full = [index, ...[...guidePages, ...templatePages, ...components].map(([, body]) => body)];

  return new Map([
    ["llms.txt", index],
    [FULL_PATH.slice(1), full.join("\n---\n\n")],
    ...[...bundles].map(([id, text]) => [bundlePath({ id }).slice(1), text]),
    [routeToFile("/"), index],
    [routeToFile("/components/"), renderComponentList(categories)],
    ...guidePages,
    [routeToFile("/templates/"), renderTemplateList(templates.list)],
    ...templatePages,
    ...projectPages,
    ...components,
    ...renderNativePages(native, [...all.values()]),
    ...packPages,
  ]);
}

function memoize(load) {
  const cache = new Map();
  return (key) => {
    if (!cache.has(key)) cache.set(key, Promise.resolve(load(key)));
    return cache.get(key);
  };
}

const isRequestPath = (pathname) =>
  pathname === INDEX_PATH || /^\/llms(?:-[a-z]+\.txt|\/[a-z0-9][a-z0-9/_-]*\.md)$/.test(pathname);

export default function llmsTxt() {
  return {
    name: "cofob-llms-txt",
    hooks: {
      "astro:server:setup": ({ server }) => {
        let files;
        server.middlewares.use(async (request, response, next) => {
          const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
          if (!isRequestPath(pathname)) {
            next();
            return;
          }
          try {
            if (!files) {
              const origin = server.resolvedUrls?.local?.[0] ?? `http://${request.headers.host}`;
              const readPage = memoize(async (route) => {
                const pageResponse = await fetch(new URL(route, origin), {
                  signal: AbortSignal.timeout(30_000),
                });
                if (!pageResponse.ok) throw new Error(`Failed to read ${route}: ${pageResponse.status}`);
                return pageResponse.text();
              });
              files = renderFiles(readPage);
              files.catch(() => (files = undefined));
            }
            const body = (await files).get(pathname.slice(1));
            if (body === undefined) {
              next();
              return;
            }
            response.statusCode = 200;
            response.setHeader(
              "Content-Type",
              `text/${pathname.endsWith(".md") ? "markdown" : "plain"}; charset=utf-8`,
            );
            response.setHeader("Cache-Control", "no-store");
            response.end(body);
          } catch (error) {
            console.error(`[llms-txt] ${error instanceof Error ? error.message : String(error)}`);
            response.statusCode = 500;
            response.setHeader("Content-Type", "text/plain; charset=utf-8");
            response.end(`${error instanceof Error ? error.message : String(error)}\n`);
          }
        });
      },
      "astro:build:done": async ({ dir, logger }) => {
        const readPage = memoize((route) =>
          readFile(new URL(route === "/" ? "index.html" : `${route.slice(1)}index.html`, dir), "utf8"),
        );
        const files = await renderFiles(readPage);
        for (const [file, body] of files) {
          const url = new URL(file, dir);
          await mkdir(new URL("./", url), { recursive: true });
          await writeFile(url, body);
        }
        logger.info(`Generated ${files.size} files for language models.`);
      },
    },
  };
}
