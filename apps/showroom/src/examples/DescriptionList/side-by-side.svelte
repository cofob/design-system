<script lang="ts">
  import { DescriptionList } from "@cofob/design-system-svelte";

  const details = [
    { term: "Upload size", description: "5 MB" },
    { term: "Formats", description: "PNG, JPEG, WebP" },
  ];
</script>

<DescriptionList items={details} layout="side-by-side" termWidth="8rem" />
