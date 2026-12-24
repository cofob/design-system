<script lang="ts">
  import { Button, Inline, VisuallyHidden } from "@cofob/design-system-svelte";
</script>

<section aria-labelledby="filters-title">
  <VisuallyHidden as="h3" id="filters-title">Filters</VisuallyHidden>
  <Inline gap="sm">
    <Button variant="secondary">Published</Button>
    <Button variant="secondary">Drafts</Button>
  </Inline>
</section>
