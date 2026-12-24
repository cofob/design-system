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
  useConfirm,
  useToast,
  type TableSort,
} from "@cofob/design-system-react";
import { useState } from "react";

const initialServices = [
  { name: "api", status: "running", memory: 512 },
  { name: "backup", status: "stopped", memory: 0 },
  { name: "cache", status: "running", memory: 256 },
  { name: "database", status: "running", memory: 2048 },
  { name: "mail", status: "failed", memory: 96 },
  { name: "queue", status: "running", memory: 128 },
  { name: "search", status: "running", memory: 1024 },
  { name: "website", status: "running", memory: 192 },
];
const tones = { running: "success", failed: "danger", stopped: "neutral" } as Record<
  string,
  "success" | "danger" | "neutral"
>;
const pageSize = 5;
const firstSort: TableSort = { column: "name", direction: "ascending" };

export function ServicesPage() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [services, setServices] = useState(initialServices);
  const [view, setView] = useState({ query: "", status: "", sort: firstSort, page: 1 });
  const [selected, setSelected] = useState<string[]>([]);

  const order = view.sort.direction === "ascending" ? 1 : -1;
  const matches = services
    .filter(
      ({ name, status }) =>
        name.includes(view.query.trim().toLowerCase()) && (!view.status || status === view.status),
    )
    .sort(
      (a, b) => order * (view.sort.column === "memory" ? a.memory - b.memory : a.name.localeCompare(b.name)),
    );
  const visible = matches.slice((view.page - 1) * pageSize, view.page * pageSize);
  const totalPages = Math.ceil(matches.length / pageSize);

  /** Shows other rows. The selection is only for rows that are visible. */
  function change(next: Partial<typeof view>) {
    setView({ ...view, page: 1, ...next });
    setSelected([]);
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
    setServices(services.filter(({ name }) => !selected.includes(name)));
    change({});
    toast({ title: "Deleted", description: names });
  }

  return (
    <AppShell>
      <main>
        <Container size="wide">
          <Section>
            <Stack>
              <Heading level={1} size="2xl">
                Services
              </Heading>
              <Inline align="end">
                <SearchField label="Search" value={view.query} onValueChange={(query) => change({ query })} />
                <Select
                  label="Status"
                  value={view.status}
                  onChange={(event) => change({ status: event.target.value })}
                >
                  <option value="">all</option>
                  <option>running</option>
                  <option>failed</option>
                  <option>stopped</option>
                </Select>
              </Inline>
              <Inline justify="between">
                <Text size="sm" tone="muted" role="status">
                  {matches.length} of {services.length} services
                </Text>
                <Button variant="danger" size="sm" disabled={selected.length === 0} onClick={remove}>
                  Delete
                </Button>
              </Inline>
              {matches.length === 0 ? (
                <EmptyState title="No services match" description="Change the search text or the status." />
              ) : (
                <TableSelection
                  rows={visible.map(({ name }) => name)}
                  value={selected}
                  onValueChange={setSelected}
                >
                  <Table
                    label="Services"
                    minWidth="0"
                    sort={view.sort}
                    onSortChange={(sort) => change({ sort })}
                  >
                    <thead>
                      <tr>
                        <th scope="col">
                          <TableCheckbox label="Select all services" />
                        </th>
                        <TableSortHeader column="name">Name</TableSortHeader>
                        <th scope="col">Status</th>
                        <TableSortHeader column="memory" data-numeric>
                          Memory
                        </TableSortHeader>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map(({ name, status, memory }) => (
                        <tr key={name}>
                          <td>
                            <TableCheckbox value={name} label={`Select ${name}`} />
                          </td>
                          <th scope="row">{name}</th>
                          <td>
                            <StatusIndicator tone={tones[status]}>{status}</StatusIndicator>
                          </td>
                          <td data-numeric>{memory} MB</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </TableSelection>
              )}
              {totalPages > 1 && (
                <Pagination
                  label="Pages of services"
                  page={view.page}
                  totalPages={totalPages}
                  onPageChange={(page) => change({ page })}
                />
              )}
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
