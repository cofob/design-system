import { StatusBar, StatusIndicator } from "@cofob/design-system-react";

export function StatusBarEndExample() {
  return (
    <StatusBar label="File" end={<span>Line 24</span>}>
      <StatusIndicator tone="success">Saved</StatusIndicator>
      <span>Markdown</span>
      <span>UTF-8</span>
      <span>2 spaces</span>
    </StatusBar>
  );
}
