import { Badge, Footer } from "@cofob/design-system-react";

export function FooterContentExample() {
  return (
    <Footer brand="Field notes" legal="© 2026 Field notes">
      <p>
        <Badge tone="success">All systems work</Badge>
      </p>
    </Footer>
  );
}
