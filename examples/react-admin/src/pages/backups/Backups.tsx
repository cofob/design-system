import {
  Button,
  Combobox,
  EmptyState,
  Grid,
  Pagination,
  Select,
  Stack,
  TableEmpty,
  TableSkeleton,
  Text,
} from "@cofob/design-system-react";
import { useState } from "react";
import { Columns } from "../../components/Columns";
import { DataTable } from "../../components/DataTable";
import { Bytes } from "../../components/format";
import { LoadError } from "../../components/LoadError";
import { Page } from "../../components/Page";
import { useQuery } from "../../router";
import { load, useResource } from "../../store/store";
import { backupKinds, type Backup } from "../../types";
import { BackupRow } from "./BackupRow";
import { BackupStorage } from "./BackupStorage";
import { ImportDrawer } from "./ImportDrawer";
import { RestoreDialog } from "./RestoreDialog";

const PAGE_SIZE = 12;
const COLUMNS = 5;

export function Backups() {
  const { data, error, loading } = useResource("backups");
  const services = useResource("services").data;
  const [query, setQuery] = useQuery();
  const [selected, setSelected] = useState<Backup>();
  const [restoring, setRestoring] = useState(false);

  const results = data
    ?.filter(
      ({ serviceId, kind }) =>
        (!query.service || serviceId === query.service) && (!query.kind || kind === query.kind),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
  const pageCount = Math.max(1, Math.ceil((results?.length ?? 0) / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(query.page) || 1), pageCount);
  const visible = results?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Backups can belong to services that are deleted.
  const names = new Set(
    [...(data ?? []), ...(services ?? []).map(({ id }) => ({ serviceId: id }))].map((item) => item.serviceId),
  );
  const options = [...names].sort().map((id) => ({ value: id, label: id }));

  return (
    <Page
      title="Backups"
      actions={<Button onClick={() => setQuery({ dialog: "import" })}>Import backup</Button>}
    >
      <Columns side={data && data.length > 0 && <BackupStorage backups={data} />}>
        <Grid columns={4} minColumnWidth="9rem" gap="sm" className="cf-screen-only">
          <Combobox
            key={`${query.service ?? ""}-${options.length}`}
            label="Service"
            placeholder="All services"
            options={options}
            value={query.service ?? ""}
            clearable
            onValueChange={(service) => setQuery({ service, page: undefined })}
          />
          <Select
            label="Kind"
            value={query.kind ?? ""}
            onChange={(event) => setQuery({ kind: event.target.value, page: undefined })}
            options={[
              { value: "", label: "All kinds" },
              ...backupKinds.map((kind) => ({ value: kind, label: kind })),
            ]}
          />
        </Grid>
        {error && (
          <LoadError
            title="The backups did not load"
            error={error}
            loading={loading}
            onRetry={() => void load("backups")}
          />
        )}
        {(visible || !error) && (
          <>
            <Text size="sm" tone="muted" role="status">
              {results ? (
                <>
                  {results.length} {results.length === 1 ? "backup" : "backups"},{" "}
                  <Bytes value={results.reduce((sum, { size }) => sum + size, 0)} />
                </>
              ) : (
                "Loading"
              )}
            </Text>
            <DataTable label="Backups" minWidth="44rem">
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Created</th>
                  <th scope="col">Kind</th>
                  <th scope="col" data-numeric>
                    Size
                  </th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              {!visible ? (
                <TableSkeleton columns={COLUMNS} rows={PAGE_SIZE} label="Loading backups" />
              ) : visible.length === 0 ? (
                <TableEmpty columns={COLUMNS}>
                  <EmptyState title="No backups match the filters" />
                </TableEmpty>
              ) : (
                <tbody>
                  {visible.map((backup) => (
                    <BackupRow
                      key={backup.id}
                      backup={backup}
                      serviceExists={services?.some(({ id }) => id === backup.serviceId) ?? true}
                      onRestore={() => {
                        setSelected(backup);
                        setRestoring(true);
                      }}
                    />
                  ))}
                </tbody>
              )}
            </DataTable>
          </>
        )}
        {pageCount > 1 && (
          <Stack align="center">
            <Pagination
              page={page}
              totalPages={pageCount}
              onPageChange={(next) => setQuery({ page: next > 1 ? String(next) : undefined })}
            />
          </Stack>
        )}
      </Columns>
      <RestoreDialog backup={selected} open={restoring} onOpenChange={setRestoring} />
      <ImportDrawer
        open={query.dialog === "import"}
        onOpenChange={(open) => setQuery({ dialog: open ? "import" : undefined })}
      />
    </Page>
  );
}
