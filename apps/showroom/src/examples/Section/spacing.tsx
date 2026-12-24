import { Section, Text } from "@cofob/design-system-react";

export function SectionSpacingExample() {
  return (
    <div>
      <Section spacing="sm" surface="subtle">
        <Text>Small</Text>
      </Section>
      <Section spacing="md" surface="subtle">
        <Text>Medium</Text>
      </Section>
      <Section spacing="lg" surface="subtle">
        <Text>Large</Text>
      </Section>
    </div>
  );
}
