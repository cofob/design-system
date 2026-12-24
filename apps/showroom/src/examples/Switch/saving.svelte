<script lang="ts">
  import { Switch } from "@cofob/design-system-svelte";

  let published = $state(false);
  let saving = $state(false);

  async function save() {
    saving = true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    saving = false;
  }
</script>

<Switch
  name="published"
  label={saving ? "Saving" : "Published"}
  bind:checked={published}
  disabled={saving}
  onCheckedChange={save}
/>
