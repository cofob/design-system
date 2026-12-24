<script lang="ts">
  import { Link, Sidebar } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "content",
      links: [
        { href: "/admin/posts/", label: "Posts", current: true },
        { href: "/admin/comments/", label: "Comments" },
      ],
    },
  ];
</script>

<Sidebar label="Admin" {groups}>
  {#snippet header()}<strong>Field notes</strong>{/snippet}
  {#snippet footer()}<Link href="/logout/">Log out</Link>{/snippet}
</Sidebar>
