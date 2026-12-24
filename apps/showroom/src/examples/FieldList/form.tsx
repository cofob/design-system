import { useState } from "react";
import { Button, FieldList, Form, Stack, Text, TextField } from "@cofob/design-system-react";

export function FieldListFormExample() {
  const [sent, setSent] = useState("nothing");

  return (
    <Stack>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join(", "),
          );
        }}
      >
        <FieldList
          label="Guests"
          description="Up to 3."
          addLabel="Add guest"
          max={3}
          spareRow
          defaultValue={[{ id: 1, name: "Mira", email: "mira@example.com" }]}
          createItem={() => ({ id: Date.now(), name: "", email: "" })}
        >
          {(guest, { index }) => (
            <>
              <TextField label="Name" name={`guests.${index}.name`} defaultValue={guest.name} />
              <TextField
                label="Email"
                type="email"
                name={`guests.${index}.email`}
                defaultValue={guest.email}
              />
            </>
          )}
        </FieldList>
        <Button type="submit">Send</Button>
      </Form>
      <Text>Sent: {sent}</Text>
    </Stack>
  );
}
