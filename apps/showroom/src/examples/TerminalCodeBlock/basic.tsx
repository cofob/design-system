import { TerminalCodeBlock } from "@cofob/design-system-react";

export function TerminalCodeBlockExample() {
  return <TerminalCodeBlock entries={[{ command: "npm ci", output: "added 214 packages in 6s" }]} />;
}
