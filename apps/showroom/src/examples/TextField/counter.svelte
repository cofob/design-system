<script lang="ts">
  import { TextField } from "@cofob/design-system-svelte";
</script>

<TextField
  label="Title"
  name="title"
  maxlength={60}
  showCount
  countLabel="Title characters left"
  description="Shown in search results."
/>
