<script lang="ts">
  import { RelativeTime, Text } from "@cofob/design-system-svelte";

  // Set on the server and sent with the data of the page.
  const now = "2026-12-23T15:04:00Z";
</script>

<Text>Last deployment: <RelativeTime value="2020-12-20T12:00:00Z" {now} /></Text>
