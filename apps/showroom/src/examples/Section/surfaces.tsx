import { Section, Text } from "@cofob/design-system-react";

export function SectionSurfacesExample() {
  return (
    <>
      <Section surface="canvas">
        <Text>Canvas</Text>
      </Section>
      <Section surface="subtle">
        <Text>Subtle</Text>
      </Section>
      <Section surface="accent">
        <Text>Accent</Text>
      </Section>
    </>
  );
}
