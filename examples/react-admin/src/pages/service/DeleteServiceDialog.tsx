import { Alert, Button, Dialog, Stack, TextField } from "@cofob/design-system-react";
import { useId, useState, type FormEvent } from "react";
import { errorMessage } from "../../api";
import { navigate } from "../../router";
import { deleteServiceWithBackups } from "../../store/services";

/** The person types the name, because this action has no undo. */
export function DeleteServiceDialog({ serviceId }: { serviceId: string }) {
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const matches = name.trim() === serviceId;

  function changeOpen(next: boolean) {
    setOpen(next);
    setName("");
    setError(undefined);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!matches || pending) return;
    setPending(true);
    try {
      await deleteServiceWithBackups(serviceId);
      navigate("/services");
    } catch (failure) {
      setError(errorMessage(failure));
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      trigger={<Button variant="danger">Delete service</Button>}
      title={`Delete ${serviceId} and its backups?`}
      description="You cannot undo this action."
      footer={
        <>
          <Button variant="secondary" onClick={() => changeOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="danger" disabled={!matches} loading={pending}>
            Delete
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit}>
        <Stack>
          {error && (
            <Alert tone="danger" title="The service was not deleted">
              <p>{error}</p>
            </Alert>
          )}
          <TextField
            label={`Type ${serviceId} to continue`}
            value={name}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setName(event.target.value)}
          />
        </Stack>
      </form>
    </Dialog>
  );
}
