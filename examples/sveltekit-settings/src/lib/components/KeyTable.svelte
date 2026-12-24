<script lang="ts">
  import { createForm } from "$lib/forms.svelte";
  import { formatDate } from "@cofob/design-system-css";
  import { Badge, Button, Code, Form, RelativeTime, Table, Text } from "@cofob/design-system-svelte";

  interface Key {
    id: string;
    name: string;
    prefix: string;
    scopes: readonly string[];
    expiresAt?: string;
    lastUsedAt?: string;
  }

  let { keys, now }: { keys: readonly Key[]; now: number } = $props();

  const revokeForm = createForm({
    confirm: {
      title: "Revoke this key?",
      description: "Programs with this key lose access at once.",
      confirmLabel: "Revoke",
      tone: "danger",
    },
  });
</script>

<Table label="API keys" minWidth="34rem" striped={false} headerTone="muted">
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Permissions</th>
      <th scope="col">Last use</th>
      <th scope="col">Expires</th>
      <th scope="col">Action</th>
    </tr>
  </thead>
  <tbody>
    {#each keys as key (key.id)}
      <tr>
        <th scope="row">
          {key.name}
          <Text as="div" size="sm" tone="muted"><Code>{key.prefix}…</Code></Text>
        </th>
        <td>{key.scopes.join(", ")}</td>
        <td>
          {#if key.lastUsedAt}<RelativeTime value={key.lastUsedAt} {now} />{:else}Never{/if}
        </td>
        <td>
          {#if !key.expiresAt}
            Never
          {:else if Date.parse(key.expiresAt) < now}
            <Badge tone="danger">Expired</Badge>
          {:else}
            {formatDate(key.expiresAt)}
          {/if}
        </td>
        <td data-controls>
          <Form method="POST" action="?/revoke" pending={revokeForm.pending} {@attach revokeForm.attach}>
            <input type="hidden" name="id" value={key.id} />
            <Button type="submit" size="sm" variant="secondary" aria-label={`Revoke ${key.name}`}>
              Revoke
            </Button>
          </Form>
        </td>
      </tr>
    {/each}
  </tbody>
</Table>
