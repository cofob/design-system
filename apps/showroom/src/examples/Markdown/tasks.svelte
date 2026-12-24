<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `- [x] Write the tests
- [x] Update the changelog
- [ ] Publish the packages
  - [ ] npm
  - [ ] GitHub Packages`;
</script>

<Markdown {source} />
