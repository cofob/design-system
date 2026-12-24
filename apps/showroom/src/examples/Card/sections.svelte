<script lang="ts">
  import { Button, Card, Heading } from "@cofob/design-system-svelte";
</script>

<Card>
  <div class="cf-card__header">
    <Heading level={3} size="sm">Storage</Heading>
  </div>
  <div class="cf-card__body">4.2 GB of 10 GB used.</div>
  <div class="cf-card__footer">
    <Button size="sm">Upgrade</Button>
  </div>
</Card>
