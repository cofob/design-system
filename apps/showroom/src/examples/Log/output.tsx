import { Log, Panel, type LogLine } from "@cofob/design-system-react";

const lines: LogLine[] = [
  { id: 1, tone: "muted", text: "> npm run build" },
  { id: 2, text: "Built 214 files in 3 s" },
  { id: 3, tone: "warning", text: "The image cover.png is larger than 1 MB" },
  { id: 4, tone: "muted", text: "> npm run deploy" },
  { id: 5, tone: "danger", text: "The token has expired" },
];

export function LogOutputExample() {
  return (
    <div style={{ blockSize: "12rem" }}>
      <Panel title="Console" padding="none" scrollable={false}>
        <Log label="Output" lines={lines} announce />
      </Panel>
    </div>
  );
}
