import { resolve } from "$app/paths";
import { formatDate } from "@cofob/design-system-css";
import type { PostModel, TableOfContentsItem } from "@cofob/design-system-svelte";
import type { Component } from "svelte";

interface Frontmatter {
  title: string;
  description: string;
  published: string;
  tags: string[];
  /** Added by mdsvex.config.js. */
  headings: { id: string; label: string; level: 2 | 3 }[];
}

export type Post = PostModel & {
  slug: string;
  publishedAt: string;
  tags: readonly string[];
  contents: readonly TableOfContentsItem[];
};

const metadata = import.meta.glob<Frontmatter>("/src/posts/*.md", { eager: true, import: "metadata" });
const components = import.meta.glob<Component>("/src/posts/*.md", { import: "default" });

/** Puts level 3 headings under the level 2 heading before them. */
function nestHeadings(headings: Frontmatter["headings"]) {
  const items: (TableOfContentsItem & { children: TableOfContentsItem[] })[] = [];
  for (const { id, label, level } of headings) {
    const parent = items.at(-1);
    if (level === 3 && parent) parent.children.push({ id, label });
    else items.push({ id, label, children: [] });
  }
  return items;
}

/** All posts, the newest first. */
export const posts: Post[] = Object.entries(metadata)
  .map(([path, { title, description, published, tags, headings }]) => {
    const slug = path.slice("/src/posts/".length, -".md".length);
    return {
      slug,
      href: `${resolve("/blog/")}${slug}/`,
      title,
      description,
      publishedAt: published,
      published: formatDate(published, { dateStyle: "long" }),
      tags,
      contents: nestHeadings(headings),
    };
  })
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export const tags = [...new Set(posts.flatMap((post) => post.tags))].sort((a, b) => a.localeCompare(b));

export const tagHref = (tag: string) => `${resolve("/blog/")}?tag=${encodeURIComponent(tag)}`;

export const loadContent = (slug: string) => components[`/src/posts/${slug}.md`]();
