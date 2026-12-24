<script lang="ts">
  import { Checkbox, Table, Text } from "@cofob/design-system-svelte";

  interface Props {
    events: readonly { id: string; label: string; description: string; required?: string[] }[];
    channels: readonly { id: string; label: string }[];
    /** Channels of each event. */
    matrix: Record<string, readonly string[]>;
  }

  let { events, channels, matrix }: Props = $props();
</script>

<Table label="Events and channels" minWidth="24rem" striped={false} headerTone="muted">
  <thead>
    <tr>
      <th scope="col">Event</th>
      {#each channels as channel (channel.id)}<th scope="col">{channel.label}</th>{/each}
    </tr>
  </thead>
  <tbody>
    {#each events as event (event.id)}
      <tr>
        <th scope="row">
          {event.label}
          <Text as="div" size="sm" tone="muted">{event.description}</Text>
        </th>
        {#each channels as channel (channel.id)}
          {@const required = event.required?.includes(channel.id)}
          <td>
            <Checkbox
              name={`matrix.${event.id}`}
              value={channel.id}
              aria-label={`${event.label} by ${channel.label.toLowerCase()}${required ? ", always on" : ""}`}
              checked={matrix[event.id]?.includes(channel.id) ?? false}
              disabled={required}
            />
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</Table>
