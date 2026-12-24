<script lang="ts">
  import { Button, Container, Heading, Section, Stack, Text, toast } from "@cofob/design-system-svelte";
</script>

<svelte:head>
  <title>All notes</title>
</svelte:head>

<Container>
  <Section>
    <Stack align="start">
      <Heading level={1} size="2xl">All notes</Heading>
      <Text tone="muted">3 notes</Text>
      <Button onclick={() => toast({ title: "Notes saved", tone: "success" })}>Save</Button>
    </Stack>
  </Section>
</Container>
