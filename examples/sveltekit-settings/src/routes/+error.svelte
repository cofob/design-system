<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import Page from "$lib/components/Page.svelte";
  import { Link, Text } from "@cofob/design-system-svelte";
</script>

<Page title={page.status === 404 ? "Page not found" : "The page did not load"}>
  <Text>{page.error?.message} <Link href={resolve("/")}>Open the overview</Link></Text>
</Page>
