<script lang="ts">
  import { CommandPalette } from "@cofob/design-system-svelte";

  const groups = [{ id: "start", label: "Start", commands: [{ id: "import", label: "Import notes" }] }];
</script>

<CommandPalette defaultOpen {groups} />
