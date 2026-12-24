import { Button, Inline, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function CopyButtons() {
  const { toast } = useToast();
  return (
    <Inline gap="sm">
      <Button onClick={() => toast({ title: "Link copied" })}>Copy link</Button>
      <Button variant="secondary" onClick={() => toast({ title: "Offline", duration: 0 })}>
        Go offline
      </Button>
    </Inline>
  );
}

export function ToastProviderDurationExample() {
  return (
    // A duration of 0 keeps the toast until the user closes it.
    <ToastProvider defaultDuration={2000} limit={2}>
      <CopyButtons />
      <ToastViewport />
    </ToastProvider>
  );
}
