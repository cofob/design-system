import { Alert, Button, Combobox, Dialog, Stack } from "@cofob/design-system-react";
import { useState } from "react";
import { errorMessage } from "../../api";
import { useFormat } from "../../components/format";
import { startRestore } from "../../store/backups";
import { useResource } from "../../store/store";
import type { Backup } from "../../types";

interface RestoreDialogProps {
  backup: Backup | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RestoreDialog({ backup, open, onOpenChange }: RestoreDialogProps) {
  const format = useFormat();
  const services = useResource("services").data ?? [];
  const [choice, setChoice] = useState<{ backupId: string; targetId: string }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  // The service of the backup is the first choice, if it still exists.
  const chosen = choice && choice.backupId === backup?.id ? choice.targetId : backup?.serviceId;
  const target = services.find(({ id }) => id === chosen);

  function close() {
    setChoice(undefined);
    setError(undefined);
    onOpenChange(false);
  }

  async function restore() {
    if (!backup || !target) return;
    setPending(true);
    setError(undefined);
    try {
      await startRestore(backup.id, target.id);
      close();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title={`Restore the backup of ${backup?.serviceId}`}
      description={backup && `${format.dateTime(backup.createdAt)}, ${format.bytes(backup.size)}`}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button variant="danger" disabled={!target} loading={pending} onClick={() => void restore()}>
            Restore
          </Button>
        </>
      }
    >
      {open && backup && (
        <Stack>
          {error && (
            <Alert tone="danger" title="The restore did not start">
              <p>{error}</p>
            </Alert>
          )}
          <Combobox
            label="Restore to"
            value={target?.id ?? ""}
            onValueChange={(targetId) => setChoice({ backupId: backup.id, targetId })}
            options={services
              .filter(({ type }) => type === "web")
              .map(({ id, region }) => ({ value: id, label: id, description: region }))
              .sort((a, b) => a.label.localeCompare(b.label))}
          />
          {target && (
            <Alert tone="warning" title={`All data of ${target.id} is replaced`}>
              <p>The service stops during the restore.</p>
            </Alert>
          )}
        </Stack>
      )}
    </Dialog>
  );
}
