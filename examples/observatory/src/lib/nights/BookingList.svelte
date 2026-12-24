<script lang="ts">
  import {
    ConfirmDialog,
    Button,
    Heading,
    List,
    RelativeTime,
    Stack,
    toast,
    type ListItem,
  } from "@cofob/design-system-svelte";
  import { place } from "../sky/place";
  import { formatClock, formatDate, getDate } from "../sky/time";
  import { getBookings, type Booking } from "./bookings.svelte";

  const bookings = getBookings();
  const sorted = $derived(bookings.items.toSorted((a, b) => a.start - b.start));
  const getBooking = (id: string) => bookings.items.find((booking) => booking.id === id)!;

  let open = $state(false);
  let selected = $state.raw<Booking>();

  async function cancel() {
    await bookings.cancel(selected!.id);
    toast({ title: `Booking ${selected!.id} is canceled` });
  }
</script>

{#snippet details({ id }: ListItem)}
  {@const { persons, start } = getBooking(id)}
  {id}, {persons}
  {persons === 1 ? "person" : "persons"},
  <RelativeTime value={start} timeZone={place.timeZone} />
{/snippet}

{#snippet cancelButton({ id }: ListItem)}
  <Button
    variant="secondary"
    size="sm"
    aria-label={`Cancel booking ${id}`}
    onclick={() => {
      selected = getBooking(id);
      open = true;
    }}>Cancel</Button
  >
{/snippet}

<section aria-labelledby="bookings-title">
  <Stack gap="sm">
    <Heading level={3} size="md" id="bookings-title">Your bookings</Heading>
    <List
      items={sorted.map(({ id, start }) => ({
        id,
        title: `${formatDate(getDate(start))}, ${formatClock(start)}`,
        description: details,
        trailing: cancelButton,
      }))}
    />
  </Stack>
</section>

<ConfirmDialog
  bind:open
  title={`Cancel booking ${selected?.id}?`}
  description="The places become free for other visitors."
  confirmLabel="Cancel the booking"
  cancelLabel="Keep it"
  tone="danger"
  formatError={() => "There is no connection. The booking is still valid."}
  onConfirm={cancel}
/>
