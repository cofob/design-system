import { Button, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function UploadButton() {
  const { toast } = useToast();
  return <Button onClick={() => toast({ title: "Upload finished", tone: "success" })}>Upload</Button>;
}

export function ToastViewportExample() {
  return (
    <ToastProvider>
      <UploadButton />
      <ToastViewport position="top-right" />
    </ToastProvider>
  );
}
