import { useState } from "react";
import { Button, Dialog, Stack, Text, TextField } from "@cofob/design-system-react";

export function DialogFormExample() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Field notes");

  return (
    <Stack gap="sm" align="center">
      <Text>Name: {name}</Text>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        trigger="Rename"
        title="Rename project"
        footer={
          <Button type="submit" form="rename-project">
            Save
          </Button>
        }
      >
        <form
          id="rename-project"
          onSubmit={(event) => {
            event.preventDefault();
            setName(String(new FormData(event.currentTarget).get("name")));
            setOpen(false);
          }}
        >
          <TextField label="Name" name="name" defaultValue={name} required />
        </form>
      </Dialog>
    </Stack>
  );
}
