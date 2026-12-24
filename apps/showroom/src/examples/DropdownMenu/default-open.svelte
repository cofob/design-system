<script lang="ts">
  import { DropdownMenu } from "@cofob/design-system-svelte";

  const languages = [
    { id: "en", label: "English" },
    { id: "de", label: "German" },
  ];
</script>

<DropdownMenu label="Language" items={languages} placement="right" defaultOpen />
