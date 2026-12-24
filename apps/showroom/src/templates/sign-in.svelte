<script lang="ts">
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
  } from "@cofob/design-system-svelte";

  let errors = $state<FormErrors>();
  let signedIn = $state(false);

  function validate(data: FormData) {
    const next: Record<string, string> = {};
    if (!data.get("email")) next.email = "Enter your email address.";
    if (!data.get("password")) next.password = "Enter your password.";
    // Check the password on your server here.
    else if (data.get("password") !== "password") next.password = "The email or the password is wrong.";
    return next;
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    errors = validate(new FormData(event.currentTarget));
    signedIn = Object.keys(errors).length === 0;
  }
</script>

<AppShell
  ><main>
    <Container style="max-inline-size: 24rem">
      <Section spacing="lg">
        <Stack gap="lg">
          <Heading level={1} size="2xl">Sign in</Heading>
          {#if signedIn}<Alert tone="success">You are signed in.</Alert>{/if}
          <!-- novalidate turns off the browser messages, so that all errors show at the same time. -->
          <Form novalidate {errors} onsubmit={submit}>
            <TextField label="Email" name="email" type="email" autocomplete="username" required />
            <PasswordInput label="Password" name="password" required />
            <Checkbox label="Stay signed in" name="remember" />
            <Button type="submit" fullWidth>Sign in</Button>
          </Form>
          <Stack gap="sm">
            <Link href="/reset-password/">Reset the password</Link>
            <Text>No account? <Link href="/sign-up/">Create an account</Link></Text>
          </Stack>
        </Stack>
      </Section>
    </Container>
  </main></AppShell
>
