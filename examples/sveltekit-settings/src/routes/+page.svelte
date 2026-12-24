<script lang="ts">
  import { resolve } from "$app/paths";
  import Page from "$lib/components/Page.svelte";
  import { formatPrice } from "$lib/format";
  import { formatDate } from "@cofob/design-system-css";
  import { Avatar, Badge, Grid, Inline, List, Stack, Text } from "@cofob/design-system-svelte";

  let { data } = $props();

  const digests: Record<string, string> = {
    daily: "Daily summary by email",
    weekly: "Weekly summary by email",
    off: "No summary by email",
  };
  const items = $derived([
    {
      id: "profile",
      title: "Profile",
      description: "Name, photo, languages, and links",
      href: resolve("/profile/"),
    },
    {
      id: "security",
      title: "Security",
      description: `Password changed ${formatDate(data.passwordChangedAt)}, signed in on ${data.sessions} ${data.sessions === 1 ? "device" : "devices"}`,
      href: resolve("/security/"),
      trailing: twoFactor,
    },
    {
      id: "notifications",
      title: "Notifications",
      description: digests[data.digest]!,
      href: resolve("/notifications/"),
    },
    {
      id: "keys",
      title: "API keys",
      description: data.nextExpiry ? `Next expiry ${formatDate(data.nextExpiry)}` : "No key expires",
      href: resolve("/api-keys/"),
      trailing: String(data.keys),
    },
    {
      id: "billing",
      title: "Billing",
      description:
        data.price > 0
          ? `Next payment ${formatPrice(data.price)} on ${formatDate(data.nextPayment)}`
          : "No payment is due",
      href: resolve("/billing/"),
      trailing: data.plan,
    },
    { id: "data", title: "Data", description: "Export or delete the account", href: resolve("/data/") },
  ]);
</script>

{#snippet twoFactor()}
  <Badge tone={data.twoFactor ? "success" : "warning"}>
    {data.twoFactor ? "Two-factor on" : "Two-factor off"}
  </Badge>
{/snippet}

<Page title="Account">
  <Grid minColumnWidth="34rem" gap="xl" align="start">
    <Inline>
      <Avatar
        size="lg"
        name={data.name}
        alt=""
        loading="eager"
        image={data.photo ? { src: data.photo, alt: "" } : undefined}
      />
      <Stack gap="none">
        <Text><strong>{data.name}</strong></Text>
        <Text tone="muted">{data.email}</Text>
      </Stack>
    </Inline>
    <List variant="bordered" {items} aria-label="Sections" /></Grid
  >
</Page>
