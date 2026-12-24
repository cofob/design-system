import { SearchResultCard } from "@cofob/design-system-react";

const result = {
  href: "/blog/css-layers/",
  title: "CSS cascade layers",
  published: "19 July 2026",
  publishedAt: "2026-07-19",
  readingTime: "6 min read",
  tags: ["css", "layout"],
};

export function SearchResultCardDetailsExample() {
  return <SearchResultCard result={result} query="css" headingLevel={3} />;
}
