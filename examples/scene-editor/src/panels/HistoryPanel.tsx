import { Button, Listbox, Panel } from "@cofob/design-system-react";
import { Redo2, Undo2 } from "lucide-react";
import { goToHistory, redo, undo, useEditor } from "../store/store";

const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function HistoryPanel() {
  const history = useEditor((state) => state.history);
  const cursor = useEditor((state) => state.cursor);
  return (
    <Panel
      padding="none"
      actions={
        <span className="panel__count">{history.length === 1 ? "1 step" : `${history.length} steps`}</span>
      }
      toolbar={
        <>
          <Button size="sm" variant="secondary" startIcon={Undo2} disabled={cursor === 0} onClick={undo}>
            Undo
          </Button>
          <Button
            size="sm"
            variant="secondary"
            startIcon={Redo2}
            disabled={cursor === history.length - 1}
            onClick={redo}
          >
            Redo
          </Button>
        </>
      }
    >
      <Listbox
        label="Steps, the last one first"
        typeahead={false}
        items={history
          .map((entry, index) => ({
            id: String(entry.id),
            label: entry.label,
            muted: index > cursor,
            trailing: <time dateTime={new Date(entry.time).toISOString()}>{time.format(entry.time)}</time>,
          }))
          .reverse()}
        value={[String(history[cursor]!.id)]}
        onValueChange={([id]) => goToHistory(history.findIndex((entry) => String(entry.id) === id))}
      />
    </Panel>
  );
}
