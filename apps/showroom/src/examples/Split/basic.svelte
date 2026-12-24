<script lang="ts">
  import { Heading, Link, Split, Stack, Text } from "@cofob/design-system-svelte";
</script>

<Split>
  {#snippet side()}
    <nav aria-label="Settings">
      <Stack gap="sm">
        <Link href="/settings/profile/" aria-current="page">Profile</Link>
        <Link href="/settings/security/">Security</Link>
        <Link href="/settings/billing/">Billing</Link>
      </Stack>
    </nav>
  {/snippet}
  <Heading level={2} size="lg">Profile</Heading>
  <Text>Other users see your name and photo.</Text>
</Split>
