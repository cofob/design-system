import { EmptyState, Kbd, Text } from "@cofob/design-system-react";

export function EmptyStateContentExample() {
  return (
    <EmptyState title="No notes">
      <Text>
        Press <Kbd>N</Kbd> to create a note.
      </Text>
    </EmptyState>
  );
}
