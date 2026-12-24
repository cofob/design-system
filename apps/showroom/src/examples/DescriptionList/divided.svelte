<script lang="ts">
  import { DescriptionList } from "@cofob/design-system-svelte";

  const details = [
    { term: "Started", description: "19 July, 09:00" },
    { term: "Duration", description: "42 seconds" },
  ];
</script>

<DescriptionList items={details} divided />
