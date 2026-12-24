import {
  Button,
  EmptyState,
  IconButton,
  Pagination,
  Stack,
  TableSelection,
} from "@cofob/design-system-react";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Columns, useWideScreen } from "../../components/Columns";
import { LoadError } from "../../components/LoadError";
import { Page } from "../../components/Page";
import { useQuery } from "../../router";
import { load, useResource } from "../../store/store";
import { AddServiceDialog } from "./AddServiceDialog";
import { BulkActions } from "./BulkActions";
import { PAGE_SIZE, selectServices } from "./filter";
import { ServiceFilters } from "./ServiceFilters";
import { ServicePreview } from "./ServicePreview";
import { ServiceTable } from "./ServiceTable";

export function Services() {
  const { data, error, loading } = useResource("services");
  const [query, setQuery] = useQuery();
  const [selected, setSelected] = useState<string[]>([]);

  const results = selectServices(data ?? [], query);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(query.page) || 1), pageCount);
  const visible = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // A filter hides rows. The actions must not change rows that nobody sees.
  const active = selected.filter((id) => results.some((service) => service.id === id));

  // On a wide screen, a click on a name shows the service beside the table.
  const wide = useWideScreen();
  const preview = wide ? (visible.find(({ id }) => id === query.preview) ?? visible[0]) : undefined;

  return (
    <Page
      title="Services"
      actions={
        <>
          <IconButton
            label="Load the services again"
            icon={RefreshCw}
            variant="ghost"
            loading={loading && data !== undefined}
            onClick={() => void load("services")}
          />
          <Button onClick={() => setQuery({ dialog: "add" })}>Add service</Button>
        </>
      }
    >
      <Columns side={preview && <ServicePreview key={preview.id} service={preview} />}>
        <ServiceFilters query={query} onChange={(changes) => setQuery({ ...changes, page: undefined })} />
        {error && (
          <LoadError
            title="The services did not load"
            error={error}
            loading={loading}
            onRetry={() => void load("services")}
          />
        )}
        {(data || !error) && (
          <TableSelection
            rows={visible.map(({ id }) => id)}
            value={active}
            onValueChange={setSelected}
            selectedLabel="Services selected"
          >
            <BulkActions
              selected={active}
              resultCount={data && results.length}
              onClear={() => setSelected([])}
            />
            <ServiceTable
              services={data && visible}
              query={query}
              preview={preview?.id}
              onSort={(sort) => setQuery({ sort, page: undefined })}
              empty={
                data?.length === 0 ? (
                  <EmptyState
                    title="No services"
                    action={<Button onClick={() => setQuery({ dialog: "add" })}>Add service</Button>}
                  />
                ) : (
                  <EmptyState
                    title="No services match the filters"
                    action={
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setQuery({ q: undefined, status: undefined, type: undefined, region: undefined })
                        }
                      >
                        Clear filters
                      </Button>
                    }
                  />
                )
              }
            />
          </TableSelection>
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
      <AddServiceDialog
        open={query.dialog === "add"}
        onOpenChange={(open) => setQuery({ dialog: open ? "add" : undefined })}
      />
    </Page>
  );
}
