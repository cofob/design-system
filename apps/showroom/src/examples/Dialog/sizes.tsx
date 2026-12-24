import { Dialog, Inline, Text } from "@cofob/design-system-react";

export function DialogSizesExample() {
  return (
    <Inline gap="sm">
      <Dialog size="sm" trigger="Small" title="Small">
        <Text>Version 2.4, released on 14 July.</Text>
      </Dialog>
      <Dialog size="md" trigger="Medium" title="Medium">
        <Text>Version 2.4, released on 14 July.</Text>
      </Dialog>
      <Dialog size="lg" trigger="Large" title="Large">
        <Text>Version 2.4, released on 14 July.</Text>
      </Dialog>
    </Inline>
  );
}
