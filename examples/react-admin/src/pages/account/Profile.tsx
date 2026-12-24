import { Button, Form, Grid, TextField, useToast } from "@cofob/design-system-react";
import { useState, type FormEvent } from "react";
import { currentMemberId } from "../../api";
import { Loaded } from "../../components/Loaded";
import { updateMember } from "../../store/members";
import { load, useResource } from "../../store/store";
import type { Member } from "../../types";

export function Profile() {
  const members = useResource("members");
  return (
    <Loaded name="profile" resource={members} onRetry={() => void load("members")}>
      {(data) => {
        const member = data.find(({ id }) => id === currentMemberId);
        return member && <ProfileForm member={member} />;
      }}
    </Loaded>
  );
}

function ProfileForm({ member }: { member: Member }) {
  const { toast } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const email = String(data.get("email")).trim();
    const found: Record<string, string> = {};
    if (!name) found.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = "Enter an address such as ines@example.com.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setPending(true);
    if (await updateMember(member, { name, email })) toast({ title: "Profile saved", tone: "success" });
    setPending(false);
  }

  return (
    <Form noValidate errors={errors} pending={pending} onSubmit={submit}>
      <Grid columns={2} minColumnWidth="16rem" gap="md" align="start">
        <TextField label="Name" name="name" defaultValue={member.name} autoComplete="name" required />
        <TextField
          label="Email"
          name="email"
          type="email"
          defaultValue={member.email}
          autoComplete="email"
          required
        />
      </Grid>
      <Button type="submit" loading={pending}>
        Save
      </Button>
    </Form>
  );
}
