<script lang="ts">
  import { Button, Container, Inline, Text } from "@cofob/design-system-svelte";
</script>

<Container>
  <Inline justify="between">
    <Text as="span">3 files selected</Text>
    <Inline gap="sm">
      <Button variant="secondary">Move</Button>
      <Button>Download</Button>
    </Inline>
  </Inline>
</Container>
