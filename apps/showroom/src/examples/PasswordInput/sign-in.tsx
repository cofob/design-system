import { Button, PasswordInput, Stack, TextField } from "@cofob/design-system-react";

export function PasswordInputSignInExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <TextField label="Email" name="email" type="email" autoComplete="username" required />
        <PasswordInput label="Password" name="account-password" required />
        <Button type="submit">Sign in</Button>
      </Stack>
    </form>
  );
}
