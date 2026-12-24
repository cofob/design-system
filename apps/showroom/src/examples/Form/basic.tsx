import { useState } from "react";
import { Button, Form, TextField, type FormErrors } from "@cofob/design-system-react";

export function FormExample() {
  const [errors, setErrors] = useState<FormErrors>();

  return (
    <Form
      errors={errors}
      onSubmit={(event) => {
        event.preventDefault();
        const slug = String(new FormData(event.currentTarget).get("slug"));
        setErrors({ slug: slug.includes(" ") ? "Remove the spaces." : undefined });
      }}
    >
      <TextField label="Project address" name="slug" defaultValue="field notes" required />
      <Button type="submit">Create</Button>
    </Form>
  );
}
