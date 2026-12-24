import {
  AppShell,
  Alert,
  Button,
  Checkbox,
  Container,
  Form,
  Heading,
  Link,
  PasswordInput,
  Section,
  Stack,
  Text,
  TextField,
  type FormErrors,
} from "@cofob/design-system-react";
import { useState, type FormEvent } from "react";

function validate(data: FormData) {
  const errors: Record<string, string> = {};
  if (!data.get("email")) errors.email = "Enter your email address.";
  if (!data.get("password")) errors.password = "Enter your password.";
  // Check the password on your server here.
  else if (data.get("password") !== "password") errors.password = "The email or the password is wrong.";
  return errors;
}

export function SignInPage() {
  const [errors, setErrors] = useState<FormErrors>();
  const [signedIn, setSignedIn] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate(new FormData(event.currentTarget));
    setErrors(next);
    setSignedIn(Object.keys(next).length === 0);
  }

  return (
    <AppShell>
      <main>
        <Container style={{ maxInlineSize: "24rem" }}>
          <Section spacing="lg">
            <Stack gap="lg">
              <Heading level={1} size="2xl">
                Sign in
              </Heading>
              {signedIn && <Alert tone="success">You are signed in.</Alert>}
              {/* noValidate turns off the browser messages, so that all errors show at the same time. */}
              <Form noValidate errors={errors} onSubmit={submit}>
                <TextField label="Email" name="email" type="email" autoComplete="username" required />
                <PasswordInput label="Password" name="password" required />
                <Checkbox label="Stay signed in" name="remember" />
                <Button type="submit" fullWidth>
                  Sign in
                </Button>
              </Form>
              <Stack gap="sm">
                <Link href="/reset-password/">Reset the password</Link>
                <Text>
                  No account? <Link href="/sign-up/">Create an account</Link>
                </Text>
              </Stack>
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
