<script lang="ts">
  import {
    AppShell,
    Button,
    Container,
    EmptyState,
    Heading,
    Inline,
    Pagination,
    SearchField,
    Section,
    Select,
    Stack,
    StatusIndicator,
    Table,
    TableCheckbox,
    TableSelection,
    TableSortHeader,
    Text,
    toast,
    useConfirm,
    type TableSort,
  } from "@cofob/design-system-svelte";

  const statuses = [
    { value: "", label: "all" },
    { value: "running", label: "running" },
    { value: "failed", label: "failed" },
    { value: "stopped", label: "stopped" },
  ];
  const tones = { running: "success", failed: "danger", stopped: "neutral" } as Record<
    string,
    "success" | "danger" | "neutral"
  >;
  const pageSize = 5;

  const confirm = useConfirm();
  let services = $state([
    { name: "api", status: "running", memory: 512 },
    { name: "backup", status: "stopped", memory: 0 },
    { name: "cache", status: "running", memory: 256 },
    { name: "database", status: "running", memory: 2048 },
    { name: "mail", status: "failed", memory: 96 },
    { name: "queue", status: "running", memory: 128 },
    { name: "search", status: "running", memory: 1024 },
    { name: "website", status: "running", memory: 192 },
  ]);
  let query = $state("");
  let status = $state("");
  let sort = $state<TableSort>({ column: "name", direction: "ascending" });
  let page = $state(1);
  let selected = $state<string[]>([]);

  const order = $derived(sort.direction === "ascending" ? 1 : -1);
  const matches = $derived(
    services
      .filter(
        (service) =>
          service.name.includes(query.trim().toLowerCase()) && (!status || service.status === status),
      )
      .sort(
        (a, b) => order * (sort.column === "memory" ? a.memory - b.memory : a.name.localeCompare(b.name)),
      ),
  );
  const visible = $derived(matches.slice((page - 1) * pageSize, page * pageSize));
  const totalPages = $derived(Math.ceil(matches.length / pageSize));

  /** Shows a page from its start. The selection is only for rows that are visible. */
  function show(nextPage = 1) {
    page = nextPage;
    selected = [];
  }

  async function remove() {
    const names = selected.join(", ");
    const ok = await confirm({
      title: `Delete ${names}?`,
      description: "You cannot undo this action.",
      tone: "danger",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    services = services.filter(({ name }) => !selected.includes(name));
    show();
    toast({ title: "Deleted", description: names });
  }
</script>

<AppShell
  ><main>
    <Container size="wide">
      <Section>
        <Stack>
          <Heading level={1} size="2xl">Services</Heading>
          <Inline align="end">
            <SearchField label="Search" bind:value={query} onValueChange={() => show()} />
            <Select label="Status" options={statuses} bind:value={status} onchange={() => show()} />
          </Inline>
          <Inline justify="between">
            <Text size="sm" tone="muted" role="status">{matches.length} of {services.length} services</Text>
            <Button variant="danger" size="sm" disabled={selected.length === 0} onclick={remove}
              >Delete</Button
            >
          </Inline>
          {#if matches.length === 0}
            <EmptyState title="No services match" description="Change the search text or the status." />
          {:else}
            <TableSelection rows={visible.map(({ name }) => name)} bind:value={selected}>
              <Table label="Services" minWidth="0" bind:sort onSortChange={() => show()}>
                <thead>
                  <tr>
                    <th scope="col"><TableCheckbox label="Select all services" /></th>
                    <TableSortHeader column="name">Name</TableSortHeader>
                    <th scope="col">Status</th>
                    <TableSortHeader column="memory" data-numeric>Memory</TableSortHeader>
                  </tr>
                </thead>
                <tbody>
                  {#each visible as service (service.name)}
                    <tr>
                      <td><TableCheckbox value={service.name} label={`Select ${service.name}`} /></td>
                      <th scope="row">{service.name}</th>
                      <td>
                        <StatusIndicator tone={tones[service.status]}>{service.status}</StatusIndicator>
                      </td>
                      <td data-numeric>{service.memory} MB</td>
                    </tr>
                  {/each}
                </tbody>
              </Table>
            </TableSelection>
          {/if}
          {#if totalPages > 1}
            <Pagination label="Pages of services" {page} {totalPages} onPageChange={show} />
          {/if}
        </Stack>
      </Section>
    </Container>
  </main></AppShell
>
