<script lang="ts">
  import { Poll } from "@cofob/design-system-svelte";
</script>

<Poll
  question="Which color for the door?"
  closed
  options={[
    { id: "green", label: "Green", votes: 9 },
    { id: "blue", label: "Blue", votes: 3 },
  ]}
/>
