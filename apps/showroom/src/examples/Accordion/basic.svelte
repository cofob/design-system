<script lang="ts">
  import { Accordion } from "@cofob/design-system-svelte";

  const questions = [
    { id: "cost", heading: "Is there a free plan?", content: "Yes. It includes one project." },
    { id: "export", heading: "Can I export my notes?", content: "Yes, as Markdown or HTML." },
  ];
</script>

<Accordion items={questions} />
