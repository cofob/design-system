<script lang="ts">
  import { List, Switch } from "@cofob/design-system-svelte";
</script>

{#snippet backups()}<Switch name="backups" aria-label="Backups" defaultChecked />{/snippet}
{#snippet previews()}<Switch name="previews" aria-label="Preview deployments" />{/snippet}

<List
  items={[
    { id: "backups", title: "Backups", description: "Every night at 02:00.", trailing: backups },
    {
      id: "previews",
      title: "Preview deployments",
      description: "One for each pull request.",
      trailing: previews,
    },
  ]}
/>
