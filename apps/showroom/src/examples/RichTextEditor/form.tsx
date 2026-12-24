import { useState, type FormEvent } from "react";
import { Button, Inline, Stack } from "@cofob/design-system-react";
import { RichTextEditor } from "@cofob/design-system-editor/react";
import "@cofob/design-system-editor/styles.css";

export function RichTextEditorFormExample() {
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("report"));
    setError(value.length < 20 ? "The report is too short." : "");
    setStatus(value.length < 20 ? "" : `Sent ${value.length} characters`);
  };

  return (
    <form onSubmit={submit}>
      <Stack>
        <RichTextEditor
          id="report"
          name="report"
          label="Report"
          hint="Describe the problem in at least 20 characters."
          error={error}
          maxLength={500}
          required
          onValueChange={() => setError("")}
        />
        <Inline>
          <Button type="submit">Send</Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </Inline>
        <p role="status">{status}</p>
      </Stack>
    </form>
  );
}
