import { Heading, Link, Split, Stack, Text } from "@cofob/design-system-react";

export function SplitExample() {
  return (
    <Split
      side={
        <nav aria-label="Settings">
          <Stack gap="sm">
            <Link href="/settings/profile/" aria-current="page">
              Profile
            </Link>
            <Link href="/settings/security/">Security</Link>
            <Link href="/settings/billing/">Billing</Link>
          </Stack>
        </nav>
      }
    >
      <Heading level={2} size="lg">
        Profile
      </Heading>
      <Text>Other users see your name and photo.</Text>
    </Split>
  );
}
