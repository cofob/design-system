import { Button, Inline, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

function BackupButtons() {
  const { toast } = useToast();
  return (
    <Inline gap="sm">
      <Button variant="secondary" onClick={() => toast({ title: "Backup finished", tone: "success" })}>
        Success
      </Button>
      <Button variant="secondary" onClick={() => toast({ title: "Storage is almost full", tone: "warning" })}>
        Warning
      </Button>
      <Button variant="secondary" onClick={() => toast({ title: "Backup failed", tone: "danger" })}>
        Danger
      </Button>
    </Inline>
  );
}

export function ToastProviderTonesExample() {
  return (
    <ToastProvider>
      <BackupButtons />
      <ToastViewport />
    </ToastProvider>
  );
}
