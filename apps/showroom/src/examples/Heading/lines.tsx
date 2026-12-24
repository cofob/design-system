import { Heading } from "@cofob/design-system-react";

export function HeadingLinesExample() {
  return (
    <Heading level={2} size="lg" lines={2} style={{ maxInlineSize: "20rem" }}>
      Moving a photo archive of twenty years from old disks to a new server
    </Heading>
  );
}
