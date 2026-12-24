<script lang="ts">
  import { Button, FieldList, Form, Stack, Text, TextField } from "@cofob/design-system-svelte";

  let sent = $state("nothing");
</script>

<Stack
  ><Form
    onsubmit={(event) => {
      event.preventDefault();
      sent = [...new FormData(event.currentTarget)].map(([name, value]) => `${name}=${value}`).join(", ");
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
      {#snippet children(guest, { index })}
        <TextField label="Name" name={`guests.${index}.name`} defaultValue={guest.name} />
        <TextField label="Email" type="email" name={`guests.${index}.email`} defaultValue={guest.email} />
      {/snippet}
    </FieldList>
    <Button type="submit">Send</Button>
  </Form>
  <Text>Sent: {sent}</Text></Stack
>
