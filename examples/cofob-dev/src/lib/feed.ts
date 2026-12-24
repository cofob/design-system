import type { Post } from "./posts";

/** Feed readers need absolute URLs. Replace it with the address of your site. */
const ORIGIN = "https://cofob.dev";

const escapeXml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function renderItem({ slug, title, description = "", publishedAt, tags }: Post) {
  const url = `${ORIGIN}/blog/${slug}/`;
  return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escapeXml(description)}</description>
      <pubDate>${new Date(publishedAt).toUTCString()}</pubDate>
${tags.map((tag) => `      <category>${escapeXml(tag)}</category>`).join("\n")}
    </item>`;
}

export const renderFeed = (posts: readonly Post[]) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>cofob.dev blog</title>
    <link>${ORIGIN}/blog/</link>
    <description>Writing and notes from cofob.</description>
    <language>en</language>
    <atom:link href="${ORIGIN}/rss.xml" rel="self" type="application/rss+xml" />
${posts.map(renderItem).join("\n")}
  </channel>
</rss>
`;

export interface FeedEntry {
  slug: string;
  title: string;
  description: string;
  published: Date;
}

/** Reads the items of the RSS file in the browser. */
export function parseFeed(xml: string): FeedEntry[] {
  const document = new DOMParser().parseFromString(xml, "text/xml");
  if (document.querySelector("parsererror")) throw new Error("The feed is not valid XML.");
  return [...document.querySelectorAll("item")].map((item) => {
    const read = (name: string) => item.querySelector(name)?.textContent ?? "";
    return {
      slug: new URL(read("link")).pathname.split("/").at(-2) ?? "",
      title: read("title"),
      description: read("description"),
      published: new Date(read("pubDate")),
    };
  });
}
