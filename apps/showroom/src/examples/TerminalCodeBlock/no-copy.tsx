import { TerminalCodeBlock } from "@cofob/design-system-react";

export function TerminalCodeBlockNoCopyExample() {
  return (
    <TerminalCodeBlock
      label="Build log"
      copyable={false}
      entries={[{ command: "npm run build", output: "42 pages built" }]}
    />
  );
}
