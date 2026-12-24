import { Button, Dialog, Form, RadioGroup, Select, TextField } from "@cofob/design-system-react";
import { useId, useState, type FormEvent } from "react";
import { FormFailure } from "../../components/FormFailure";
import { toProblem, type FormProblem } from "../../components/formProblem";
import { navigate } from "../../router";
import { createService } from "../../store/services";
import { regions, type NewService, type Region, type ServiceType } from "../../types";

interface AddServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const types = [
  { value: "web", label: "Web", description: "Answers HTTP requests" },
  { value: "worker", label: "Worker", description: "Runs all the time without an address" },
  { value: "cron", label: "Cron", description: "Starts at given times and ends" },
];

export function AddServiceDialog({ open, onOpenChange }: AddServiceDialogProps) {
  const formId = useId();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<FormProblem>();

  function changeOpen(next: boolean) {
    if (!next) setProblem(undefined);
    onOpenChange(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input: NewService = {
      id: String(data.get("id")).trim(),
      repository: String(data.get("repository")).trim(),
      type: data.get("type") as ServiceType,
      region: data.get("region") as Region,
    };
    setPending(true);
    try {
      await createService(input);
      navigate(`/services/${input.id}`);
    } catch (error) {
      setProblem(toProblem(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title="Add service"
      footer={
        <>
          <Button variant="secondary" onClick={() => changeOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={pending}>
            Add
          </Button>
        </>
      }
    >
      {open && (
        <Form id={formId} noValidate errors={problem?.fields} pending={pending} onSubmit={submit}>
          <FormFailure title="The service was not added" problem={problem} />
          <TextField
            label="Name"
            name="id"
            hint="It is a part of the address and does not change."
            autoComplete="off"
            required
          />
          <TextField
            label="Repository"
            name="repository"
            placeholder="git.example.com/platform/shop"
            autoComplete="off"
            required
          />
          <RadioGroup label="Type" name="type" options={types} defaultValue="web" />
          <Select
            label="Region"
            name="region"
            options={regions.map((region) => ({ value: region, label: region }))}
          />
        </Form>
      )}
    </Dialog>
  );
}
