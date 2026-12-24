<script lang="ts">
  import { Pagination } from "@cofob/design-system-svelte";
</script>

<Pagination
  label="Archive pages"
  page={10}
  totalPages={20}
  siblingCount={2}
  getHref={(page) => `/archive/?page=${page}`}
/>
