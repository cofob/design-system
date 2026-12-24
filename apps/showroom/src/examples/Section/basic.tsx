import { Heading, Section, Text } from "@cofob/design-system-react";

export function SectionExample() {
  return (
    <Section aria-labelledby="releases-title">
      <Heading level={2} id="releases-title">
        Releases
      </Heading>
      <Text>Version 2.1 fixes keyboard focus in the menu.</Text>
    </Section>
  );
}
