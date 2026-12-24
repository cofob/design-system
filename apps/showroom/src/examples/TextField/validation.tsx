import { useState } from "react";
import { Button, Stack, TextField } from "@cofob/design-system-react";

export function TextFieldValidationExample() {
  const [error, setError] = useState("");

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const code = new FormData(event.currentTarget).get("code");
        setError(code ? "" : "Enter the code from the email.");
      }}
    >
      <Stack>
        <TextField label="Code" name="code" autoComplete="one-time-code" error={error} />
        <Button type="submit">Confirm</Button>
      </Stack>
    </form>
  );
}
