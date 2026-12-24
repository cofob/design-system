import {
  ActionBar,
  Alert,
  Button,
  Checkbox,
  EmptyState,
  FieldList,
  Form,
  PasswordInput,
  Text,
  TextField,
  useConfirm,
  useToast,
} from "@cofob/design-system-react";
import { useCallback, useState, type FormEvent } from "react";
import { api, errorMessage } from "../../api";
import { Loaded } from "../../components/Loaded";
import { useRequest } from "../../components/useRequest";
import { useNavigationGuard } from "../../router";
import { startDeployment } from "../../store/deployments";
import { runSafely } from "../../store/runSafely";
import type { Service, Variable } from "../../types";

export function Variables({ service }: { service: Service }) {
  const task = useCallback(() => api.getVariables(service.id), [service.id]);
  const { reload, ...variables } = useRequest(task);
  return (
    <Loaded name="variables" resource={variables} onRetry={reload}>
      {(saved) => <VariablesForm serviceId={service.id} initial={saved} />}
    </Loaded>
  );
}

/** Messages by the name of the field, which is the ID of the variable. */
function validate(variables: readonly Variable[]) {
  const errors: Record<string, string> = {};
  for (const { id, key } of variables) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(key)) errors[id] = "Use capital letters, digits, and underscores.";
    else if (variables.some((other) => other.id !== id && other.key === key))
      errors[id] = `${key} exists two times.`;
  }
  return errors;
}

function countChanges(saved: readonly Variable[], current: readonly Variable[]) {
  const before = new Map(saved.map((variable) => [variable.id, JSON.stringify(variable)]));
  const removed = saved.filter(({ id }) => !current.some((variable) => variable.id === id));
  return removed.length + current.filter((item) => before.get(item.id) !== JSON.stringify(item)).length;
}

function VariablesForm({ serviceId, initial }: { serviceId: string; initial: Variable[] }) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [saved, setSaved] = useState(initial);
  const [variables, setVariables] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();
  const changes = countChanges(saved, variables);

  const confirmLeave = useCallback(
    () =>
      confirm({
        title: "Leave without saving?",
        description: "The changes to the variables are lost.",
        confirmLabel: "Leave",
        cancelLabel: "Stay",
        tone: "danger",
      }),
    [confirm],
  );
  useNavigationGuard(changes > 0, confirmLeave);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validate(variables);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setPending(true);
    setFailure(undefined);
    try {
      setSaved(await api.setVariables(serviceId, variables));
      toast({
        title: "Variables saved",
        description: "The next deployment uses them.",
        tone: "success",
        action: {
          label: "Deploy",
          onClick: () => runSafely(`${serviceId} is not deploying`, () => startDeployment(serviceId)),
        },
      });
    } catch (error) {
      setFailure(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Form noValidate errors={errors} pending={pending} onSubmit={submit}>
      {variables.length === 0 && <EmptyState title="No variables" />}
      <FieldList
        aria-label="Variables"
        addLabel="Add variable"
        columns="minmax(0, 2fr) minmax(0, 3fr) auto"
        value={variables}
        onValueChange={setVariables}
        createItem={() => ({ id: crypto.randomUUID(), key: "", value: "", secret: false })}
        itemLabel={({ key }, index) => key || `Variable ${index + 1}`}
      >
        {({ id, key, value, secret }, { update }) => {
          const valueProps = { label: "Value", autoComplete: "off", spellCheck: false, value };
          return (
            <>
              <TextField
                label="Name"
                name={id}
                value={key}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  update({ key: event.target.value });
                  if (errors[id]) setErrors({ ...errors, [id]: "" });
                }}
              />
              {secret ? (
                <PasswordInput
                  {...valueProps}
                  toggleLabel="Show the value"
                  onValueChange={(next) => update({ value: next })}
                />
              ) : (
                <TextField {...valueProps} onChange={(event) => update({ value: event.target.value })} />
              )}
              <Checkbox
                label="Secret"
                checked={secret}
                onChange={(event) => update({ secret: event.target.checked })}
              />
            </>
          );
        }}
      </FieldList>
      {failure && (
        <Alert tone="danger" title="The variables were not saved">
          <p>{failure}</p>
        </Alert>
      )}
      <ActionBar
        actions={
          <>
            <Button
              variant="secondary"
              disabled={changes === 0 || pending}
              onClick={() => {
                setVariables(saved);
                setErrors({});
              }}
            >
              Discard
            </Button>
            <Button type="submit" loading={pending} disabled={changes === 0}>
              Save
            </Button>
          </>
        }
      >
        <Text size="sm" tone="muted" role="status">
          {changes === 0 ? "No changes" : changes === 1 ? "1 change" : `${changes} changes`}
        </Text>
      </ActionBar>
    </Form>
  );
}
