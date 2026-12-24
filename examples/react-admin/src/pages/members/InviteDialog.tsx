import { Button, Combobox, Dialog, Form, RadioGroup, TagsInput } from "@cofob/design-system-react";
import { useId, useState, type FormEvent } from "react";
import { FormFailure } from "../../components/FormFailure";
import { toProblem, type FormProblem } from "../../components/formProblem";
import { inviteMembers } from "../../store/members";
import { useResource } from "../../store/store";
import type { Role } from "../../types";

interface InviteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const roleOptions = [
  { value: "admin", label: "Admin", description: "Everything without billing" },
  { value: "developer", label: "Developer", description: "Deploys, variables, and backups" },
  { value: "viewer", label: "Viewer", description: "Reads only" },
];

const validateEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : `${email} is not an email address.`;

export function InviteDialog({ open, onOpenChange }: InviteDialogProps) {
  const formId = useId();
  const [pending, setPending] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Invite members"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            Send
          </Button>
        </>
      }
    >
      {open && (
        <InviteForm
          id={formId}
          pending={pending}
          onPendingChange={setPending}
          onSent={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

interface InviteFormProps {
  id: string;
  pending: boolean;
  onPendingChange: (pending: boolean) => void;
  onSent: () => void;
}

/** Mounts with the dialog, so that each invitation starts empty. */
function InviteForm({ id, pending, onPendingChange, onSent }: InviteFormProps) {
  const services = useResource("services").data ?? [];
  const [emails, setEmails] = useState<string[]>([]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [problem, setProblem] = useState<FormProblem>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const role = new FormData(event.currentTarget).get("role") as Role;
    if (emails.length === 0) return setProblem({ fields: { emails: "Enter an email address." } });
    onPendingChange(true);
    try {
      await inviteMembers({ emails, role, serviceIds });
      onSent();
    } catch (error) {
      setProblem(toProblem(error));
    } finally {
      onPendingChange(false);
    }
  }

  return (
    <Form id={id} noValidate errors={problem?.fields} pending={pending} onSubmit={submit}>
      <FormFailure title="The invitations were not sent" problem={problem} />
      <TagsInput
        label="Email addresses"
        name="emails"
        hint="Press Enter after each address."
        value={emails}
        onValueChange={setEmails}
        validate={validateEmail}
        max={10}
      />
      <RadioGroup label="Role" name="role" options={roleOptions} defaultValue="developer" />
      <Combobox
        label="Services"
        multiple
        hint="Without a selection, the members can open all services."
        value={serviceIds}
        onValueChange={setServiceIds}
        options={services
          .map((service) => ({ value: service.id, label: service.id, description: service.description }))
          .sort((a, b) => a.label.localeCompare(b.label))}
      />
    </Form>
  );
}
