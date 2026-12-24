import { Button, Checkbox, Drawer, Stack } from "@cofob/design-system-react";

export function DrawerFooterExample() {
  return (
    <Drawer
      trigger="Open filters"
      title="Filters"
      description="Choose which notes to show."
      footer={
        // A form with method="dialog" closes the drawer natively.
        <form method="dialog">
          <Button type="submit">Show results</Button>
        </form>
      }
    >
      <Stack gap="md">
        <Checkbox name="drafts" label="Drafts" />
        <Checkbox name="archived" label="Archived notes" />
      </Stack>
    </Drawer>
  );
}
