import { useState } from "react";
import { Accordion, Container, Stack, Text } from "@cofob/design-system-react";

const sections = [
  { id: "shipping", heading: "Shipping", content: "Two to four days." },
  { id: "returns", heading: "Returns", content: "Free for 30 days." },
];

export function AccordionControlledExample() {
  const [open, setOpen] = useState<readonly string[]>(["shipping"]);
  return (
    <Container size="sm">
      <Stack>
        <Accordion items={sections} value={open} onValueChange={setOpen} />
        <Text>Open: {open.join(", ") || "none"}</Text>
      </Stack>
    </Container>
  );
}
