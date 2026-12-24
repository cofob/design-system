<script lang="ts">
  import { Button, Form, TextField, type FormErrors } from "@cofob/design-system-svelte";

  let errors = $state<FormErrors>();
  let pending = $state(false);

  async function register(data: FormData): Promise<FormErrors> {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return data.get("email") === "mira@example.com" ? { email: "This address has an account." } : {};
  }

  async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    pending = true;
    errors = await register(new FormData(event.currentTarget));
    pending = false;
  }
</script>

<Form {errors} {pending} onsubmit={submit}>
  <TextField label="Email" name="email" type="email" defaultValue="mira@example.com" required />
  <Button type="submit">{pending ? "Creating account" : "Create account"}</Button>
</Form>
