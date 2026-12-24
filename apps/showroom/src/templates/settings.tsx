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
  useToast,
  type FormErrors,
} from "@cofob/design-system-react";
import { useState, type FormEvent } from "react";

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

function validate(data: FormData) {
  const errors: Record<string, string> = {};
  if (!String(data.get("name")).trim()) errors.name = "Enter your name.";
  if (!/^\S+@\S+\.\S+$/.test(String(data.get("email"))))
    errors.email = "Enter an email address, for example ada@example.com.";
  return errors;
}

export function SettingsPage() {
  const { toast } = useToast();
  const [errors, setErrors] = useState<FormErrors>();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validate(new FormData(event.currentTarget));
    setErrors(next);
    // Send the data to your server here.
    if (Object.keys(next).length === 0) toast({ title: "Settings saved", tone: "success" });
  }

  return (
    <AppShell>
      <main>
        <Container size="narrow">
          <Section>
            <Stack gap="lg">
              <Heading level={1} size="2xl">
                Settings
              </Heading>
              <TabNav label="Settings" links={links} />
              {/* noValidate turns off the browser messages, so that all errors show at the same time. */}
              <Form noValidate errors={errors} onSubmit={submit}>
                <TextField label="Name" name="name" autoComplete="name" required />
                <TextField
                  label="Email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  hint="Only you can see it."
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
      </main>
    </AppShell>
  );
}
