<script lang="ts">
  import { Poll } from "@cofob/design-system-svelte";
</script>

<Poll
  question="When do we meet?"
  options={[
    { id: "saturday", label: "Saturday", votes: 4 },
    { id: "sunday", label: "Sunday", votes: 2 },
  ]}
/>
