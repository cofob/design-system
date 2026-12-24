<script lang="ts">
  import {
    Alert,
    Button,
    CheckboxGroup,
    DateField,
    Dialog,
    Form,
    Grid,
    NumberField,
    Select,
    Stack,
    Textarea,
    TextField,
    toast,
  } from "@cofob/design-system-svelte";
  import { untrack } from "svelte";
  import { formatClock, formatDate } from "../sky/time";
  import { getBookings } from "./bookings.svelte";
  import type { PublicNight, Session } from "./nights";

  interface Props {
    open: boolean;
    session: Session;
    nights: PublicNight[];
  }

  let { open = $bindable(), session, nights }: Props = $props();
  const bookings = getBookings();
  const PRICE = 12;
  const LARGEST_GROUP = 8;

  let date = $state("");
  let sessionId = $state("");
  let persons = $state<number | null>(2);
  let name = $state("");
  let email = $state("");
  let loans = $state<readonly string[]>([]);
  let notes = $state("");
  let errors = $state.raw<Record<string, string>>({});
  let pending = $state(false);
  let failed = $state(false);

  // The dialog opens with the selected group. Name and email stay from the booking before.
  $effect(() => {
    if (!open) return;
    untrack(() => {
      date = session.date;
      sessionId = session.id;
      errors = {};
      failed = false;
    });
  });

  const night = $derived(nights.find((item) => item.date === date));
  const options = $derived(
    (night?.sessions ?? []).map((item) => {
      const free = bookings.getFree(item);
      return {
        value: item.id,
        label: `${formatClock(item.start)} to ${formatClock(item.end)}, ${free ? `${free} free` : "full"}`,
        disabled: free === 0,
      };
    }),
  );

  function changeDate(value: string) {
    const next = nights.find((item) => item.date === value);
    sessionId = next?.sessions.find((item) => bookings.getFree(item) > 0)?.id ?? "";
  }

  function validate(): Record<string, string> {
    const result: Record<string, string> = {};
    const selected = night?.sessions.find(({ id }) => id === sessionId);
    if (!night) result.date = "Select a Thursday, Friday, or Saturday from the calendar.";
    else if (!selected) result.session = "This night is full. Select another date.";
    const free = selected ? bookings.getFree(selected) : LARGEST_GROUP;
    if (!persons) result.persons = "Enter the number of persons.";
    else if (persons > free)
      result.persons = `This group has ${free} free ${free === 1 ? "place" : "places"}.`;
    if (!name.trim()) result.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email)) result.email = "Enter an email address, for example name@example.com.";
    return result;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    errors = validate();
    failed = false;
    if (Object.keys(errors).length > 0) return;
    const selected = night!.sessions.find(({ id }) => id === sessionId)!;
    pending = true;
    try {
      const id = await bookings.add({
        sessionId,
        start: selected.start,
        persons: persons!,
        name: name.trim(),
        email,
        loans: [...loans],
        notes: notes.trim(),
      });
      open = false;
      notes = "";
      toast({
        title: `Booking ${id} is confirmed`,
        description: `${formatDate(date)}, ${formatClock(selected.start)}`,
        tone: "success",
      });
    } catch {
      failed = true;
    } finally {
      pending = false;
    }
  }
</script>

<Dialog bind:open title="Book a night" fullScreenOnMobile>
  <Form id="booking" {errors} {pending} summary="The booking is not complete" onsubmit={submit} novalidate>
    <Stack>
      {#if failed}
        <Alert tone="danger" title="The booking was not sent">
          There is no connection. Your data is still in the form. Try again.
        </Alert>
      {/if}
      <Grid columns={2} minColumnWidth="12rem" align="start">
        <DateField
          name="date"
          label="Night of"
          required
          min={nights[0].date}
          max={nights.at(-1)!.date}
          bind:value={date}
          onValueChange={changeDate}
        />
        <Select
          name="session"
          label="Time"
          required
          placeholder="No free time"
          {options}
          bind:value={sessionId}
        />
      </Grid>
      <NumberField
        name="persons"
        label="Persons"
        required
        min={1}
        max={LARGEST_GROUP}
        description={`${persons ?? 0} × £${PRICE} = £${(persons ?? 0) * PRICE}. You pay at the entrance.`}
        bind:value={persons}
      />
      <TextField name="name" label="Name" required autocomplete="name" bind:value={name} />
      <TextField name="email" type="email" label="Email" required autocomplete="email" bind:value={email} />
      <CheckboxGroup
        name="loans"
        label="Things to borrow"
        options={[
          { value: "blanket", label: "Blankets" },
          { value: "torch", label: "Red torch" },
          {
            value: "step",
            label: "Step for children",
            description: "The eyepieces are 1.4 m above the floor.",
          },
        ]}
        bind:value={loans}
      />
      <Textarea name="notes" label="Notes" rows={3} maxlength={300} showCount bind:value={notes} />
    </Stack>
  </Form>
  {#snippet footer()}
    <Button variant="ghost" onclick={() => (open = false)}>Cancel</Button>
    <Button type="submit" form="booking" loading={pending}>Book</Button>
  {/snippet}
</Dialog>
