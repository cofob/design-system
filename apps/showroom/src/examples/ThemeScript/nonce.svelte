<script lang="ts">
  import { ThemeScript } from "@cofob/design-system-svelte";
</script>

<!-- Use the nonce of the Content-Security-Policy header of this response. -->
<svelte:head>
  <ThemeScript nonce="r4nd0m" />
</svelte:head>
