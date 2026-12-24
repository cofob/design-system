<script lang="ts">
  import { DescriptionList, Prose } from "@cofob/design-system-svelte";

  const details = [
    { term: "Port", description: "8080" },
    { term: "Protocol", description: "UDP" },
  ];
</script>

<Prose>
  <p>The relay uses these settings.</p>
  <DescriptionList data-not-prose items={details} layout="side-by-side" divided />
  <p>Restart it after a change.</p>
</Prose>
