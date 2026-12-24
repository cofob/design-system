import { Button, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function PublishButton() {
  const { toast } = useToast();
  return <Button onClick={() => toast({ title: "Page published" })}>Publish</Button>;
}

export function ToastProviderPositionExample() {
  return (
    <ToastProvider>
      <PublishButton />
      <ToastViewport position="top-left" />
    </ToastProvider>
  );
}
