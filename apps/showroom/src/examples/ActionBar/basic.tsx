import { ActionBar, Button, Form, Text, TextField } from "@cofob/design-system-react";
import { useState } from "react";

const saved = { name: "Kitchen", place: "Ground floor", owner: "Ada", note: "" };

export function ActionBarExample() {
  const [room, setRoom] = useState(saved);
  const changed = JSON.stringify(room) !== JSON.stringify(saved);
  return (
    <Form
      aria-label="Room"
      onSubmit={(event) => event.preventDefault()}
      style={{ inlineSize: "100%", blockSize: "16rem", overflowY: "auto" }}
    >
      <TextField
        label="Name"
        value={room.name}
        onChange={(event) => setRoom({ ...room, name: event.target.value })}
      />
      <TextField
        label="Place"
        value={room.place}
        onChange={(event) => setRoom({ ...room, place: event.target.value })}
      />
      <TextField
        label="Owner"
        value={room.owner}
        onChange={(event) => setRoom({ ...room, owner: event.target.value })}
      />
      <TextField
        label="Note"
        value={room.note}
        onChange={(event) => setRoom({ ...room, note: event.target.value })}
      />
      <ActionBar
        actions={
          <>
            <Button variant="secondary" disabled={!changed} onClick={() => setRoom(saved)}>
              Discard
            </Button>
            <Button type="submit" disabled={!changed}>
              Save
            </Button>
          </>
        }
      >
        <Text size="sm" tone="muted" role="status">
          {changed ? "Not saved" : "No changes"}
        </Text>
      </ActionBar>
    </Form>
  );
}
