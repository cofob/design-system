<script lang="ts">
  import { Pagination } from "@cofob/design-system-svelte";
</script>

<Pagination
  label="Seiten"
  previousLabel="Zurück"
  nextLabel="Weiter"
  pageLabel="Seite"
  page={2}
  totalPages={3}
  getHref={(page) => `/de/?seite=${page}`}
/>
