import { useState, type FormEvent } from "react";
import { Button, Form, TextField, type FormErrors } from "@cofob/design-system-react";

async function register(data: FormData): Promise<FormErrors> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return data.get("email") === "mira@example.com" ? { email: "This address has an account." } : {};
}

export function FormServerExample() {
  const [errors, setErrors] = useState<FormErrors>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrors(await register(new FormData(event.currentTarget)));
    setPending(false);
  }

  return (
    <Form errors={errors} pending={pending} onSubmit={submit}>
      <TextField label="Email" name="email" type="email" defaultValue="mira@example.com" required />
      <Button type="submit">{pending ? "Creating account" : "Create account"}</Button>
    </Form>
  );
}
