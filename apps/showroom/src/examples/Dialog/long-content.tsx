import { Button, Dialog, Stack, Text } from "@cofob/design-system-react";

const releases = Array.from({ length: 24 }, (_, index) => 24 - index);

export function DialogLongContentExample() {
  return (
    <Dialog
      fullScreenOnMobile
      trigger="Releases"
      title="Releases"
      footer={
        <form method="dialog">
          <Button type="submit">Done</Button>
        </form>
      }
    >
      <Stack gap="sm">
        {releases.map((release) => (
          <Text key={release}>Version 2.{release}</Text>
        ))}
      </Stack>
    </Dialog>
  );
}
