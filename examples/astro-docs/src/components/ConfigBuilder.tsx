import {
  Button,
  CodeBlock,
  FieldList,
  Form,
  Grid,
  Inline,
  SegmentedControl,
  Slider,
  Stack,
  Switch,
  Text,
  TextField,
} from "@cofob/design-system-react";
import { Download, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { initialValues, toFiles, validate, type ConfigValues } from "../data/config";

/** Numbers of the lines that the older text does not have. */
function changedLines(code: string, older: string) {
  const lines = new Set(older.split("\n").map((line) => line.replace(/,$/, "")));
  return code.split("\n").flatMap((line, index) => (lines.has(line.replace(/,$/, "")) ? [] : [index + 1]));
}

function download(name: string, code: string) {
  const url = URL.createObjectURL(new Blob([`${code}\n`], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ConfigBuilder() {
  const [values, setValues] = useState(initialValues);
  // The lines that the last change wrote are marked.
  const [previous, setPrevious] = useState(initialValues);

  const errors = useMemo(() => validate(values), [values]);
  const valid = Object.values(errors).every((error) => error === undefined);
  // An error keeps the last valid files on the page.
  const [shown, setShown] = useState(initialValues);

  function change(changes: Partial<ConfigValues>) {
    const next = { ...values, ...changes };
    setValues(next);
    if (Object.values(validate(next)).some(Boolean)) return;
    setPrevious(shown);
    setShown(next);
  }

  const olderFiles = toFiles(previous);
  const files = toFiles(shown).map(({ name, code }) => {
    const older = olderFiles.find((file) => file.name === name)?.code ?? "";
    return { name, code, highlightLines: previous === shown ? [] : changedLines(code, older) };
  });

  return (
    <Grid columns={2} minColumnWidth="19rem" gap="lg" align="start">
      <Form errors={errors} onSubmit={(event) => event.preventDefault()} aria-label="relay.json">
        <TextField
          label="Target"
          name="target"
          type="url"
          value={values.target}
          onChange={(event) => change({ target: event.target.value })}
        />
        <Grid columns={2} minColumnWidth="8rem">
          <TextField
            label="Port"
            name="port"
            inputMode="numeric"
            value={values.port}
            onChange={(event) => change({ port: event.target.value })}
          />
          <TextField
            label="Days to keep"
            name="days"
            inputMode="numeric"
            value={values.days}
            onChange={(event) => change({ days: event.target.value })}
          />
        </Grid>
        <Grid columns={2} minColumnWidth="8rem">
          <Slider
            label="Retries"
            min={0}
            max={10}
            value={values.retries}
            onValueChange={(retries: number) => change({ retries })}
          />
          <Slider
            label="First delay, seconds"
            min={1}
            max={30}
            value={values.delay}
            onValueChange={(delay: number) => change({ delay })}
          />
        </Grid>
        <FieldList
          label="Routes"
          addLabel="Add route"
          columns="1fr 1fr"
          value={values.routes}
          onValueChange={(routes) => change({ routes })}
          createItem={() => ({
            id: Math.max(0, ...values.routes.map(({ id }) => id)) + 1,
            path: "/orders",
            target: "http://localhost:4000",
          })}
          itemLabel={({ path }) => `Route ${path}`}
        >
          {(route, { update }) => (
            <>
              <TextField
                label="Path"
                name={`path-${route.id}`}
                value={route.path}
                onChange={(event) => update({ path: event.target.value })}
              />
              <TextField
                label="Target of the route"
                name={`target-${route.id}`}
                type="url"
                value={route.target}
                onChange={(event) => update({ target: event.target.value })}
              />
            </>
          )}
        </FieldList>
        <SegmentedControl
          label="Log format"
          options={[
            { value: "text", label: "Text" },
            { value: "json", label: "JSON" },
          ]}
          value={values.logFormat}
          onValueChange={(logFormat: string) => change({ logFormat })}
        />
        <Stack gap="sm">
          <Switch
            label="Run in a container"
            checked={values.inContainer}
            onChange={(event) => change({ inContainer: event.target.checked })}
          />
          <Switch
            label="Check signatures"
            checked={values.signed}
            onChange={(event) => change({ signed: event.target.checked })}
          />
        </Stack>
        {values.signed && (
          <TextField
            label="Header with the signature"
            name="signatureHeader"
            value={values.signatureHeader}
            onChange={(event) => change({ signatureHeader: event.target.value })}
          />
        )}
      </Form>
      <Stack gap="sm">
        <CodeBlock files={files} />
        <Inline gap="sm">
          <Button
            variant="secondary"
            size="sm"
            startIcon={Download}
            disabled={!valid}
            onClick={() => download("relay.json", files[0].code)}
          >
            Download relay.json
          </Button>
          <Button
            variant="ghost"
            size="sm"
            startIcon={RotateCcw}
            onClick={() => {
              setValues(initialValues);
              setPrevious(initialValues);
              setShown(initialValues);
            }}
          >
            Reset
          </Button>
        </Inline>
        <Text size="sm" tone="muted" role="status">
          {valid
            ? "The file contains only the options that are not default."
            : "Correct the errors. The file shows the last valid values."}
        </Text>
      </Stack>
    </Grid>
  );
}
