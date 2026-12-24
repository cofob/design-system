import { Button, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function CheckButton() {
  const { toast } = useToast();
  return (
    <Button
      variant="secondary"
      onClick={() => toast({ title: "Connection lost", tone: "danger", duration: 0 })}
    >
      Check connection
    </Button>
  );
}

export function ToastViewportLabelsExample() {
  return (
    <ToastProvider>
      <CheckButton />
      <ToastViewport position="top-right" label="Connection messages" closeLabel="Close message" />
    </ToastProvider>
  );
}
