<script lang="ts">
  import { ButtonGroup, IconButton } from "@cofob/design-system-svelte";
  import { Copy, Trash2 } from "@lucide/svelte";
</script>

<ButtonGroup label="Selected objects">
  <IconButton label="Duplicate" tooltip shortcut="mod+d"><Copy aria-hidden="true" /></IconButton>
  <IconButton label="Delete" tooltip="bottom" shortcut="Delete"><Trash2 aria-hidden="true" /></IconButton>
</ButtonGroup>
