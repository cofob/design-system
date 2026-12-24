import { CodeBlock, Figure } from "@cofob/design-system-react";

export function FigureLabelExample() {
  return (
    <Figure label="Listing" number="2a" caption="Start the server." captionPosition="top">
      <CodeBlock code="npm start" language="bash" />
    </Figure>
  );
}
