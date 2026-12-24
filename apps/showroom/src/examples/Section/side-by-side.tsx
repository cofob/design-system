import { Section, Text } from "@cofob/design-system-react";

export function SectionSideBySideExample() {
  return (
    <Section
      layout="side-by-side"
      title="Shipping"
      titleSize="md"
      description="Orders from the last 30 days."
    >
      <Text>We send an order on the next working day.</Text>
      <Text>A letter takes two days, and a parcel takes four.</Text>
    </Section>
  );
}
