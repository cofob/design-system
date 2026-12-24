<script lang="ts">
  import { Accordion, Container, Stack, Text } from "@cofob/design-system-svelte";

  const sections = [
    { id: "shipping", heading: "Shipping", content: "Two to four days." },
    { id: "returns", heading: "Returns", content: "Free for 30 days." },
  ];
  let open = $state(["shipping"]);
</script>

<Container size="narrow"
  ><Stack>
    <Accordion items={sections} value={open} onValueChange={(value) => (open = value)} />
    <Text>Open: {open.join(", ") || "none"}</Text>
  </Stack></Container
>
