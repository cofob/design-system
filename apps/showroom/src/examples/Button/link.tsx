import { Button, Inline } from "@cofob/design-system-react";

export function ButtonLinkExample() {
  return (
    <Inline gap="sm">
      <Button href="/pricing/">Prices</Button>
      <Button href="/files/report.pdf" download variant="secondary">
        Download the report
      </Button>
      <Button href="/archive/" variant="secondary" disabled>
        Archive
      </Button>
    </Inline>
  );
}
