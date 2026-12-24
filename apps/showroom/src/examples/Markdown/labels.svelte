<script lang="ts">
  import { Markdown } from "@cofob/design-system-markdown/svelte";
  import "@cofob/design-system-markdown/styles.css";

  const source = `- [x] Fertig

~~~js
start();
~~~`;
  const labels = {
    copy: "Kopieren",
    copied: "Kopiert",
    copyError: "Noch einmal",
    code: "Code",
    taskDone: "Erledigt",
    taskOpen: "Offen",
  };
</script>

<Markdown {source} {labels} />
