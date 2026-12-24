import {
  Button,
  Fieldset,
  Form,
  Grid,
  Inline,
  NumberField,
  Select,
  Switch,
  Text,
  Textarea,
  TextField,
  useToast,
} from "@cofob/design-system-react";
import { useState, type FormEvent } from "react";
import { useFormat } from "../../components/format";
import { FormFailure } from "../../components/FormFailure";
import { toProblem, type FormProblem } from "../../components/formProblem";
import { Panel } from "../../components/Panel";
import { saveServiceSettings } from "../../store/services";
import { memorySizes, type Service } from "../../types";
import { DeleteServiceDialog } from "./DeleteServiceDialog";

export function Settings({ service }: { service: Service }) {
  const format = useFormat();
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<FormProblem>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    setPending(true);
    try {
      await saveServiceSettings(service.id, {
        description: text("description"),
        branch: text("branch"),
        healthPath: text("healthPath"),
        instances: Number(text("instances")) || 1,
        memory: Number(text("memory")),
        autoDeploy: data.has("autoDeploy"),
      });
      setProblem(undefined);
      toast({ title: "Settings saved", tone: "success" });
    } catch (error) {
      setProblem(toProblem(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Grid minColumnWidth="40rem" align="start">
      <Panel title="Settings">
        <Form
          noValidate
          errors={problem?.fields}
          summary="The settings were not saved"
          pending={pending}
          onSubmit={submit}
        >
          <FormFailure title="The settings were not saved" problem={problem} />
          <Textarea
            label="Description"
            name="description"
            defaultValue={service.description}
            maxLength={120}
            showCount
            rows={2}
            autosize
          />
          <Grid columns={2} minColumnWidth="16rem" gap="md" align="start">
            <TextField label="Branch" name="branch" defaultValue={service.branch} autoComplete="off" />
            <TextField
              label="Health check path"
              name="healthPath"
              defaultValue={service.healthPath}
              hint="Without a path, the check only looks for the process."
              autoComplete="off"
            />
          </Grid>
          <Fieldset label="Size">
            <Grid columns={2} minColumnWidth="16rem" gap="md" align="start">
              <NumberField
                label="Instances"
                name="instances"
                defaultValue={service.instances}
                error={problem?.fields?.instances}
                min={1}
                max={40}
              />
              <Select
                label="Memory of each instance"
                name="memory"
                defaultValue={String(service.memory)}
                options={memorySizes.map((size) => ({ value: String(size), label: format.memory(size) }))}
              />
            </Grid>
          </Fieldset>
          <Switch label="Deploy each new commit" name="autoDeploy" defaultChecked={service.autoDeploy} />
          <Button type="submit" loading={pending}>
            Save
          </Button>
        </Form>
      </Panel>
      <Panel title="Delete the service">
        <Inline justify="between">
          <Text>Deletes {service.id}, its variables, and all its backups. You cannot undo this action.</Text>
          <DeleteServiceDialog serviceId={service.id} />
        </Inline>
      </Panel>
    </Grid>
  );
}
