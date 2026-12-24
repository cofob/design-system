import { Avatar, Panel } from "@cofob/design-system-react";

export function PanelPersonExample() {
  return (
    <div style={{ blockSize: "10rem" }}>
      <Panel title="Ada Reyes" description="Online" leading={<Avatar name="Ada Reyes" alt="" size="sm" />}>
        The next meeting is on Monday.
      </Panel>
    </div>
  );
}
