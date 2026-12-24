import { IconButton, Panel } from "@cofob/design-system-react";
import { Pencil, Trash2 } from "lucide-react";

export function PanelBasicExample() {
  return (
    <div style={{ blockSize: "12rem" }}>
      <Panel
        title="Release notes"
        actions={
          <>
            <IconButton icon={Pencil} label="Edit notes" size="sm" variant="ghost" />
            <IconButton icon={Trash2} label="Delete notes" size="sm" variant="ghost" />
          </>
        }
      >
        <p>The search finds words with typing errors.</p>
        <p>The export writes one file for each project.</p>
        <p>The archive keeps deleted projects for 30 days.</p>
        <p>The settings page loads two times faster.</p>
      </Panel>
    </div>
  );
}
