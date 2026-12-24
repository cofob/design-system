<script lang="ts">
  import { DescriptionList } from "@cofob/design-system-svelte";

  const details = [
    { term: "Status", description: "Deployed" },
    { term: "Branch", description: "main" },
  ];
</script>

<DescriptionList items={details} />
