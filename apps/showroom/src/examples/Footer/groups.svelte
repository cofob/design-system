<script lang="ts">
  import { Footer } from "@cofob/design-system-svelte";

  const groups = [
    {
      title: "Explore",
      links: [
        { href: "/blog/", label: "Blog" },
        { href: "/rss.xml", label: "RSS feed" },
      ],
    },
    {
      title: "Elsewhere",
      links: [{ href: "https://github.com/cofob", label: "GitHub", external: true }],
    },
  ];
</script>

<Footer
  brand="Field notes"
  description="Notes about Linux and networks."
  {groups}
  copyright="© 2026 Field notes"
/>
