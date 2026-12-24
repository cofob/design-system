<script lang="ts">
  import { DescriptionList } from "@cofob/design-system-svelte";

  const details = [
    { term: "Status", description: "Deployed" },
    { term: "Branch", description: "main" },
    { term: "Region", description: "Frankfurt" },
    { term: "Duration", description: "42 s" },
  ];
</script>

<DescriptionList items={details} minColumnWidth="8rem" />
