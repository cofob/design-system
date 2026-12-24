import { Button, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function SaveButton() {
  const { toast } = useToast();
  return (
    <Button onClick={() => toast({ title: "Changes saved", description: "The new version is live." })}>
      Save changes
    </Button>
  );
}

export function ToastProviderExample() {
  return (
    <ToastProvider>
      <SaveButton />
      <ToastViewport />
    </ToastProvider>
  );
}
