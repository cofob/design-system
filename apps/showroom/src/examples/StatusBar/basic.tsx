import { StatusBar } from "@cofob/design-system-react";

export function StatusBarBasicExample() {
  return (
    <StatusBar label="Document">
      <span>Page 3 of 12</span>
      <span>1,840 words</span>
    </StatusBar>
  );
}
