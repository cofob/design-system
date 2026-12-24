<script lang="ts">
  import { Pagination } from "@cofob/design-system-svelte";
</script>

<Pagination label="Blog pages" page={2} totalPages={3} getHref={(page) => `/blog/?page=${page}`} />
