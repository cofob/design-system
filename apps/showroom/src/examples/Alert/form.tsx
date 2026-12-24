import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Button, Link, Stack, TextField } from "@cofob/design-system-react";

export function AlertFormExample() {
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInvalid(!new FormData(event.currentTarget).get("domain"));
  }

  return (
    <form onSubmit={submit}>
      <Stack gap="md">
        {invalid && (
          <Alert tone="danger" title="The domain was not added">
            <Link href="#domain">Enter a domain</Link>
          </Alert>
        )}
        <TextField id="domain" name="domain" label="Domain" />
        <Button type="submit">Add domain</Button>
      </Stack>
    </form>
  );
}
