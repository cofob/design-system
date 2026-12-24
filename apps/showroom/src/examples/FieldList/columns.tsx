import { useState } from "react";
import { Checkbox, FieldList, Stack, Text, TextField } from "@cofob/design-system-react";

const initialVariables = [
  { id: 1, key: "PORT", value: "8080", secret: false },
  { id: 2, key: "API_TOKEN", value: "example", secret: true },
];

export function FieldListColumnsExample() {
  const [variables, setVariables] = useState(initialVariables);

  return (
    <Stack gap="md">
      <FieldList
        aria-label="Variables"
        columns="2fr 3fr auto"
        addLabel="Add variable"
        value={variables}
        onValueChange={setVariables}
        createItem={() => ({ id: Date.now(), key: "", value: "", secret: false })}
        itemLabel={(_item, index) => `Variable ${index + 1}`}
      >
        {(variable, { update }) => (
          <>
            <TextField
              label="Name"
              value={variable.key}
              onChange={(event) => update({ key: event.target.value })}
            />
            <TextField
              label="Value"
              value={variable.value}
              onChange={(event) => update({ value: event.target.value })}
            />
            <Checkbox
              label="Secret"
              checked={variable.secret}
              onChange={(event) => update({ secret: event.target.checked })}
            />
          </>
        )}
      </FieldList>
      <Text>Names: {variables.map(({ key }) => key).join(", ")}</Text>
    </Stack>
  );
}
