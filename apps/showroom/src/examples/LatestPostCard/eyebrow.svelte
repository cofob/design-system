<script lang="ts">
  import { LatestPostCard } from "@cofob/design-system-svelte";

  const post = { href: "/projects/backup-tool/", title: "Backup tool 2.0" };
</script>

<LatestPostCard {post} eyebrow="New project" headingLevel={3} />
