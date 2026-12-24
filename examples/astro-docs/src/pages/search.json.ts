import type { MarkdownInstance } from "astro";
import { options } from "../data/options";
import { releases } from "../data/releases";
import { operations } from "../data/schema";
import { href, pages } from "../data/site";

export interface SearchEntry {
  href: string;
  /** Title of the page. */
  page: string;
  heading: string;
  text: string;
}

const markdown = import.meta.glob<MarkdownInstance<object>>("./**/*.md", { eager: true });

/** Removes the Markdown syntax. The result is only for the search. */
const plainText = (source: string) =>
  source
    .replaceAll(/^(:{2,}.*|```.*|\|[ |-]+\|)$/gm, "")
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replaceAll(/:kbd\[([^\]]+)\]/g, "$1")
    .replaceAll(/[`*|]|^#+ /gm, "")
    .replaceAll(/\s+/g, " ")
    .trim();

/** One entry for each level 2 heading. The headings have the same order as in the file. */
function markdownEntries([file, page]: [string, MarkdownInstance<object>]): SearchEntry[] {
  const path = file.slice(1).replace(/(index)?\.md$/, (_, index) => (index ? "" : "/"));
  const title = pages.find((item) => item.path === path)?.title ?? "";
  const [, ...sections] = page.rawContent().split(/^## /m);
  const headings = page.getHeadings().filter(({ depth }) => depth === 2);
  return sections.map((section, index) => ({
    href: `${href(path)}#${headings[index].slug}`,
    page: title,
    heading: headings[index].text,
    text: plainText(section.slice(section.indexOf("\n"))),
  }));
}

const entries: SearchEntry[] = [
  ...Object.entries(markdown).flatMap(markdownEntries),
  ...options.map(({ name, description }) => ({
    href: `${href("/reference/configuration/")}#options`,
    page: "Configuration",
    heading: name,
    text: description,
  })),
  ...operations.map(({ id, method, path, summary, description }) => ({
    href: `${href("/reference/http-api/")}#${id}`,
    page: "HTTP API",
    heading: summary,
    text: `${method} ${path} ${description}`,
  })),
  ...releases.map(({ version, changes }) => ({
    href: `${href("/help/changelog/")}#version-${version.replace(".", "-")}`,
    page: "Changelog",
    heading: `Version ${version}`,
    text: changes.map(({ text }) => text).join(" "),
  })),
];

export const GET = () => Response.json(entries);
