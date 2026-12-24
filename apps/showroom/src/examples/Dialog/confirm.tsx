import { Button, Dialog, Text } from "@cofob/design-system-react";

export function DialogConfirmExample() {
  return (
    <Dialog
      trigger="Delete project"
      title="Delete this project?"
      description="You cannot undo this action."
      footer={
        // A form with method="dialog" closes the dialog natively.
        <form method="dialog" className="cf-inline" data-gap="sm">
          <Button type="submit" variant="secondary">
            Cancel
          </Button>
          <Button type="submit" variant="danger">
            Delete
          </Button>
        </form>
      }
    >
      <Text>All drafts and images in the project are removed.</Text>
    </Dialog>
  );
}
