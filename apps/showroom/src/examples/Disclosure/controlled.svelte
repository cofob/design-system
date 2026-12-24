<script lang="ts">
  import { Button, Disclosure, Stack } from "@cofob/design-system-svelte";

  let open = $state(false);
</script>

<Stack align="start">
  <Button variant="secondary" onclick={() => (open = !open)}>{open ? "Hide log" : "Show log"}</Button>
  <Disclosure heading="Build log" {open} onOpenChange={(next) => (open = next)}
    >Built 42 pages in 3 seconds.</Disclosure
  >
</Stack>
