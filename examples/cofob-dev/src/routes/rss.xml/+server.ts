import { renderFeed } from "$lib/feed";
import { posts } from "$lib/posts";

export const prerender = true;

export const GET = () =>
  new Response(renderFeed(posts), { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
