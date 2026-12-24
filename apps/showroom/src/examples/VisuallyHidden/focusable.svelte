<script lang="ts">
  import { Link, Text, VisuallyHidden } from "@cofob/design-system-svelte";
</script>

<div>
  <VisuallyHidden focusable>
    <Link href="#results">Skip filters</Link>
  </VisuallyHidden>
  <Text id="results" tabindex={-1}>Press Tab to show the link.</Text>
</div>
