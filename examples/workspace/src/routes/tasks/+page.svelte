<script lang="ts">
  import {
    type ListItem,
    Button,
    Container,
    EmptyState,
    Heading,
    Inline,
    List,
    Progress,
    Section,
    SegmentedControl,
    Select,
    Stack,
    ToggleGroup,
  } from "@cofob/design-system-svelte";
  import { Plus } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import DueDate from "$lib/components/DueDate.svelte";
  import MasterDetail from "$lib/components/MasterDetail.svelte";
  import NewTask from "$lib/components/NewTask.svelte";
  import People from "$lib/components/People.svelte";
  import TaskBoard from "$lib/components/TaskBoard.svelte";
  import TaskDetails from "$lib/components/TaskDetails.svelte";
  import { paths, url } from "$lib/references";
  import { workspace } from "$lib/store.svelte";
  import { areaLabel, areas, columns, statusLabel } from "$lib/tasks";

  let selectedAreas = $state<readonly string[]>([]);
  let layout = $state("board");

  const params = $derived(page.url.searchParams);
  const task = $derived(workspace.task(params.get("task")));
  const person = $derived(params.get("person") ?? "");

  const tasks = $derived(
    workspace.tasks.filter(
      (item) =>
        (selectedAreas.length === 0 || selectedAreas.includes(item.area)) &&
        (!person || item.people.includes(person)),
    ),
  );
  const done = $derived(tasks.filter(({ status }) => status === "done").length);
  const sorted = $derived(columns.flatMap(({ status }) => tasks.filter((item) => item.status === status)));

  function showPerson(id: string) {
    return goto(url(id ? `/tasks/?person=${id}` : "/tasks/"), { keepFocus: true, noScroll: true });
  }

  /** The selected person stays in the address, the open task does not. */
  const close = () => showPerson(person);
</script>

<svelte:head><title>Tasks — Weather station</title></svelte:head>

{#snippet description({ id }: ListItem)}
  {@const item = workspace.task(id)}
  {#if item}{statusLabel(item.status)}, {areaLabel(item.area)}{/if}
{/snippet}

{#snippet trailing({ id }: ListItem)}
  {@const item = workspace.task(id)}
  {#if item}
    <Inline gap="sm"><DueDate task={item} /><People ids={item.people} /></Inline>
  {/if}
{/snippet}

{#snippet details()}{#if task}{#key task.id}<TaskDetails {task} onClose={close} />{/key}{/if}{/snippet}

<MasterDetail details={task && details} emptyTitle="Select a task" rows={layout === "list"}>
  <Container>
    <Section spacing="sm">
      <Stack>
        <Inline justify="between">
          <Heading level={1} size="xl">Tasks</Heading>
          <Button onclick={() => void goto(url("/tasks/?new"), { keepFocus: true })}>
            {#snippet leading()}<Plus aria-hidden="true" />{/snippet}
            New task
          </Button>
        </Inline>

        <Inline gap="sm">
          <ToggleGroup
            label="Areas"
            multiple
            items={areas.map(({ id, label }) => ({ value: id, label }))}
            bind:value={selectedAreas}
          />
          <div>
            <Select
              aria-label="Person"
              options={[
                { value: "", label: "All people" },
                ...workspace.people.map(({ id, name }) => ({ value: id, label: name })),
              ]}
              value={person}
              onchange={(event) => void showPerson(event.currentTarget.value)}
            />
          </div>
          <SegmentedControl
            label="Layout"
            labelHidden
            options={[
              { value: "board", label: "Board" },
              { value: "list", label: "List" },
            ]}
            bind:value={layout}
          />
        </Inline>

        {#if tasks.length > 0}
          <Progress
            label="Done"
            value={(done / tasks.length) * 100}
            valueLabel={`${done} of ${tasks.length}`}
            showValue
          />
        {/if}

        {#if tasks.length === 0}
          <EmptyState title="No tasks found">
            {#snippet action()}
              <Button
                variant="secondary"
                onclick={() => {
                  selectedAreas = [];
                  void showPerson("");
                }}>Show all tasks</Button
              >
            {/snippet}
          </EmptyState>
        {:else if layout === "board"}
          <TaskBoard {tasks} />
        {:else}
          <List
            items={sorted.map(({ id, title }) => ({
              id,
              title: title || "Task without a title",
              description,
              trailing,
              href: url(paths.task(id)),
            }))}
          />
        {/if}
      </Stack>
    </Section>
  </Container>
</MasterDetail>

{#if params.has("new")}<NewTask onClose={close} />{/if}
