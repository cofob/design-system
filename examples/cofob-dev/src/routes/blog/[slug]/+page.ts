import { loadContent, posts } from "$lib/posts";
import { error } from "@sveltejs/kit";
import type { EntryGenerator, PageLoad } from "./$types";

export const entries: EntryGenerator = () => posts.map(({ slug }) => ({ slug }));

export const load: PageLoad = async ({ params }) => {
  const index = posts.findIndex(({ slug }) => slug === params.slug);
  if (index < 0) error(404, "Post not found");
  return {
    post: posts[index],
    newer: posts[index - 1],
    older: posts[index + 1],
    Content: await loadContent(params.slug),
  };
};
