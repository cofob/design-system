<script lang="ts">
  import {
    AppShell,
    Button,
    Container,
    Form,
    Heading,
    RadioGroup,
    Section,
    Select,
    Stack,
    Switch,
    TabNav,
    TextField,
    toast,
    type FormErrors,
  } from "@cofob/design-system-svelte";

  const links = [
    { href: "/settings/", label: "Profile", current: true },
    { href: "/settings/security/", label: "Security" },
    { href: "/settings/billing/", label: "Billing" },
  ];
  const languages = [
    { value: "en", label: "English" },
    { value: "de", label: "German" },
  ];
  const visibilities = [
    { value: "public", label: "Everyone" },
    { value: "members", label: "Members only" },
  ];

  let errors = $state<FormErrors>();

  function validate(data: FormData) {
    const next: Record<string, string> = {};
    if (!String(data.get("name")).trim()) next.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(String(data.get("email"))))
      next.email = "Enter an email address, for example ada@example.com.";
    return next;
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    errors = validate(new FormData(event.currentTarget));
    // Send the data to your server here.
    if (Object.keys(errors).length === 0) toast({ title: "Settings saved", tone: "success" });
  }
</script>

<AppShell
  ><main>
    <Container size="narrow">
      <Section>
        <Stack gap="lg">
          <Heading level={1} size="2xl">Settings</Heading>
          <TabNav label="Settings" {links} />
          <!-- novalidate turns off the browser messages, so that all errors show at the same time. -->
          <Form novalidate {errors} onsubmit={submit}>
            <TextField label="Name" name="name" autocomplete="name" required />
            <TextField
              label="Email"
              name="email"
              type="email"
              autocomplete="email"
              description="Only you can see it."
              required
            />
            <Select label="Language" name="language" options={languages} />
            <RadioGroup
              label="Profile visibility"
              name="visibility"
              options={visibilities}
              defaultValue="members"
            />
            <Switch label="Weekly summary by email" name="digest" defaultChecked />
            <Button type="submit">Save</Button>
          </Form>
        </Stack>
      </Section>
    </Container>
  </main></AppShell
>
