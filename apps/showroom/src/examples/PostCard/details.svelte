<script lang="ts">
  import { PostCard } from "@cofob/design-system-svelte";

  const post = {
    href: "/blog/lake-bled/",
    title: "Photos from Lake Bled",
    published: "19 July 2026",
    publishedAt: "2026-07-19",
    updated: "21 July 2026",
    updatedAt: "2026-07-21",
    readingTime: "4 min read",
    tags: ["travel", "photos"],
    image: {
      src: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><path fill='%237dd3fc' d='M0 0h16v9H0'/><path fill='%23166534' d='m0 9 5-5 4 3 3-3 4 5'/></svg>",
      alt: "",
      width: 1280,
      height: 720,
    },
  };
</script>

<PostCard {post} headingLevel={3} />
