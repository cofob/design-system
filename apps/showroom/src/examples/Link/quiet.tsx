import { Link, Text } from "@cofob/design-system-react";

export function LinkQuietExample() {
  return (
    <Text tone="muted">
      Written by{" "}
      <Link href="/authors/mira/" quiet>
        Mira
      </Link>
      .
    </Text>
  );
}
