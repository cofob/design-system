<script lang="ts">
  import { Laptop, Monitor, Smartphone } from "@lucide/svelte";
  import { Listbox } from "@cofob/design-system-svelte";
</script>

{#snippet laptop()}<Laptop />{/snippet}
{#snippet desktop()}<Monitor />{/snippet}
{#snippet phone()}<Smartphone />{/snippet}

<Listbox
  label="Device"
  defaultValue={["laptop"]}
  items={[
    { id: "laptop", label: "Laptop", description: "Last backup today", leading: laptop, trailing: "212 GB" },
    {
      id: "desktop",
      label: "Desktop",
      description: "Last backup on Monday",
      leading: desktop,
      trailing: "1.4 TB",
    },
    { id: "phone", label: "Phone", description: "No backup", leading: phone, trailing: "0 GB" },
  ]}
/>
