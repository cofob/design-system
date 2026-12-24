<script lang="ts">
  import { Badge, Button, List } from "@cofob/design-system-svelte";
  import { Laptop, Smartphone } from "@lucide/svelte";
</script>

{#snippet laptop()}<Laptop />{/snippet}
{#snippet phone()}<Smartphone />{/snippet}
{#snippet current()}<Badge tone="success">This device</Badge>{/snippet}
{#snippet signOut()}
  <Button variant="secondary" size="sm" aria-label="Sign out Safari on iPhone">Sign out</Button>
{/snippet}

<List
  variant="bordered"
  items={[
    {
      id: "laptop",
      title: "Firefox on Linux",
      description: "Berlin, now",
      leading: laptop,
      trailing: current,
    },
    {
      id: "phone",
      title: "Safari on iPhone",
      description: "Berlin, 2 hours ago",
      leading: phone,
      trailing: signOut,
    },
  ]}
/>
