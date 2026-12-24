import { Container, Heading, PostCard, Stack } from "@cofob/design-system-react";

const posts = [
  {
    href: "/blog/backups/",
    title: "How I test backups",
    published: "2 July 2026",
    publishedAt: "2026-07-02",
  },
  {
    href: "/blog/fonts/",
    title: "How to subset a font",
    published: "8 June 2026",
    publishedAt: "2026-06-08",
  },
];

export function PostCardListExample() {
  return (
    <Container size="sm">
      <Stack>
        <Heading level={2}>Recent posts</Heading>
        {posts.map((post) => (
          <PostCard key={post.href} post={post} headingLevel={3} />
        ))}
      </Stack>
    </Container>
  );
}
