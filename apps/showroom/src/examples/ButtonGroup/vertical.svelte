<script lang="ts">
  import { ButtonGroup, IconButton } from "@cofob/design-system-svelte";
  import { Minus, Plus } from "@lucide/svelte";
</script>

<ButtonGroup label="Zoom" orientation="vertical" attached>
  <IconButton label="Zoom in"><Plus aria-hidden="true" /></IconButton>
  <IconButton label="Zoom out"><Minus aria-hidden="true" /></IconButton>
</ButtonGroup>
