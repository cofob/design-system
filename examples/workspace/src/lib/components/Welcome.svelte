<script lang="ts">
  import {
    Button,
    DescriptionList,
    Dialog,
    Stack,
    Stepper,
    Text,
    TextField,
    SegmentedControl,
  } from "@cofob/design-system-svelte";
  import { channels, workspace } from "$lib/store.svelte";
  import type { Presence } from "$lib/types";

  const steps = [
    { id: "name", label: "Name" },
    { id: "status", label: "Status" },
    { id: "team", label: "Team" },
  ];

  let step = $state("name");
  let name = $state(workspace.you.name);
  let role = $state(workspace.you.role);
  let presence = $state<string>(workspace.you.presence);
  let checked = $state(false);

  const index = $derived(steps.findIndex(({ id }) => id === step));
  const error = $derived(checked && !name.trim() ? "Write your name." : undefined);

  function next() {
    checked = true;
    if (!name.trim()) return;
    if (index < steps.length - 1) step = steps[index + 1].id;
    else finish();
  }

  function finish() {
    if (name.trim()) workspace.rename(name.trim());
    Object.assign(workspace.you, { role: role.trim(), presence: presence as Presence });
    workspace.welcomed = true;
  }
</script>

<Dialog
  title="Set up your profile"
  description="Six people build a weather station. The data stays in this browser."
  defaultOpen
  onOpenChange={(open) => !open && finish()}
>
  <form
    id="welcome"
    onsubmit={(event) => {
      event.preventDefault();
      next();
    }}
  >
    <Stack gap="lg">
      <Stepper items={steps} currentStep={step} onStepChange={(id) => (step = id)} />
      {#if step === "name"}
        <TextField label="Name" bind:value={name} {error} autocomplete="name" />
        <TextField label="Role" bind:value={role} />
      {:else if step === "status"}
        <SegmentedControl
          label="Status"
          options={[
            { value: "online", label: "Online" },
            { value: "away", label: "Away" },
            { value: "offline", label: "Offline" },
          ]}
          bind:value={presence}
        />
        <Text tone="muted">You can change it later in the menu at your picture.</Text>
      {:else}
        <Text>One person answers first in each channel:</Text>
        <DescriptionList
          items={channels.map(({ id, topic, owner }) => ({
            id,
            term: id,
            description: `${topic}. ${workspace.person(owner).name}`,
          }))}
        />
      {/if}
    </Stack>
  </form>
  {#snippet footer()}
    {#if index > 0}
      <Button variant="secondary" onclick={() => (step = steps[index - 1].id)}>Back</Button>
    {/if}
    <Button type="submit" form="welcome">{index < steps.length - 1 ? "Next" : "Start"}</Button>
  {/snippet}
</Dialog>
