import { Button, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function SendButton() {
  const { toast } = useToast();
  return <Button onClick={() => toast({ title: "Message sent" })}>Send</Button>;
}

export function ToastProviderViewportExample() {
  return (
    <ToastProvider>
      <SendButton />
      <ToastViewport label="Messages" />
    </ToastProvider>
  );
}
