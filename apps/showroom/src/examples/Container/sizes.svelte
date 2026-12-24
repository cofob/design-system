<script lang="ts">
  import { Card, Container, Stack } from "@cofob/design-system-svelte";
</script>

<Stack gap="sm" style="inline-size: 100%">
  <Container size="narrow">
    <Card>Narrow</Card>
  </Container>
  <Container size="default">
    <Card>Default</Card>
  </Container>
  <Container size="wide">
    <Card>Wide</Card>
  </Container>
  <Container size="full">
    <Card>Full</Card>
  </Container>
</Stack>
