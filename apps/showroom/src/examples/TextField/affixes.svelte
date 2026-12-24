<script lang="ts">
  import { TextField } from "@cofob/design-system-svelte";
  import { Wallet } from "@lucide/svelte";
</script>

<TextField label="Price" name="price" inputmode="decimal">
  {#snippet leading()}<Wallet aria-hidden="true" />{/snippet}
  {#snippet trailing()}EUR{/snippet}
</TextField>
