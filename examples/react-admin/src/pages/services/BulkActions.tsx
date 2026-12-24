import { Button, Inline, Text, useConfirm } from "@cofob/design-system-react";
import { ColumnMenu } from "./ColumnMenu";
import { countServices, deleteServices, restartServices, setServicesRunning } from "../../store/services";

interface BulkActionsProps {
  selected: readonly string[];
  /** Undefined while the services load. */
  resultCount: number | undefined;
  onClear: () => void;
}

/** Number of results, or the actions for the selected rows. */
export function BulkActions({ selected, resultCount, onClear }: BulkActionsProps) {
  const confirm = useConfirm();

  async function stop() {
    const confirmed = await confirm({
      title: `Stop ${countServices(selected.length)}?`,
      description: `${selected.join(", ")}: no requests and no jobs until the next start.`,
      confirmLabel: "Stop",
    });
    if (confirmed) void setServicesRunning(selected, false);
  }

  return (
    <Inline justify="between" gap="sm">
      {selected.length === 0 ? (
        <Text size="sm" tone="muted" role="status">
          {resultCount === undefined ? "Loading" : countServices(resultCount)}
        </Text>
      ) : (
        <Inline gap="sm">
          <Text as="span" size="sm">
            {selected.length} selected
          </Text>
          <Button size="sm" variant="secondary" onClick={() => void setServicesRunning(selected, true)}>
            Start
          </Button>
          <Button size="sm" variant="secondary" onClick={() => void stop()}>
            Stop
          </Button>
          <Button size="sm" variant="secondary" onClick={() => restartServices(selected)}>
            Restart
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              void deleteServices(selected);
              onClear();
            }}
          >
            Delete
          </Button>
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
        </Inline>
      )}
      <ColumnMenu />
    </Inline>
  );
}
